-- Run this once in the D1 Console for the launch pages. It is safe to run more than once.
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
