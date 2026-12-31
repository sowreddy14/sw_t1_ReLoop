-- 002_add_message_read_status.sql
-- Track when messages are read by the recipient to compute unread counts

ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_messages_unread
  ON messages (conversation_id, sender_id)
  WHERE read_at IS NULL;
