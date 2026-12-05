-- Run this only if you already ran an earlier schema.sql. Paste all of it once.
ALTER TABLE applications ADD COLUMN title TEXT;
ALTER TABLE users ADD COLUMN birth_day INTEGER;
ALTER TABLE users ADD COLUMN birth_month INTEGER;
ALTER TABLE waitlist ADD COLUMN birth_day INTEGER;
ALTER TABLE waitlist ADD COLUMN birth_month INTEGER;
ALTER TABLE waitlist ADD COLUMN phone TEXT;
ALTER TABLE waitlist ADD COLUMN email_consent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE waitlist ADD COLUMN sms_consent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE waitlist ADD COLUMN province TEXT;

CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  first TEXT NOT NULL,
  province TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS postcards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  photo_key TEXT NOT NULL,
  place TEXT NOT NULL,
  story TEXT NOT NULL,
  signed TEXT NOT NULL,
  consent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  data TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
