// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EventEmitter } from 'events';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { Readable } from 'stream';

const httpsGet = vi.hoisted(() => vi.fn());
vi.mock('https', () => ({ default: { get: httpsGet } }));

const MODEL = 'manga109_yolo_medium.onnx';
const MODEL_BYTES = 80_317_266;
let dir: string;
let downloader: typeof import('@/lib/panel-detect/model-downloader');

const modelFile = (name = MODEL) => path.join(dir, 'models', name);
/** Creates a sparse file, so a full-size stand-in costs no disk space. */
function writeModel(name: string, bytes: number) {
  fs.mkdirSync(path.join(dir, 'models'), { recursive: true });
  fs.writeFileSync(modelFile(name), '');
  fs.truncateSync(modelFile(name), bytes);
}

beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-model-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  httpsGet.mockReset();
  httpsGet.mockImplementation((_url: string, onResponse: (res: unknown) => void) => {
    onResponse(Object.assign(Readable.from([Buffer.from('not the model')]), { statusCode: 200 }));
    return new EventEmitter();
  });
  // The model path is worked out when the module loads
  vi.resetModules();
  downloader = await import('@/lib/panel-detect/model-downloader');
});

afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('isModelDownloaded', () => {
  it('ignores the small model an older version left behind', () => {
    writeModel('manga109_yolo_small.onnx', 37_809_879);
    expect(downloader.isModelDownloaded()).toBe(false);
  });

  it('accepts the model only at its full size', () => {
    writeModel(MODEL, 1000);
    expect(downloader.isModelDownloaded()).toBe(false);
    writeModel(MODEL, MODEL_BYTES);
    expect(downloader.isModelDownloaded()).toBe(true);
  });
});

describe('downloadModel', () => {
  it('fetches nothing when the model is already there', async () => {
    writeModel(MODEL, MODEL_BYTES);
    expect(await downloader.downloadModel()).toBe(downloader.getModelPath());
    expect(httpsGet).not.toHaveBeenCalled();
  });

  it('requests a pinned commit and refuses a file with the wrong checksum', async () => {
    await expect(downloader.downloadModel()).rejects.toThrow(/SHA-256/);
    expect(httpsGet.mock.calls[0][0]).toMatch(/\/resolve\/[0-9a-f]{40}\//);
    expect(fs.readdirSync(path.join(dir, 'models'))).toEqual([]);
  });
});
