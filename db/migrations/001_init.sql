-- Initial schema for QNews on Neon (Postgres).
--
-- Columns that the website and the mobile app read are camelCase and quoted, so the
-- JSON the API returns keeps exactly the field names the clients already use
-- (newsId, headlineEn, likedBy, ...). Internal tables use snake_case.

-- Accounts. Passwords are stored only as scrypt hashes (see lib/server/passwords.js).
-- The email column is called "qnews" because that is the field name the clients use.
CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qnews           text NOT NULL UNIQUE CHECK (qnews = lower(qnews)),
  "passwordHash"  text NOT NULL,
  "firstName"     text NOT NULL DEFAULT '',
  "lastName"      text NOT NULL DEFAULT '',
  "phoneNumber"   text NOT NULL DEFAULT '',
  role            text NOT NULL DEFAULT 'User'
                  CHECK (role IN ('User', 'Employee', 'Admin', 'SuperAdmin')),
  status          text NOT NULL DEFAULT 'Active',
  "createdAt"     timestamptz NOT NULL DEFAULT now(),
  "updatedAt"     timestamptz NOT NULL DEFAULT now()
);

-- Long-lived refresh tokens. Only a SHA-256 hash is stored; each token is single-use
-- (rotated on every refresh) and all of a user's tokens go when the user is deleted.
CREATE TABLE refresh_tokens (
  token_hash  text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refresh_tokens_user_idx ON refresh_tokens (user_id);
CREATE INDEX refresh_tokens_expires_idx ON refresh_tokens (expires_at);

-- One-time password reset codes (HMAC of the code, never the code itself).
CREATE TABLE password_reset_codes (
  email       text PRIMARY KEY,
  code_hash   text NOT NULL,
  expires_at  timestamptz NOT NULL,
  attempts    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Fixed-window counters for sign-in / sign-up rate limiting.
CREATE TABLE auth_rate_limits (
  key           text PRIMARY KEY,
  count         integer NOT NULL,
  window_start  timestamptz NOT NULL
);

-- News articles. Rows (and their images) are deleted after NEWS_RETENTION_DAYS.
CREATE TABLE news (
  "newsId"      text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "headlineEn"  text NOT NULL,
  "headlineTe"  text NOT NULL,
  "newsEn"      text NOT NULL,
  "newsTe"      text NOT NULL,
  image         text NOT NULL DEFAULT '',
  category      text NOT NULL,
  status        text NOT NULL DEFAULT 'Pending',
  "employeeId"  text NOT NULL DEFAULT '',
  slug          text NOT NULL DEFAULT '',
  likes         integer NOT NULL DEFAULT 0 CHECK (likes >= 0),
  "likedBy"     jsonb NOT NULL DEFAULT '[]'::jsonb,
  comments      jsonb NOT NULL DEFAULT '[]'::jsonb,
  "createdAt"   timestamptz NOT NULL DEFAULT now(),
  "updatedAt"   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX news_created_idx ON news ("createdAt" DESC);
CREATE INDEX news_category_created_idx ON news (category, "createdAt" DESC);

-- Videos: synced from the YouTube channel feeds or added by staff.
-- Deleted after VIDEO_RETENTION_DAYS (by published date).
CREATE TABLE videos (
  "videoId"    text PRIMARY KEY,
  "channelId"  text,
  "titleEn"    text NOT NULL DEFAULT '',
  "titleTe"    text NOT NULL DEFAULT '',
  title        text NOT NULL DEFAULT '',
  category     text NOT NULL DEFAULT 'Recorded',
  "URL"        text NOT NULL,
  thumbnail    text NOT NULL DEFAULT '',
  published    timestamptz NOT NULL DEFAULT now(),
  status       text NOT NULL DEFAULT 'Pending',
  source       text NOT NULL DEFAULT 'manual',
  "createdAt"  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX videos_published_idx ON videos (published DESC);

-- E-paper editions.
CREATE TABLE papers (
  "paperId"       text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  date            text NOT NULL,
  month           text NOT NULL,
  year            text NOT NULL,
  "fileUrl"       text NOT NULL,
  "thumbnailUrl"  text NOT NULL,
  "publishedAt"   timestamptz NOT NULL,
  "createdAt"     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX papers_published_idx ON papers ("publishedAt" DESC);
