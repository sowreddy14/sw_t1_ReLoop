const fs = require('fs');
const path = require('path');
const env = require('../config/env');

function deleteUploadedFile(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return;
  if (!imageUrl.startsWith('/uploads/')) return;

  const filename = path.basename(imageUrl);
  // Extra guard against traversal
  if (!filename || filename === '.' || filename === '..') return;

  const filePath = path.join(env.uploadDir, filename);
  if (!filePath.startsWith(env.uploadDir)) return;

  fs.unlink(filePath, (err) => {
    if (err && err.code !== 'ENOENT') {
      console.error('Failed to remove uploaded file:', err.message);
    }
  });
}

function toSafeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function isValidUuid(value) {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

module.exports = {
  deleteUploadedFile,
  toSafeUser,
  isValidUuid,
};
