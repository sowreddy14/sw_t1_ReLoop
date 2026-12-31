-- Allow empty pickup_location now that pickup location input is removed from listings
ALTER TABLE items
  DROP CONSTRAINT IF EXISTS items_pickup_not_blank;

ALTER TABLE items
  ALTER COLUMN pickup_location SET DEFAULT '';
