-- Clicks on Gitoryx links. No IPs or personal data: same anonymous ids as analytics_events.
CREATE TABLE IF NOT EXISTS analytics_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp INTEGER NOT NULL,
    visitor_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    path TEXT NOT NULL,
    target TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clicks_timestamp ON analytics_clicks(timestamp);
CREATE INDEX IF NOT EXISTS idx_clicks_visitor ON analytics_clicks(visitor_id);
