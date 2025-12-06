-- Add is_active column to hostels table
ALTER TABLE hostels ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Update existing hostels to be active
UPDATE hostels SET is_active = true WHERE is_active IS NULL;

