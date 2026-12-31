const app = require('./app');
const env = require('./config/env');
const { pool } = require('./config/db');

async function ensureStartupMigrations() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      ALTER TABLE messages
        ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;
      CREATE INDEX IF NOT EXISTS idx_messages_unread
        ON messages (conversation_id, sender_id)
        WHERE read_at IS NULL;
    `);
    await pool.query(
      `INSERT INTO schema_migrations (filename)
       VALUES ('002_add_message_read_status.sql')
       ON CONFLICT (filename) DO NOTHING`
    );

    await pool.query(`
      ALTER TABLE items
        ADD COLUMN IF NOT EXISTS college_name VARCHAR(150);
      CREATE INDEX IF NOT EXISTS idx_items_college_name
        ON items (LOWER(college_name))
        WHERE college_name IS NOT NULL;
    `);
    await pool.query(
      `INSERT INTO schema_migrations (filename)
       VALUES ('003_add_item_college_name.sql')
       ON CONFLICT (filename) DO NOTHING`
    );

    await pool.query(`
      ALTER TABLE items
        DROP CONSTRAINT IF EXISTS items_pickup_not_blank;
      ALTER TABLE items
        ALTER COLUMN pickup_location SET DEFAULT '';
    `);
    await pool.query(
      `INSERT INTO schema_migrations (filename)
       VALUES ('004_drop_pickup_not_blank.sql')
       ON CONFLICT (filename) DO NOTHING`
    );

    await pool.query(`
      DO $$
      DECLARE
        rec RECORD;
      BEGIN
        FOR rec IN
          WITH ranked AS (
            SELECT
              id,
              FIRST_VALUE(id) OVER (
                PARTITION BY LEAST(owner_id, requester_id), GREATEST(owner_id, requester_id)
                ORDER BY updated_at DESC, created_at DESC
              ) AS keep_id,
              ROW_NUMBER() OVER (
                PARTITION BY LEAST(owner_id, requester_id), GREATEST(owner_id, requester_id)
                ORDER BY updated_at DESC, created_at DESC
              ) AS rn
            FROM conversations
          )
          SELECT id AS dup_id, keep_id
          FROM ranked
          WHERE rn > 1
        LOOP
          UPDATE messages
            SET conversation_id = rec.keep_id
            WHERE conversation_id = rec.dup_id;

          DELETE FROM conversations
            WHERE id = rec.dup_id;
        END LOOP;
      END $$;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_conversation_pair
        ON conversations (LEAST(owner_id, requester_id), GREATEST(owner_id, requester_id));
    `);
    await pool.query(
      `INSERT INTO schema_migrations (filename)
       VALUES ('005_unique_conversation_pair.sql')
       ON CONFLICT (filename) DO NOTHING`
    );

    console.log('Verified startup schema migrations.');
  } catch (err) {
    console.warn('Warning: could not verify startup migrations:', err.message);
  }
}

let server;

ensureStartupMigrations().finally(() => {
  server = app.listen(env.port, () => {
    console.log(`ReLoop backend running on http://localhost:${env.port} (${env.nodeEnv})`);
    console.log(`Health check: http://localhost:${env.port}/api/health`);
    console.log(`DB health check: http://localhost:${env.port}/api/health/db`);
  });
});

function gracefulShutdown(signal) {
  console.log(`\nReceived ${signal}. Closing server gracefully...`);
  if (!server) {
    process.exit(0);
    return;
  }
  server.close(async () => {
    try {
      await pool.end();
      console.log('Database pool closed.');
    } catch (err) {
      console.error('Error closing database pool:', err.message);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
