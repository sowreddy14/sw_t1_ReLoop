-- Ensure strictly ONE private conversation per pair of users (regardless of role direction)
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
