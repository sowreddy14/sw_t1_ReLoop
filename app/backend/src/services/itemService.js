const db = require('../config/db');
const AppError = require('../utils/AppError');
const { ITEM_STATUS } = require('../utils/constants');
const { deleteUploadedFile, isValidUuid } = require('../utils/helpers');

const ITEM_SELECT = `
  SELECT
    i.id,
    i.owner_id,
    i.title,
    i.description,
    i.category,
    i.condition,
    i.listing_type,
    i.price::float8 AS price,
    i.pickup_location,
    i.college_name,
    i.image_url,
    i.status,
    i.created_at,
    i.updated_at,
    u.name AS owner_name,
    u.email AS owner_email
  FROM items i
  JOIN users u ON u.id = i.owner_id
`;

async function createItem(ownerId, data, uploadedFile) {
  const imageUrl = uploadedFile ? `/uploads/${uploadedFile.filename}` : null;

  try {
    const result = await db.query(
      `INSERT INTO items (
         owner_id, title, description, category, condition,
         listing_type, price, pickup_location, college_name, image_url, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING
         id, owner_id, title, description, category, condition,
         listing_type, price::float8 AS price, pickup_location, college_name, image_url,
         status, created_at, updated_at`,
      [
        ownerId,
        data.title,
        data.description,
        data.category,
        data.condition,
        data.listing_type,
        data.price,
        data.pickup_location || '',
        data.college_name || null,
        imageUrl,
        ITEM_STATUS.AVAILABLE,
      ]
    );

    return result.rows[0];
  } catch (err) {
    if (imageUrl) {
      deleteUploadedFile(imageUrl);
    }
    throw err;
  }
}

async function listItems(filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.status && filters.status !== 'ALL') {
    params.push(filters.status);
    conditions.push(`i.status = $${params.length}`);
  } else if (!filters.status) {
    // Default marketplace view shows available items
    params.push(ITEM_STATUS.AVAILABLE);
    conditions.push(`i.status = $${params.length}`);
  }

  if (filters.search) {
    params.push(`%${filters.search}%`);
    conditions.push(
      `(i.title ILIKE $${params.length} OR i.description ILIKE $${params.length} OR i.college_name ILIKE $${params.length})`
    );
  }

  if (filters.category && filters.category !== 'All') {
    params.push(filters.category);
    conditions.push(`i.category = $${params.length}`);
  }

  if (filters.college && filters.college !== 'All') {
    params.push(`%${filters.college}%`);
    conditions.push(`i.college_name ILIKE $${params.length}`);
  }

  if (filters.listing_type) {
    params.push(filters.listing_type);
    conditions.push(`i.listing_type = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = filters.limit || 50;
  const offset = filters.offset || 0;

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const result = await db.query(
    `${ITEM_SELECT} ${whereClause} ORDER BY i.created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  return result.rows;
}

async function getItemById(itemId, currentUserId = null) {
  if (!isValidUuid(itemId)) {
    throw new AppError(400, 'Invalid item ID.');
  }

  const result = await db.query(`${ITEM_SELECT} WHERE i.id = $1`, [itemId]);
  if (result.rows.length === 0) {
    throw new AppError(404, 'Item not found.');
  }

  const item = result.rows[0];

  if (currentUserId && item.owner_id !== currentUserId) {
    const reqRes = await db.query(
      `SELECT r.id, r.status, r.message, r.created_at,
              c.id AS conversation_id,
              e.id AS exchange_id, e.status AS exchange_status
       FROM item_requests r
       LEFT JOIN conversations c
         ON LEAST(c.owner_id, c.requester_id) = LEAST($3::uuid, r.requester_id)
        AND GREATEST(c.owner_id, c.requester_id) = GREATEST($3::uuid, r.requester_id)
       LEFT JOIN exchanges e ON e.request_id = r.id
       WHERE r.item_id = $1 AND r.requester_id = $2
       ORDER BY r.created_at DESC
       LIMIT 1`,
      [itemId, currentUserId, item.owner_id]
    );
    item.my_request = reqRes.rows[0] || null;
  } else {
    item.my_request = null;
  }

  return item;
}

async function getMyListings(ownerId) {
  const result = await db.query(
    `SELECT
       i.id,
       i.owner_id,
       i.title,
       i.description,
       i.category,
       i.condition,
       i.listing_type,
       i.price::float8 AS price,
       i.pickup_location,
       i.college_name,
       i.image_url,
       i.status,
       i.created_at,
       i.updated_at,
       COUNT(r.id) FILTER (WHERE r.status = 'PENDING')::int AS pending_requests_count
     FROM items i
     LEFT JOIN item_requests r ON r.item_id = i.id
     WHERE i.owner_id = $1
     GROUP BY i.id
     ORDER BY i.created_at DESC`,
    [ownerId]
  );

  return result.rows;
}

async function updateItem(itemId, ownerId, data, uploadedFile, removeImage = false) {
  if (!isValidUuid(itemId)) {
    if (uploadedFile) deleteUploadedFile(`/uploads/${uploadedFile.filename}`);
    throw new AppError(400, 'Invalid item ID.');
  }

  const existingRes = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);
  if (existingRes.rows.length === 0) {
    if (uploadedFile) deleteUploadedFile(`/uploads/${uploadedFile.filename}`);
    throw new AppError(404, 'Item not found.');
  }

  const existing = existingRes.rows[0];
  if (existing.owner_id !== ownerId) {
    if (uploadedFile) deleteUploadedFile(`/uploads/${uploadedFile.filename}`);
    throw new AppError(403, 'You can only edit your own listings.');
  }

  if (existing.status === ITEM_STATUS.COMPLETED) {
    if (uploadedFile) deleteUploadedFile(`/uploads/${uploadedFile.filename}`);
    throw new AppError(409, 'Completed listings cannot be edited.');
  }

  let nextImageUrl = existing.image_url;
  let oldImageToDelete = null;

  if (uploadedFile) {
    nextImageUrl = `/uploads/${uploadedFile.filename}`;
    oldImageToDelete = existing.image_url;
  } else if (removeImage) {
    nextImageUrl = null;
    oldImageToDelete = existing.image_url;
  }

  const result = await db.query(
    `UPDATE items
     SET title = $1,
         description = $2,
         category = $3,
         condition = $4,
         listing_type = $5,
         price = $6,
         pickup_location = $7,
         college_name = $8,
         image_url = $9
     WHERE id = $10
     RETURNING
       id, owner_id, title, description, category, condition,
       listing_type, price::float8 AS price, pickup_location, college_name, image_url,
       status, created_at, updated_at`,
    [
      data.title,
      data.description,
      data.category,
      data.condition,
      data.listing_type,
      data.price,
      data.pickup_location || '',
      data.college_name || null,
      nextImageUrl,
      itemId,
    ]
  );

  if (oldImageToDelete) {
    deleteUploadedFile(oldImageToDelete);
  }

  return result.rows[0];
}

async function deleteItem(itemId, ownerId) {
  if (!isValidUuid(itemId)) {
    throw new AppError(400, 'Invalid item ID.');
  }

  const existingRes = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);
  if (existingRes.rows.length === 0) {
    throw new AppError(404, 'Item not found.');
  }

  const existing = existingRes.rows[0];
  if (existing.owner_id !== ownerId) {
    throw new AppError(403, 'You can only delete your own listings.');
  }

  if (existing.status !== ITEM_STATUS.AVAILABLE) {
    throw new AppError(
      409,
      'Only available listings can be deleted. Reserved or completed listings are part of an exchange.'
    );
  }

  await db.query('DELETE FROM items WHERE id = $1', [itemId]);

  if (existing.image_url) {
    deleteUploadedFile(existing.image_url);
  }

  return { id: itemId };
}

async function getPublicStats() {
  const result = await db.query(
    `SELECT
       COUNT(*)::int AS total_listed,
       COUNT(*) FILTER (WHERE listing_type = 'DONATE')::int AS total_donated,
       COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS total_reused
     FROM items`
  );

  return result.rows[0] || { total_listed: 0, total_donated: 0, total_reused: 0 };
}

async function getCollegeNames() {
  const result = await db.query(
    `SELECT DISTINCT TRIM(college_name) AS college_name
     FROM items
     WHERE college_name IS NOT NULL AND TRIM(college_name) <> ''
     ORDER BY college_name ASC`
  );

  return result.rows.map((row) => row.college_name);
}

module.exports = {
  createItem,
  listItems,
  getItemById,
  getMyListings,
  updateItem,
  deleteItem,
  getPublicStats,
  getCollegeNames,
};
