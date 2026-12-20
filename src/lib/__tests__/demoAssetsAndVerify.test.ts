import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildVerificationUrl,
  computeCertificateHash,
  parseVerificationUrl,
} from '../crypto';
import { parseParticipantsCsv } from '../csvParser';
import { executeExportJob } from '../exportJobEngine';
import { parseManifestJson, verifyQrAgainstManifest } from '../manifestManager';
import { parseProjectConfig } from '../projectSerializer';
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

describe('demo assets and /verify end-to-end loop', () => {
  it('validates bundled demo sample assets and resolves generated QR on demo-2026 manifest', async () => {
    const pdfBuf = fs.readFileSync(path.resolve(process.cwd(), 'public/samples/sample-template.pdf'));
    const pngBuf = fs.readFileSync(path.resolve(process.cwd(), 'public/samples/sample-template.png'));
    const csvText = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/sample-participants.csv'),
      'utf8'
    );
    const projectText = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/sample-project.serta.json'),
      'utf8'
    );
    const manifestText = fs.readFileSync(
      path.resolve(process.cwd(), 'public/registry/demo-2026.json'),
      'utf8'
    );

    // Check PNG signature
    expect(Array.from(pngBuf.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);

    const csvParsed = parseParticipantsCsv(csvText);
    expect(csvParsed.participants).toHaveLength(20);

    const projectConfig = parseProjectConfig(projectText);
    const manifest = parseManifestJson(manifestText);
    expect(manifest.salt).toBe(projectConfig.salt);
    expect(manifest.hashes).toHaveLength(20);

    const templateInput: WorkerTemplateInput = {
      kind: 'pdf',
      fileName: 'sample-template.pdf',
      mimeType: 'application/pdf',
      naturalWidth: 842,
      naturalHeight: 595,
      bytes: toArrayBuffer(pdfBuf),
    };

    const fontsMap = {
      'playfair-bold': loadFontArrayBuffer('PlayfairDisplay-Bold.ttf'),
      'inter-semibold': loadFontArrayBuffer('Inter-SemiBold.ttf'),
      'jetbrains-mono': loadFontArrayBuffer('JetBrainsMono-Regular.ttf'),
    };

    // Export long titled participant (row 2: Prof. Dr. Ir. Hendrawan Kusumawardhana...)
    const longParticipant = csvParsed.participants[2]!;
    const exportRes = await executeExportJob(
      {
        jobId: 'demo-e2e',
        mode: 'single',
        outputFormat: 'pdf',
        template: templateInput,
        fontsMap,
        projectConfig,
        participants: [longParticipant],
        existingManifest: manifest,
      },
      {
        shouldCancel: () => false,
        onProgress: () => {},
      }
    );

    expect(exportRes.artifactMime).toBe('application/pdf');
    expect(exportRes.generatedHashes).toHaveLength(1);

    const hash = await computeCertificateHash({
      certId: longParticipant.certId,
      name: longParticipant.fields.nama!,
      role: longParticipant.fields.peran!,
      salt: manifest.salt,
    });

    const qrUrl = buildVerificationUrl({
      baseUrl: 'https://serta.pages.dev',
      eventSlug: manifest.eventSlug,
      certId: longParticipant.certId,
      name: longParticipant.fields.nama!,
      role: longParticipant.fields.peran!,
      hash,
    });

    const decoded = parseVerificationUrl(qrUrl)!;
    const validOutcome = await verifyQrAgainstManifest({
      decoded,
      manifest,
      manifestSource: 'registry',
    });
    expect(validOutcome.status).toBe('valid');

    // Alter 1 char in decoded name -> must fail as tampered
    const tamperedOutcome = await verifyQrAgainstManifest({
      decoded: {
        ...decoded,
        data: {
          ...decoded.data,
          n: decoded.data.n.slice(0, -1) + 'X',
        },
      },
      manifest,
      manifestSource: 'registry',
    });
    expect(tamperedOutcome.status).toBe('tampered');
  });
});
