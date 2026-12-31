-- 001_initial_schema.sql
-- ReLoop initial PostgreSQL schema (requires PostgreSQL 13+ for gen_random_uuid())

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'STUDENT'
    CHECK (role IN ('STUDENT', 'ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_name_not_blank CHECK (char_length(trim(name)) >= 2),
  CONSTRAINT users_email_lowercase CHECK (email = lower(email))
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 2. Items
CREATE TABLE IF NOT EXISTS items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  condition VARCHAR(40) NOT NULL
    CHECK (condition IN ('New', 'Like New', 'Good', 'Fair', 'Used')),
  listing_type VARCHAR(20) NOT NULL
    CHECK (listing_type IN ('DONATE', 'SELL')),
  price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  pickup_location VARCHAR(150) NOT NULL,
  image_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
    CHECK (status IN ('AVAILABLE', 'RESERVED', 'COMPLETED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT items_title_not_blank CHECK (char_length(trim(title)) >= 2),
  CONSTRAINT items_description_not_blank CHECK (char_length(trim(description)) >= 5),
  CONSTRAINT items_pickup_not_blank CHECK (char_length(trim(pickup_location)) >= 2),
  CONSTRAINT items_price_valid CHECK (
    (listing_type = 'DONATE' AND price = 0) OR
    (listing_type = 'SELL' AND price > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_items_owner_id ON items (owner_id);
CREATE INDEX IF NOT EXISTS idx_items_status ON items (status);
CREATE INDEX IF NOT EXISTS idx_items_category ON items (category);
CREATE INDEX IF NOT EXISTS idx_items_listing_type ON items (listing_type);
CREATE INDEX IF NOT EXISTS idx_items_created_at ON items (created_at DESC);

DROP TRIGGER IF EXISTS trg_items_updated_at ON items;
CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON items
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 3. Item Requests
CREATE TABLE IF NOT EXISTS item_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate active (PENDING) requests by the same student for the same item
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_pending_request
  ON item_requests (item_id, requester_id)
  WHERE status = 'PENDING';

-- Guarantee at most ONE accepted request per item at the database level
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_accepted_request_per_item
  ON item_requests (item_id)
  WHERE status = 'ACCEPTED';

CREATE INDEX IF NOT EXISTS idx_item_requests_item_id ON item_requests (item_id);
CREATE INDEX IF NOT EXISTS idx_item_requests_requester_id ON item_requests (requester_id);
CREATE INDEX IF NOT EXISTS idx_item_requests_status ON item_requests (status);

DROP TRIGGER IF EXISTS trg_item_requests_updated_at ON item_requests;
CREATE TRIGGER trg_item_requests_updated_at
  BEFORE UPDATE ON item_requests
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 4. Conversations (one per accepted request)
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  request_id UUID NOT NULL UNIQUE REFERENCES item_requests(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT conversations_distinct_participants CHECK (owner_id <> requester_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_owner_id ON conversations (owner_id);
CREATE INDEX IF NOT EXISTS idx_conversations_requester_id ON conversations (requester_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations (updated_at DESC);

DROP TRIGGER IF EXISTS trg_conversations_updated_at ON conversations;
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- 5. Messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT messages_body_not_blank CHECK (char_length(trim(body)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
  ON messages (conversation_id, created_at ASC);

-- 6. Exchanges (one per item / accepted request)
CREATE TABLE IF NOT EXISTS exchanges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL UNIQUE REFERENCES items(id) ON DELETE CASCADE,
  request_id UUID NOT NULL UNIQUE REFERENCES item_requests(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'ACCEPTED'
    CHECK (status IN ('ACCEPTED', 'HANDED_OVER', 'COMPLETED')),
  handed_over_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT exchanges_distinct_participants CHECK (owner_id <> requester_id)
);

CREATE INDEX IF NOT EXISTS idx_exchanges_owner_id ON exchanges (owner_id);
CREATE INDEX IF NOT EXISTS idx_exchanges_requester_id ON exchanges (requester_id);
CREATE INDEX IF NOT EXISTS idx_exchanges_status ON exchanges (status);

DROP TRIGGER IF EXISTS trg_exchanges_updated_at ON exchanges;
CREATE TRIGGER trg_exchanges_updated_at
  BEFORE UPDATE ON exchanges
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
