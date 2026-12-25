-- One row per finished game. `data` is the game exactly as the app keeps it
-- ({ teams, roundUp, turns, finishedAt }); every statistic is computed from it in the app.
CREATE TABLE IF NOT EXISTS games (
  id          TEXT PRIMARY KEY,   -- random id made by the phone at Start
  key_hash    TEXT NOT NULL,      -- sha256 of the phone's secret key; only that phone may update the row
  finished_at TEXT NOT NULL,      -- ISO time the game ended
  data        TEXT NOT NULL,      -- JSON
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS games_finished ON games(finished_at);
