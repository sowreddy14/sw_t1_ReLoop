const bcrypt = require('bcrypt');
const { pool } = require('../src/config/db');
const env = require('../src/config/env');

async function seedAdmin() {
  const name = (process.env.ADMIN_NAME || 'ReLoop Admin').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env before running seed:admin.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    const existing = await client.query('SELECT id, role FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      if (existing.rows[0].role !== 'ADMIN') {
        await client.query('UPDATE users SET role = $1 WHERE id = $2', ['ADMIN', existing.rows[0].id]);
        console.log(`Existing user ${email} promoted to ADMIN.`);
      } else {
        console.log(`Admin account ${email} already exists.`);
      }
      return;
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    await client.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [name, email, passwordHash, 'ADMIN']
    );
    console.log(`Admin account created for ${email}.`);
  } finally {
    client.release();
    await pool.end();
  }
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err.message);
  process.exit(1);
});
