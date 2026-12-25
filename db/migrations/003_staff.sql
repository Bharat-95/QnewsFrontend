-- Reporters and other staff shown as the byline on news. These are profiles,
-- not login accounts: a reporter does not need to sign in.
CREATE TABLE IF NOT EXISTS staff (
  "staffId"     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "nameEn"      text NOT NULL CHECK (length(btrim("nameEn")) BETWEEN 1 AND 80),
  "nameTe"      text NOT NULL DEFAULT '',
  designation   text NOT NULL DEFAULT '',
  area          text NOT NULL DEFAULT '',
  district      text NOT NULL DEFAULT '',
  phone         text NOT NULL DEFAULT '',
  photo         text NOT NULL DEFAULT '',
  active        boolean NOT NULL DEFAULT true,
  "createdAt"   timestamptz NOT NULL DEFAULT now(),
  "updatedAt"   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_active_name_idx ON staff (active, "nameEn");

-- The reporter of each article. "reporter" is a copy of their details taken
-- when the news is added (news lives 7 days, so a copy never goes stale for
-- long); "employeeId" keeps holding their name for older app versions.
ALTER TABLE news ADD COLUMN IF NOT EXISTS "staffId" uuid REFERENCES staff ("staffId") ON DELETE SET NULL;
ALTER TABLE news ADD COLUMN IF NOT EXISTS reporter jsonb;
CREATE INDEX IF NOT EXISTS news_staff_idx ON news ("staffId");
