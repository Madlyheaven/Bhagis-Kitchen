-- Link moderated customer stories to a specific shelf or ready-to-eat product.
-- Null remains valid for general homepage testimonials.
ALTER TABLE customer_stories ADD COLUMN product_id TEXT;

CREATE INDEX customer_stories_product_idx ON customer_stories(product_id);
