CREATE TABLE IF NOT EXISTS boards(id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')), created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS boards_status_created ON boards(status, created DESC);
CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY, uses INTEGER NOT NULL, expires INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS comments(id TEXT PRIMARY KEY, board_id TEXT NOT NULL REFERENCES boards(id), body TEXT NOT NULL, created INTEGER NOT NULL, author TEXT NOT NULL DEFAULT 'Anonymous');
CREATE INDEX IF NOT EXISTS comments_board_created ON comments(board_id, created DESC);

CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ownership(id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('board','comment')), digest TEXT NOT NULL);
