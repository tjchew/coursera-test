-- No personal data is stored: only lead IDs, timestamps and bot state.
CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS seen (lead_id TEXT PRIMARY KEY, alerted_at INTEGER NOT NULL);
