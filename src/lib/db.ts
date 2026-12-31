import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

let db: Database.Database | null = null;

/**
 * Canonical table + index DDL. Shared between {@link getDb} and the test
 * harness so an in-memory test database is always built from the exact same
 * shape as production — a schema change can't leave tests green against a
 * stale shape.
 */
export const SCHEMA_SQL = `
    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      avatar TEXT,
      reading_direction TEXT DEFAULT 'rtl',
      theme TEXT DEFAULT 'dark',
      reader_settings TEXT DEFAULT '{}',
      is_child INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS series (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      folder_name TEXT NOT NULL UNIQUE,
      cover_path TEXT,
      author TEXT,
      description TEXT,
      mangadex_id TEXT,
      kind TEXT NOT NULL DEFAULT 'volume',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS volumes (
      id INTEGER PRIMARY KEY,
      series_id INTEGER REFERENCES series(id),
      title TEXT NOT NULL,
      filename TEXT NOT NULL,
      -- REAL so chapter series can hold fractional numbers (e.g. 10.5). Existing
      -- whole-number volumes read back identically (3 == 3.0); no data migration.
      volume_number REAL,
      page_count INTEGER,
      format TEXT NOT NULL DEFAULT 'pdf',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reading_progress (
      id INTEGER PRIMARY KEY,
      profile_id INTEGER REFERENCES profiles(id),
      volume_id INTEGER REFERENCES volumes(id),
      current_page INTEGER DEFAULT 1,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(profile_id, volume_id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS panel_data (
      id INTEGER PRIMARY KEY,
      volume_id INTEGER REFERENCES volumes(id),
      page_number INTEGER NOT NULL,
      panels_json TEXT NOT NULL,
      reading_tree_json TEXT,
      page_type TEXT NOT NULL,
      processing_time_ms INTEGER,
      confidence_threshold REAL,
      -- Page width / height, so ordering can recognise two-page spreads.
      page_aspect REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(volume_id, page_number)
    );

    CREATE TABLE IF NOT EXISTS panel_queue (
      id INTEGER PRIMARY KEY,
      series_id INTEGER REFERENCES series(id),
      status TEXT NOT NULL DEFAULT 'pending',
      -- Always written explicitly (see resolveConfidence); this default is never used.
      confidence_threshold REAL NOT NULL DEFAULT 0.25,
      force INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME
    );

    CREATE TABLE IF NOT EXISTS panel_queue_items (
      id INTEGER PRIMARY KEY,
      queue_id INTEGER REFERENCES panel_queue(id) ON DELETE CASCADE,
      volume_id INTEGER REFERENCES volumes(id),
      sort_order INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      total_pages INTEGER DEFAULT 0,
      processed_pages INTEGER DEFAULT 0,
      current_page INTEGER DEFAULT 0,
      started_at DATETIME,
      completed_at DATETIME,
      error TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_volumes_series ON volumes(series_id);
    CREATE INDEX IF NOT EXISTS idx_panel_data_volume ON panel_data(volume_id);
    CREATE INDEX IF NOT EXISTS idx_panel_data_volume_page ON panel_data(volume_id, page_number);
    CREATE INDEX IF NOT EXISTS idx_panel_queue_items_queue ON panel_queue_items(queue_id, status);
`;

export function getDb(): Database.Database {
  if (db) {
    return db;
  }

  const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH ?? 'data/manga-reader.db');

  const dbDir = path.dirname(dbPath);
  fs.mkdirSync(dbDir, { recursive: true });

  db = new Database(dbPath);

  db.pragma('journal_mode = WAL');

  db.exec(SCHEMA_SQL);

  // Migration: add reader_settings column if missing (existing DBs)
  const columns = db.pragma('table_info(profiles)') as { name: string }[];
  if (!columns.some((c) => c.name === 'reader_settings')) {
    db.exec(`ALTER TABLE profiles ADD COLUMN reader_settings TEXT DEFAULT '{}'`);
  }

  // Migration: add mangadex_id column if missing (existing DBs)
  const seriesColumns = db.pragma('table_info(series)') as { name: string }[];
  if (!seriesColumns.some((c) => c.name === 'mangadex_id')) {
    db.exec(`ALTER TABLE series ADD COLUMN mangadex_id TEXT`);
  }

  // Migration: add is_child column if missing (existing DBs)
  if (!columns.some((c) => c.name === 'is_child')) {
    db.exec(`ALTER TABLE profiles ADD COLUMN is_child INTEGER DEFAULT 0`);
  }

  // Migration: add series.kind column if missing (existing DBs). Pre-existing
  // series predate chapter support, so they backfill to 'volume' and render
  // exactly as before.
  if (!seriesColumns.some((c) => c.name === 'kind')) {
    db.exec(`ALTER TABLE series ADD COLUMN kind TEXT NOT NULL DEFAULT 'volume'`);
  }

  // Migration: add volumes.format column if missing (existing DBs).
  // Existing rows pre-date CBZ support, so they backfill to 'pdf'.
  const volumeColumns = db.pragma('table_info(volumes)') as { name: string }[];
  if (!volumeColumns.some((c) => c.name === 'format')) {
    db.exec(`ALTER TABLE volumes ADD COLUMN format TEXT NOT NULL DEFAULT 'pdf'`);
  }

  // Migration: add panel_data.page_aspect if missing (existing DBs). Rows stay
  // NULL until backfillPageAspects() measures them after boot.
  const panelColumns = db.pragma('table_info(panel_data)') as { name: string }[];
  if (!panelColumns.some((c) => c.name === 'page_aspect')) {
    db.exec(`ALTER TABLE panel_data ADD COLUMN page_aspect REAL`);
  }

  return db;
}
