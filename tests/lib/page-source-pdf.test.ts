// @vitest-environment node
import fs from 'fs';
import os from 'os';
import path from 'path';
import { expect, it } from 'vitest';
import { PdfPageSource } from '@/lib/page-source/pdf';

it('measures the shape of every PDF page', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-aspects-'));
  const file = path.join(dir, 'two-pages.pdf');
  fs.writeFileSync(
    file,
    `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 400]>>endobj
4 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 400]>>endobj
trailer<</Root 1 0 R>>
`,
  );
  try {
    expect(await new PdfPageSource(file).pageAspects()).toEqual([0.5, 1.5]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
