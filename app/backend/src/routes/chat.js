import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const messageSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(1000),
});

export function createChatRouter(pool) {
  const router = Router();

  router.get('/', authenticate, async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT c.*, e.status AS exchange_status, i.name AS item_name,
                owner.name AS owner_name, requester.name AS requester_name
         FROM conversations c
         JOIN exchanges e ON e.id = c.exchange_id
         JOIN items i ON i.id = e.item_id
         JOIN users owner ON owner.id = c.owner_id
         JOIN users requester ON requester.id = c.requester_id
         WHERE c.owner_id = $1 OR c.requester_id = $1
         ORDER BY c.created_at DESC`,
        [req.user.id]
      );
      return res.status(200).json({ conversations: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id/messages', authenticate, async (req, res, next) => {
    try {
      const convRes = await pool.query('SELECT * FROM conversations WHERE id = $1', [req.params.id]);
      if (convRes.rows.length === 0) {
        return res.status(404).json({ error: 'Conversation not found' });
      }
      const conv = convRes.rows[0];
      if (conv.owner_id !== req.user.id && conv.requester_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to access this conversation' });
      }

      const msgRes = await pool.query(
        `SELECT m.*, u.name AS sender_name
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.conversation_id = $1
         ORDER BY m.created_at ASC`,
        [req.params.id]
      );
      return res.status(200).json({ messages: msgRes.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/messages', authenticate, async (req, res, next) => {
    try {
      const convRes = await pool.query('SELECT * FROM conversations WHERE id = $1', [req.params.id]);
      if (convRes.rows.length === 0) {
        return res.status(404).json({ error: 'Conversation not found' });
      }
      const conv = convRes.rows[0];
      if (conv.owner_id !== req.user.id && conv.requester_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to send messages in this conversation' });
      }

      const parsed = messageSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const msgRes = await pool.query(
        `INSERT INTO messages (conversation_id, sender_id, content)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [req.params.id, req.user.id, parsed.data.content]
      );
      return res.status(201).json({ message: msgRes.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
