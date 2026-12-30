import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const itemSchema = z
  .object({
    name: z.string().trim().min(2, 'Item name is required').max(160),
    description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
    category: z.string().trim().min(2, 'Category is required').max(80),
    condition: z.string().trim().min(2, 'Condition is required').max(60),
    listingType: z.enum(['DONATE', 'SELL']),
    price: z.coerce.number().min(0).optional().default(0),
    pickupLocation: z.string().trim().min(2, 'Pickup location is required').max(200),
    college: z.string().trim().max(160).optional().nullable(),
    imageUrl: z.string().trim().max(500).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.listingType === 'SELL' && (!data.price || data.price <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Selling listings require a price greater than 0',
        path: ['price'],
      });
    }
  });

export function createItemsRouter(pool) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { q, category, listingType, listing_type, college, status = 'AVAILABLE' } = req.query;
      const effectiveListingType = listingType || listing_type;
      const conditions = [];
      const params = [];

      if (status && status !== 'ALL') {
        params.push(status);
        conditions.push(`i.status = $${params.length}`);
      }
      if (category && category !== 'ALL') {
        params.push(category);
        conditions.push(`i.category = $${params.length}`);
      }
      if (effectiveListingType && (effectiveListingType === 'DONATE' || effectiveListingType === 'SELL')) {
        params.push(effectiveListingType);
        conditions.push(`i.listing_type = $${params.length}`);
      }
      if (college && college !== 'ALL' && college.trim()) {
        params.push(`%${college.trim()}%`);
        conditions.push(
          `(COALESCE(i.college, '') ILIKE $${params.length} OR i.pickup_location ILIKE $${params.length} OR u.email ILIKE $${params.length})`
        );
      }
      if (q && q.trim()) {
        params.push(`%${q.trim()}%`);
        conditions.push(`(i.name ILIKE $${params.length} OR i.description ILIKE $${params.length})`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await pool.query(
        `SELECT i.*, u.name AS owner_name, u.email AS owner_email
         FROM items i
         JOIN users u ON u.id = i.owner_id
         ${whereClause}
         ORDER BY i.created_at DESC`,
        params
      );

      return res.status(200).json({ items: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/my', authenticate, async (req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT * FROM items WHERE owner_id = $1 ORDER BY created_at DESC',
        [req.user.id]
      );
      return res.status(200).json({ items: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT i.*, u.name AS owner_name, u.email AS owner_email
         FROM items i
         JOIN users u ON u.id = i.owner_id
         WHERE i.id = $1`,
        [req.params.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }
      return res.status(200).json({ item: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', authenticate, async (req, res, next) => {
    try {
      const parsed = itemSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const data = parsed.data;
      const finalPrice = data.listingType === 'DONATE' ? 0 : data.price;

      const result = await pool.query(
        `INSERT INTO items
          (owner_id, name, description, category, condition, listing_type, price, pickup_location, college, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          req.user.id,
          data.name,
          data.description,
          data.category,
          data.condition,
          data.listingType,
          finalPrice,
          data.pickupLocation,
          data.college || null,
          data.imageUrl || null,
        ]
      );

      return res.status(201).json({ item: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/:id', authenticate, async (req, res, next) => {
    try {
      const existing = await pool.query('SELECT * FROM items WHERE id = $1', [req.params.id]);
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }
      const item = existing.rows[0];
      if (item.owner_id !== req.user.id) {
        return res.status(403).json({ error: 'Only the listing owner can edit this item' });
      }

      const parsed = itemSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const data = parsed.data;
      const finalPrice = data.listingType === 'DONATE' ? 0 : data.price;

      const result = await pool.query(
        `UPDATE items
         SET name = $1, description = $2, category = $3, condition = $4,
             listing_type = $5, price = $6, pickup_location = $7, college = $8, image_url = $9, updated_at = NOW()
         WHERE id = $10
         RETURNING *`,
        [
          data.name,
          data.description,
          data.category,
          data.condition,
          data.listingType,
          finalPrice,
          data.pickupLocation,
          data.college !== undefined ? data.college : item.college,
          data.imageUrl !== undefined ? data.imageUrl : item.image_url,
          req.params.id,
        ]
      );

      return res.status(200).json({ item: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', authenticate, async (req, res, next) => {
    try {
      const existing = await pool.query('SELECT * FROM items WHERE id = $1', [req.params.id]);
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }
      const item = existing.rows[0];
      if (item.owner_id !== req.user.id && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Not authorized to delete this listing' });
      }

      await pool.query('DELETE FROM items WHERE id = $1', [req.params.id]);
      return res.status(200).json({ message: 'Listing deleted' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
