CREATE TABLE IF NOT EXISTS boards(id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')), created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS boards_status_created ON boards(status, created DESC);
CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY, uses INTEGER NOT NULL, expires INTEGER NOT NULL);
