import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { renderMergedPdf, renderSinglePdf } from '../pdfEngine';
import { createDefaultProjectConfig } from '../projectSerializer';
import type { ParticipantRecord } from '../../types/certificate';
import type { WorkerTemplateInput } from '../../types/worker';

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function loadFontArrayBuffer(fileName: string): ArrayBuffer {
  const buf = fs.readFileSync(path.resolve(process.cwd(), 'public/fonts', fileName));
  return toArrayBuffer(buf);
}

async function createVectorTemplate(): Promise<WorkerTemplateInput> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([842, 595]);
  page.drawRectangle({ x: 20, y: 20, width: 802, height: 555 });
  const bytes = await doc.save();
  return {
    kind: 'pdf',
    fileName: 'template.pdf',
    mimeType: 'application/pdf',
    naturalWidth: 842,
    naturalHeight: 595,
    bytes: toArrayBuffer(bytes),
  };
}

describe('pdfEngine', () => {
  it('renders a single vector PDF with subsetted fonts and vector QR', async () => {
    const template = await createVectorTemplate();
    const fontsMap = {
      'playfair-bold': loadFontArrayBuffer('PlayfairDisplay-Bold.ttf'),
      'inter-semibold': loadFontArrayBuffer('Inter-SemiBold.ttf'),
    };
    const config = createDefaultProjectConfig({ eventSlug: 'uji-pdf-2026' });
    const participant: ParticipantRecord = {
      rowIndex: 0,
      certId: 'CERT-001',
      fields: {
        nama: 'Prof. Dr. Ir. Hendrawan Kusumawardhana, M.Sc., Ph.D.',
        peran: 'Pembicara',
      },
      selected: true,
    };

    const outBytes = await renderSinglePdf({
      template,
      fontsMap,
      projectConfig: config,
      item: {
        participant,
        qrUrl: 'https://serta.pages.dev/verify?v=1&e=uji-pdf-2026&d=eyJpIjoiQ0VSVC0wMDEiLCJuIjoiVGVzdCJ9&h=' + 'a'.repeat(64),
      },
    });

    expect(new TextDecoder().decode(outBytes.slice(0, 5))).toBe('%PDF-');
    // Subsetted fonts keep PDF compact even with 2 embedded TTFs
    expect(outBytes.byteLength).toBeLessThan(80_000);

    const loaded = await PDFDocument.load(outBytes);
    expect(loaded.getPageCount()).toBe(1);
    const size = loaded.getPage(0).getSize();
    expect(size.width).toBe(842);
    expect(size.height).toBe(595);
  });

  it('renders a merged multi-page PDF across chunk boundaries with progress', async () => {
    const template = await createVectorTemplate();
    const fontsMap = {
      'playfair-bold': loadFontArrayBuffer('PlayfairDisplay-Bold.ttf'),
      'inter-semibold': loadFontArrayBuffer('Inter-SemiBold.ttf'),
    };
    const config = createDefaultProjectConfig();
    const items = Array.from({ length: 15 }, (_, idx) => ({
      participant: {
        rowIndex: idx,
        certId: `CERT-${String(idx + 1).padStart(3, '0')}`,
        fields: { nama: `Peserta ${idx + 1}`, peran: 'Peserta' },
        selected: true,
      },
      qrUrl: `https://serta.pages.dev/verify?v=1&e=test&d=abc&h=${'b'.repeat(64)}`,
    }));

    const progressMarks: number[] = [];
    const mergedBytes = await renderMergedPdf({
      template,
      fontsMap,
      projectConfig: config,
      items,
      chunkSize: 12,
      onProgress: (completed) => progressMarks.push(completed),
    });

    expect(progressMarks).toHaveLength(15);
    expect(progressMarks[14]).toBe(15);

    const mergedDoc = await PDFDocument.load(mergedBytes);
    expect(mergedDoc.getPageCount()).toBe(15);
  });

  it('embeds visible PNG signature image layers onto exported PDF pages', async () => {
    const template = await createVectorTemplate();
    const fontsMap = {
      'playfair-bold': loadFontArrayBuffer('PlayfairDisplay-Bold.ttf'),
      'inter-semibold': loadFontArrayBuffer('Inter-SemiBold.ttf'),
    };
    const pngBase64 = fs
      .readFileSync(path.resolve(process.cwd(), 'public/samples/sample-template.png'))
      .toString('base64');

    const config = createDefaultProjectConfig({
      imageLayers: [
        {
          id: 'sig-test',
          label: 'TTD Ketua',
          visible: true,
          x: 0.08,
          y: 0.68,
          widthRatio: 0.18,
          aspectRatio: 0.4,
          mimeType: 'image/png',
          dataUrl: `data:image/png;base64,${pngBase64}`,
        },
      ],
    });

    const participant: ParticipantRecord = {
      rowIndex: 0,
      certId: 'CERT-SIG',
      fields: { nama: 'Rina Kusuma', peran: 'Peserta' },
      selected: true,
    };

    const outBytes = await renderSinglePdf({
      template,
      fontsMap,
      projectConfig: config,
      item: {
        participant,
        qrUrl: `https://serta.pages.dev/verify?v=1&e=test&d=abc&h=${'c'.repeat(64)}`,
      },
    });

    const loaded = await PDFDocument.load(outBytes);
    expect(loaded.getPageCount()).toBe(1);
    expect(outBytes.byteLength).toBeGreaterThan(15_000);
  });
});
