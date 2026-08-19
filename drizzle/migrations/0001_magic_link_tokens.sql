-- Migration: 0001_magic_link_tokens.sql
-- Adds the magic_link_tokens table for passwordless email auth.
-- Apply with:
--   wrangler d1 execute bhagis-kitchen-db --remote --file=drizzle/migrations/0001_magic_link_tokens.sql

CREATE TABLE IF NOT EXISTS `magic_link_tokens` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `email` text NOT NULL,
  `token` text NOT NULL,
  `expires_at` integer NOT NULL,
  `used_at` integer,
  `created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `magic_link_tokens_token_unique` ON `magic_link_tokens` (`token`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `magic_link_tokens_email_idx` ON `magic_link_tokens` (`email`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `magic_link_tokens_token_idx` ON `magic_link_tokens` (`token`);
