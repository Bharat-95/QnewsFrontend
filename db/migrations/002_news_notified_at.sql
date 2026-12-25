-- When the push notification for an approved article was sent.
-- NULL means not sent yet; it is set once so each article is announced at most once.
ALTER TABLE news ADD COLUMN IF NOT EXISTS "notifiedAt" timestamptz;
