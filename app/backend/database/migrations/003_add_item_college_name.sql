-- Add optional college_name column to items for campus-based filtering
ALTER TABLE items
  ADD COLUMN IF NOT EXISTS college_name VARCHAR(150);

CREATE INDEX IF NOT EXISTS idx_items_college_name
  ON items (LOWER(college_name))
  WHERE college_name IS NOT NULL;
