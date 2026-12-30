import fs from 'fs';
import os from 'os';
import path from 'path';
import Database from 'better-sqlite3';
import JSZip from 'jszip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SCHEMA_SQL } from '@/lib/db';

const state = vi.hoisted(() => ({ db: null as unknown, dir: '' }));
vi.mock('@/lib/db', async (original) => ({
  ...(await original<typeof import('@/lib/db')>()),
  getDb: () => state.db,
}));
vi.mock('@/lib/settings', () => ({ getMangaDir: () => state.dir }));

import { backfillReadPageCounts } from '@/lib/page-counts';

let db: Database.Database;

beforeEach(async () => {
  state.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-counts-'));
  db = new Database(':memory:');
  db.exec(SCHEMA_SQL);
  state.db = db;
  fs.mkdirSync(path.join(state.dir, 'S'));
  const zip = new JSZip();
  ['1.jpg', '2.jpg', '3.jpg'].forEach((name) => zip.file(name, 'x'));
  fs.writeFileSync(
    path.join(state.dir, 'S', 'read.cbz'),
    await zip.generateAsync({ type: 'nodebuffer' }),
  );
  fs.writeFileSync(path.join(state.dir, 'S', 'broken.cbz'), 'not a zip');
  db.exec(`
    INSERT INTO profiles (id, name) VALUES (1, 'A');
    INSERT INTO series (id, title, folder_name) VALUES (1, 'S', 'S');
    INSERT INTO volumes (id, series_id, title, filename, page_count, format) VALUES
      (1, 1, 'broken', 'broken.cbz', NULL, 'cbz'),
      (2, 1, 'read', 'read.cbz', NULL, 'cbz'),
      (3, 1, 'unread', 'read.cbz', NULL, 'cbz'),
      (4, 1, 'known', 'read.cbz', 99, 'cbz');
    INSERT INTO reading_progress (profile_id, volume_id) VALUES (1, 1), (1, 2), (1, 4);
  `);
});

afterEach(() => {
  db.close();
  fs.rmSync(state.dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe('backfillReadPageCounts', () => {
  it('counts only read volumes with no count, and survives a broken file', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await backfillReadPageCounts()).toBe(1);
    expect(db.prepare('SELECT page_count FROM volumes ORDER BY id').pluck().all()).toEqual([
      null,
      3,
      null,
      99,
    ]);
  });
});
