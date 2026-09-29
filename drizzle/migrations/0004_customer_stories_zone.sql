-- Migration 0004: Add zone column to customer_stories
-- zone = 'shelf' for Shelf Collection reviews
-- zone = 'food'  for Pulavs & Curries reviews

ALTER TABLE customer_stories ADD COLUMN zone TEXT NOT NULL DEFAULT 'shelf';

-- Seeded stories 19-26 are the food/ready-to-eat testimonials
UPDATE customer_stories SET zone = 'food' WHERE id >= 19;
