-- Lonely Octopus Audience Intelligence Dashboard
-- SQLite Schema

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    last_login    TEXT
);

-- ============================================================
-- SOURCES
-- ============================================================
CREATE TABLE IF NOT EXISTS sources (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    type           TEXT NOT NULL CHECK(type IN ('youtube', 'linkedin', 'csv')),
    label          TEXT NOT NULL,
    external_id    TEXT,
    config         TEXT NOT NULL DEFAULT '{}',
    status         TEXT NOT NULL DEFAULT 'idle'
                       CHECK(status IN ('idle', 'running', 'success', 'error')),
    last_synced_at TEXT,
    last_error     TEXT,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- INGESTION RUNS
-- ============================================================
CREATE TABLE IF NOT EXISTS ingestion_runs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id       INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
    started_at      TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at     TEXT,
    status          TEXT NOT NULL DEFAULT 'running'
                        CHECK(status IN ('running', 'success', 'error')),
    comments_added  INTEGER NOT NULL DEFAULT 0,
    error_message   TEXT
);

-- ============================================================
-- RAW COMMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS comments (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id    INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
    external_id  TEXT,
    author       TEXT,
    body         TEXT NOT NULL,
    published_at TEXT,
    ingested_at  TEXT NOT NULL DEFAULT (datetime('now')),
    metadata     TEXT NOT NULL DEFAULT '{}',
    UNIQUE(source_id, external_id)
);

CREATE INDEX IF NOT EXISTS idx_comments_source    ON comments(source_id);
CREATE INDEX IF NOT EXISTS idx_comments_published ON comments(published_at);
CREATE INDEX IF NOT EXISTS idx_comments_ingested  ON comments(ingested_at);

-- ============================================================
-- CLUSTER RUNS
-- ============================================================
CREATE TABLE IF NOT EXISTS cluster_runs (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at          TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at         TEXT,
    status              TEXT NOT NULL DEFAULT 'running'
                            CHECK(status IN ('running', 'success', 'error')),
    comments_processed  INTEGER NOT NULL DEFAULT 0,
    themes_generated    INTEGER NOT NULL DEFAULT 0,
    model_used          TEXT,
    error_message       TEXT,
    source_filter       TEXT
);

-- ============================================================
-- THEMES
-- ============================================================
CREATE TABLE IF NOT EXISTS themes (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT NOT NULL,
    description    TEXT,
    color          TEXT DEFAULT '#4d76ff',
    comment_count  INTEGER NOT NULL DEFAULT 0,
    avg_severity   REAL,
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT NOT NULL DEFAULT (datetime('now')),
    cluster_run_id INTEGER REFERENCES cluster_runs(id)
);

-- ============================================================
-- COMMENT_THEMES  (many-to-many)
-- ============================================================
CREATE TABLE IF NOT EXISTS comment_themes (
    comment_id  INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    theme_id    INTEGER NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
    confidence  REAL NOT NULL DEFAULT 1.0,
    is_primary  INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (comment_id, theme_id)
);

CREATE INDEX IF NOT EXISTS idx_comment_themes_theme   ON comment_themes(theme_id);
CREATE INDEX IF NOT EXISTS idx_comment_themes_comment ON comment_themes(comment_id);

-- ============================================================
-- PAIN POINTS
-- ============================================================
CREATE TABLE IF NOT EXISTS pain_points (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    theme_id            INTEGER REFERENCES themes(id) ON DELETE SET NULL,
    title               TEXT NOT NULL,
    description         TEXT NOT NULL,
    category            TEXT NOT NULL DEFAULT 'pain_point'
                            CHECK(category IN ('pain_point', 'feature_request', 'competitor_frustration')),
    severity            INTEGER NOT NULL CHECK(severity BETWEEN 1 AND 5),
    frequency           INTEGER NOT NULL DEFAULT 1,
    first_seen_at       TEXT NOT NULL DEFAULT (datetime('now')),
    last_seen_at        TEXT NOT NULL DEFAULT (datetime('now')),
    is_resolved         INTEGER NOT NULL DEFAULT 0,
    source_ids          TEXT NOT NULL DEFAULT '[]',
    example_comment_ids TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_pain_points_severity ON pain_points(severity DESC);
CREATE INDEX IF NOT EXISTS idx_pain_points_theme    ON pain_points(theme_id);
CREATE INDEX IF NOT EXISTS idx_pain_points_category ON pain_points(category);

-- ============================================================
-- RECOMMENDATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS recommendations (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    title                 TEXT NOT NULL,
    rationale             TEXT NOT NULL,
    priority              INTEGER NOT NULL DEFAULT 3 CHECK(priority BETWEEN 1 AND 5),
    linked_theme_ids      TEXT NOT NULL DEFAULT '[]',
    linked_pain_point_ids TEXT NOT NULL DEFAULT '[]',
    generated_at          TEXT NOT NULL DEFAULT (datetime('now')),
    cluster_run_id        INTEGER REFERENCES cluster_runs(id),
    is_dismissed          INTEGER NOT NULL DEFAULT 0
);

-- ============================================================
-- REFRESH LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS refresh_log (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    triggered_at        TEXT NOT NULL DEFAULT (datetime('now')),
    trigger_type        TEXT NOT NULL CHECK(trigger_type IN ('manual', 'scheduled')),
    sources_refreshed   INTEGER NOT NULL DEFAULT 0,
    status              TEXT NOT NULL DEFAULT 'running'
                            CHECK(status IN ('running', 'success', 'partial', 'error'))
);
