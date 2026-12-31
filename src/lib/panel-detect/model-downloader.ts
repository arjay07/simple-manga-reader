import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import https from 'https';

// The thresholds in `config.ts` are tuned for this exact file, so the URL is
// pinned to a commit. A different model needs a new file name here, so that a
// model already on disk is never run with another model's thresholds.
const MODEL_URL =
  'https://huggingface.co/deepghs/manga109_yolo/resolve/6b5730a9f1f34581b87468f2c609e3269a9faccf/v2023.12.07_m_yv11/model.onnx';
const MODEL_BYTES = 80_317_266;
const MODEL_SHA256 = '52e20f0be255d01fc0109d27f7f32e7c378a049f8268f43914c473181f9f5f1f';

const MODELS_DIR = path.resolve(process.cwd(), 'models');
const MODEL_PATH = path.join(MODELS_DIR, 'manga109_yolo_medium.onnx');

export function getModelPath(): string {
  return MODEL_PATH;
}

/** True when the model is on disk at its full size; a partial or wrong file counts as missing. */
export function isModelDownloaded(): boolean {
  return fs.statSync(MODEL_PATH, { throwIfNoEntry: false })?.size === MODEL_BYTES;
}

function followRedirects(url: string, dest: fs.WriteStream): Promise<void> {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          const location = res.headers.location;
          if (!location) return reject(new Error('Redirect with no location header'));
          res.resume();
          followRedirects(location, dest).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Download failed with status ${res.statusCode}`));
        }
        res.pipe(dest);
        dest.on('finish', () => {
          dest.close();
          resolve();
        });
        dest.on('error', reject);
        res.on('error', reject);
      })
      .on('error', reject);
  });
}

export async function downloadModel(): Promise<string> {
  if (isModelDownloaded()) return MODEL_PATH;

  fs.mkdirSync(MODELS_DIR, { recursive: true });

  const tmpPath = MODEL_PATH + '.tmp';
  const dest = fs.createWriteStream(tmpPath);

  try {
    await followRedirects(MODEL_URL, dest);
    const sha256 = crypto.createHash('sha256').update(fs.readFileSync(tmpPath)).digest('hex');
    if (sha256 !== MODEL_SHA256) {
      throw new Error(`Downloaded panel model failed its SHA-256 check (got ${sha256})`);
    }
    fs.renameSync(tmpPath, MODEL_PATH);
    return MODEL_PATH;
  } catch (err) {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      /* ignore */
    }
    throw err;
  }
}
