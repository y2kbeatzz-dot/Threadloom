CREATE TABLE IF NOT EXISTS boards(id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')), created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS boards_status_created ON boards(status, created DESC);
CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY, uses INTEGER NOT NULL, expires INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS comments(id TEXT PRIMARY KEY, board_id TEXT NOT NULL REFERENCES boards(id), body TEXT NOT NULL, created INTEGER NOT NULL, author TEXT NOT NULL DEFAULT 'Anonymous');
CREATE INDEX IF NOT EXISTS comments_board_created ON comments(board_id, created DESC);

CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ownership(id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('board','comment')), digest TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('board','comment')), target TEXT NOT NULL, reason TEXT NOT NULL, fingerprint TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('open','dismissed','removed')), created INTEGER NOT NULL, UNIQUE(kind,target,fingerprint));
CREATE INDEX IF NOT EXISTS reports_queue ON reports(state,created DESC);
CREATE TABLE IF NOT EXISTS staff(id TEXT PRIMARY KEY, name TEXT NOT NULL, digest TEXT UNIQUE NOT NULL, active INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS actions(id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, created INTEGER NOT NULL);
