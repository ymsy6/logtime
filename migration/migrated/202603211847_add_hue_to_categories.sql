-- Add hue column to categories table for custom coloring
ALTER TABLE categories ADD COLUMN hue INTEGER DEFAULT 200;
