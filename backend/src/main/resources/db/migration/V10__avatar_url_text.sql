-- Allow storing small canvas-resized avatar images as base64 data URLs
ALTER TABLE users ALTER COLUMN avatar_url TYPE TEXT;
