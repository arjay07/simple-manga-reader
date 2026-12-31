// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { SCHEMA_SQL } from '@/lib/db';

const state = vi.hoisted(() => ({ db: null as unknown, mangaDir: '' }));
const downloadModel = vi.hoisted(() => vi.fn<() => Promise<string>>());

vi.mock('@/lib/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/db')>()),
  getDb: () => state.db,
}));
vi.mock('@/lib/settings', () => ({ getMangaDir: () => state.mangaDir }));
vi.mock('@/lib/panel-detect/model-downloader', () => ({ downloadModel }));
vi.mock('@/lib/panel-detect/detector', () => ({
  getDetector: () => ({ detect: async () => [] }),
}));
vi.mock('@/lib/page-source', () => ({
  openPageSource: () => ({ extractPage: async () => Buffer.alloc(0), close: async () => {} }),
  imageAspect: async () => 0.7,
}));

import { jobManager } from '@/lib/panel-detect/job-manager';

let db: Database.Database;
const storedThresholds = () =>
  db.prepare('SELECT confidence_threshold AS c FROM panel_data').all() as { c: number }[];

beforeEach(() => {
  state.mangaDir = fs.mkdtempSync(path.join(os.tmpdir(), 'manga-job-'));
  fs.mkdirSync(path.join(state.mangaDir, 'S'));
  fs.writeFileSync(path.join(state.mangaDir, 'S', 'V1.cbz'), '');
  db = new Database(':memory:');
  state.db = db;
  db.exec(SCHEMA_SQL);
  db.exec(`
    INSERT INTO series (id, title, folder_name) VALUES (1, 'S', 'S');
    INSERT INTO volumes (id, series_id, title, filename, page_count, format) VALUES (1, 1, 'V1', 'V1.cbz', 1, 'cbz');
    INSERT INTO panel_data (volume_id, page_number, panels_json, page_type, confidence_threshold) VALUES (1, 1, '[]', 'blank', 0.25);
  `);
});

afterEach(() => {
  vi.restoreAllMocks();
  db.close();
  fs.rmSync(state.mangaDir, { recursive: true, force: true });
});

describe('a forced job', () => {
  it('keeps the old panels when the model cannot be downloaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    downloadModel.mockRejectedValue(new Error('offline'));

    await jobManager.start(1, 0.5, true);
    await vi.waitFor(() => expect(jobManager.isActive()).toBe(false));

    expect(jobManager.getState()).toMatchObject({ status: 'error', error: 'offline' });
    expect(storedThresholds()).toEqual([{ c: 0.25 }]);
  });

  it('replaces them once the model is ready', async () => {
    downloadModel.mockResolvedValue('model.onnx');

    await jobManager.start(1, 0.5, true);
    await vi.waitFor(() => expect(jobManager.isActive()).toBe(false));

    expect(storedThresholds()).toEqual([{ c: 0.5 }]);
  });
});
