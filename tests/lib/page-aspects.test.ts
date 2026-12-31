import fs from 'fs';
import os from 'os';
import path from 'path';
import Database from 'better-sqlite3';
import JSZip from 'jszip';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SCHEMA_SQL } from '@/lib/db';

const state = vi.hoisted(() => ({ db: null as unknown, dir: '' }));
vi.mock('@/lib/db', async (original) => ({
  ...(await original<typeof import('@/lib/db')>()),
  getDb: () => state.db,
}));
vi.mock('@/lib/settings', () => ({ getMangaDir: () => state.dir }));

import { backfillPageAspects } from '@/lib/page-aspects';

let db: Database.Database;

beforeEach(async () => {
  state.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-aspects-'));
  db = new Database(':memory:');
  db.exec(SCHEMA_SQL);
  state.db = db;
  fs.mkdirSync(path.join(state.dir, 'S'));
  const zip = new JSZip();
  const image = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: 'white' } })
      .png()
      .toBuffer();
  zip.file('1.png', await image(20, 30));
  zip.file('2.png', await image(60, 40));
  zip.file('3.png', 'not an image');
  fs.writeFileSync(
    path.join(state.dir, 'S', 'read.cbz'),
    await zip.generateAsync({ type: 'nodebuffer' }),
  );
  fs.writeFileSync(path.join(state.dir, 'S', 'broken.cbz'), 'not a zip');
  db.exec(`
    INSERT INTO series (id, title, folder_name) VALUES (1, 'S', 'S');
    INSERT INTO volumes (id, series_id, title, filename, format) VALUES
      (1, 1, 'broken', 'broken.cbz', 'cbz'),
      (2, 1, 'good', 'read.cbz', 'cbz');
    INSERT INTO panel_data (volume_id, page_number, panels_json, page_type) VALUES
      (1, 1, '[]', 'blank'), (2, 1, '[]', 'blank'), (2, 2, '[]', 'blank'), (2, 3, '[]', 'blank');
  `);
});

afterEach(() => {
  db.close();
  fs.rmSync(state.dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe('backfillPageAspects', () => {
  it('measures each page and skips files and pages it cannot read', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await backfillPageAspects()).toBe(2);
    expect(
      db
        .prepare('SELECT page_aspect FROM panel_data ORDER BY volume_id, page_number')
        .pluck()
        .all(),
    ).toEqual([null, 20 / 30, 1.5, null]);
  });
});
