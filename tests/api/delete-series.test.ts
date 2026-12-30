// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { NextRequest } from 'next/server';
import { SCHEMA_SQL } from '@/lib/db';

const state = vi.hoisted(() => ({ db: null as unknown, mangaDir: '' }));

vi.mock('@/lib/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/db')>()),
  getDb: () => state.db,
}));
vi.mock('@/lib/settings', () => ({ getMangaDir: () => state.mangaDir }));

vi.mock('@/lib/admin-auth', () => ({ requireAdmin: () => null }));

import { DELETE } from '@/app/api/manga/[seriesId]/route';

let db: Database.Database;

const count = (table: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
const coversDir = (folder: string) => path.join(state.mangaDir, folder, '.covers');
const remove = (id: number) =>
  DELETE(new NextRequest(`http://localhost/api/manga/${id}`, { method: 'DELETE' }), {
    params: Promise.resolve({ seriesId: String(id) }),
  });

/** Series 1 and 2, each with a volume, progress, panel data, a finished queue and a cover. */
beforeEach(() => {
  state.mangaDir = fs.mkdtempSync(path.join(os.tmpdir(), 'manga-delete-'));
  db = new Database(':memory:');
  state.db = db;
  db.exec(SCHEMA_SQL);
  db.exec("INSERT INTO profiles (id, name) VALUES (1, 'Test')");
  for (const id of [1, 2]) {
    db.exec(`
      INSERT INTO series (id, title, folder_name) VALUES (${id}, 'S${id}', 'S${id}');
      INSERT INTO volumes (id, series_id, title, filename) VALUES (${id}, ${id}, 'V', 'v.pdf');
      INSERT INTO reading_progress (profile_id, volume_id, current_page) VALUES (1, ${id}, 9);
      INSERT INTO panel_data (volume_id, page_number, panels_json, page_type) VALUES (${id}, 1, '[]', 'blank');
      INSERT INTO panel_queue (id, series_id, status) VALUES (${id}, ${id}, 'completed');
      INSERT INTO panel_queue_items (queue_id, volume_id, sort_order, status) VALUES (${id}, ${id}, 0, 'completed');
    `);
    fs.mkdirSync(coversDir(`S${id}`), { recursive: true });
    fs.writeFileSync(path.join(coversDir(`S${id}`), 'series.jpg'), 'cover');
    fs.writeFileSync(path.join(state.mangaDir, `S${id}`, 'v.pdf'), 'pdf');
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  db.close();
  fs.rmSync(state.mangaDir, { recursive: true, force: true });
});

const TABLES = [
  'series',
  'volumes',
  'reading_progress',
  'panel_data',
  'panel_queue',
  'panel_queue_items',
];

describe('DELETE /api/manga/[seriesId]', () => {
  it('deletes a series that has panel data and queue history, and only that series', async () => {
    const res = await remove(1);

    expect(res.status).toBe(200);
    for (const table of TABLES) expect(count(table), table).toBe(1);
    expect(db.prepare('SELECT id FROM series').get()).toEqual({ id: 2 });
    expect(fs.existsSync(coversDir('S1'))).toBe(false);
    expect(fs.existsSync(coversDir('S2'))).toBe(true);
    expect(fs.existsSync(path.join(state.mangaDir, 'S1', 'v.pdf'))).toBe(true);
  });

  it('keeps everything, covers included, when the database delete fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    db.exec(`CREATE TRIGGER block BEFORE DELETE ON series
             BEGIN SELECT RAISE(ABORT, 'blocked'); END`);

    const res = await remove(1);

    expect(res.status).toBe(500);
    for (const table of TABLES) expect(count(table), table).toBe(2);
    expect(fs.existsSync(coversDir('S1'))).toBe(true);
  });

  it('cancels a paused detection queue for the series', async () => {
    db.exec("UPDATE panel_queue SET status = 'paused', created_at = '2999-01-01' WHERE id = 1");
    expect((await remove(1)).status).toBe(200);
    expect(count('panel_queue')).toBe(1);
  });

  it('returns 404 for an unknown series', async () => {
    expect((await remove(99)).status).toBe(404);
  });
});
