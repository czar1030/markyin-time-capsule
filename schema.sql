CREATE TABLE IF NOT EXISTS capsules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'steady',
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  open_date TEXT NOT NULL,
  answers_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_capsules_slug ON capsules(slug);
