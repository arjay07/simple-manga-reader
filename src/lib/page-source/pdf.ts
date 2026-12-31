import { execFile, execFileSync } from 'child_process';
import fs from 'fs';
import { promisify } from 'util';
import { isPdftoppmAvailable } from '../pdf-utils';
import type { PageSource } from './types';

const DEFAULT_DPI = 300;

export class PdfPageSource implements PageSource {
  readonly format = 'pdf' as const;
  private cachedPageCount: number | null = null;

  constructor(private readonly filePath: string) {}

  async countPages(): Promise<number> {
    if (this.cachedPageCount !== null) return this.cachedPageCount;
    const mupdf = await import('mupdf');
    const fileData = fs.readFileSync(this.filePath);
    const doc = mupdf.Document.openDocument(fileData, 'application/pdf');
    const count = doc.countPages();
    this.cachedPageCount = count;
    return count;
  }

  async pageAspects(): Promise<(number | null)[]> {
    // pdfinfo ships with pdftoppm. It reads page sizes without loading the
    // whole file, which matters for volumes of several hundred megabytes.
    if (isPdftoppmAvailable()) {
      const { stdout } = await promisify(execFile)(
        'pdfinfo',
        ['-f', '1', '-l', '1000000', this.filePath],
        { maxBuffer: 50 * 1024 * 1024 },
      );
      return parsePdfinfoAspects(stdout);
    }

    const mupdf = await import('mupdf');
    const doc = mupdf.Document.openDocument(fs.readFileSync(this.filePath), 'application/pdf');
    const aspects: (number | null)[] = [];
    try {
      for (let i = 0; i < doc.countPages(); i++) {
        const page = doc.loadPage(i);
        const [x0, y0, x1, y1] = page.getBounds();
        page.destroy();
        aspects.push(y1 > y0 ? (x1 - x0) / (y1 - y0) : null);
      }
    } finally {
      doc.destroy();
    }
    return aspects;
  }

  async extractPage(pageNumber: number, opts?: { dpi?: number }): Promise<Buffer> {
    const dpi = opts?.dpi ?? DEFAULT_DPI;

    if (isPdftoppmAvailable()) {
      const result = execFileSync(
        'pdftoppm',
        [
          '-png',
          '-f',
          String(pageNumber),
          '-l',
          String(pageNumber),
          '-r',
          String(dpi),
          '-singlefile',
          this.filePath,
        ],
        { maxBuffer: 50 * 1024 * 1024 },
      );
      return Buffer.from(result);
    }

    return extractWithMupdf(this.filePath, pageNumber, dpi);
  }

  close(): void {
    // pdftoppm/mupdf paths are stateless; nothing to release.
  }
}

/** Page shapes from `pdfinfo -f -l` output, which lists size before rotation. */
export function parsePdfinfoAspects(output: string): (number | null)[] {
  const aspects: (number | null)[] = [];
  for (const line of output.split('\n')) {
    const size = /^Page\s+(\d+) size:\s+([\d.]+) x ([\d.]+)/.exec(line);
    if (size) {
      const [page, width, height] = size.slice(1).map(Number);
      aspects[page - 1] = width > 0 && height > 0 ? width / height : null;
      continue;
    }
    const rotation = /^Page\s+(\d+) rot:\s+(\d+)/.exec(line);
    if (rotation && Number(rotation[2]) % 180 === 90) {
      const aspect = aspects[Number(rotation[1]) - 1];
      if (aspect) aspects[Number(rotation[1]) - 1] = 1 / aspect;
    }
  }
  return Array.from(aspects, (aspect) => aspect ?? null);
}

async function extractWithMupdf(pdfPath: string, pageNumber: number, dpi: number): Promise<Buffer> {
  const mupdf = await import('mupdf');
  const fileData = fs.readFileSync(pdfPath);
  const doc = mupdf.Document.openDocument(fileData, 'application/pdf');
  const page = doc.loadPage(pageNumber - 1);

  const scale = dpi / 72;
  const matrix = mupdf.Matrix.scale(scale, scale);

  const pixmap = page.toPixmap(matrix, mupdf.ColorSpace.DeviceRGB, false, true);
  const pngBuffer = pixmap.asPNG();

  return Buffer.from(pngBuffer);
}
