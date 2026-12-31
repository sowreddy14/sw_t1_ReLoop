const db = require('../config/db');
const AppError = require('../utils/AppError');
const { deleteUploadedFile, isValidUuid } = require('../utils/helpers');

async function listAllUsers() {
  const result = await db.query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.role,
       u.created_at,
       u.updated_at,
       COUNT(DISTINCT i.id)::int AS listings_count,
       COUNT(DISTINCT r.id)::int AS requests_count
     FROM users u
     LEFT JOIN items i ON i.owner_id = u.id
     LEFT JOIN item_requests r ON r.requester_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );

  return result.rows;
}

async function listAllItems() {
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
       i.image_url,
       i.status,
       i.created_at,
       i.updated_at,
       u.name AS owner_name,
       u.email AS owner_email,
       COUNT(r.id)::int AS requests_count
     FROM items i
     JOIN users u ON u.id = i.owner_id
     LEFT JOIN item_requests r ON r.item_id = i.id
     GROUP BY i.id, u.name, u.email
     ORDER BY i.created_at DESC`
  );

  return result.rows;
}

async function removeItemAsAdmin(itemId) {
  if (!isValidUuid(itemId)) {
    throw new AppError(400, 'Invalid item ID.');
  }

  const existingRes = await db.query('SELECT id, image_url FROM items WHERE id = $1', [itemId]);
  if (existingRes.rows.length === 0) {
    throw new AppError(404, 'Item not found.');
  }

  const existing = existingRes.rows[0];
  await db.query('DELETE FROM items WHERE id = $1', [itemId]);

  if (existing.image_url) {
    deleteUploadedFile(existing.image_url);
  }

  return { id: itemId };
}

module.exports = {
  listAllUsers,
  listAllItems,
  removeItemAsAdmin,
};
