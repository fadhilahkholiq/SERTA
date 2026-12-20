import fs from 'node:fs';
import path from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { executeExportJob, JobCancelledError } from '../exportJobEngine';
import { createManifest, parseManifestJson } from '../manifestManager';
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
  doc.addPage([842, 595]);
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

function makeParticipants(): ParticipantRecord[] {
  return [
    {
      rowIndex: 0,
      certId: 'CERT-001',
      fields: { nama: 'Rina Kusuma', peran: 'Peserta' },
      selected: true,
    },
    {
      rowIndex: 1,
      certId: 'CERT-002',
      fields: { nama: 'Rina Kusuma', peran: 'Panitia' },
      selected: true,
    },
    {
      rowIndex: 2,
      certId: 'CERT-003',
      fields: { nama: 'Budi Santoso', peran: 'Narasumber' },
      selected: true,
    },
  ];
}

describe('exportJobEngine', () => {
  it('exports single PDF directly without ZIP wrapper', async () => {
    const template = await createVectorTemplate();
    const fontsMap = {
      'playfair-bold': loadFontArrayBuffer('PlayfairDisplay-Bold.ttf'),
      'inter-semibold': loadFontArrayBuffer('Inter-SemiBold.ttf'),
    };
    const projectConfig = createDefaultProjectConfig({ eventSlug: 'workshop-id' });
    const participants = makeParticipants().slice(0, 1);

    const result = await executeExportJob(
      {
        jobId: 'job-single',
        mode: 'single',
        outputFormat: 'pdf',
        template,
        fontsMap,
        projectConfig,
        participants,
      },
      {
        shouldCancel: () => false,
        onProgress: () => {},
      }
    );

    expect(result.artifactMime).toBe('application/pdf');
    expect(result.artifactFileName).toBe('Rina-Kusuma-CERT-001.pdf');
    expect(result.generatedHashes).toHaveLength(1);
    expect(result.manifest.hashes).toEqual(result.generatedHashes);
  });

  it('exports partial_zip with deduplicated filenames and locked-salt merged manifest', async () => {
    const template = await createVectorTemplate();
    const fontsMap = {
      'playfair-bold': loadFontArrayBuffer('PlayfairDisplay-Bold.ttf'),
      'inter-semibold': loadFontArrayBuffer('Inter-SemiBold.ttf'),
    };
    const lockedSalt = '0123456789abcdef0123456789abcdef';
    const existingManifest = createManifest({
      eventSlug: 'workshop-id',
      eventName: 'Workshop ID',
      organizer: 'SERTA',
      issuedAt: '2026-12-20',
      salt: lockedSalt,
      hashes: ['f'.repeat(64)],
    });
    const projectConfig = createDefaultProjectConfig({
      eventSlug: 'workshop-id',
      salt: '99999999999999999999999999999999',
    });

    const result = await executeExportJob(
      {
        jobId: 'job-zip',
        mode: 'partial_zip',
        outputFormat: 'pdf',
        template,
        fontsMap,
        projectConfig,
        participants: makeParticipants(),
        existingManifest,
      },
      {
        shouldCancel: () => false,
        onProgress: () => {},
      }
    );

    expect(result.artifactMime).toBe('application/zip');
    expect(result.artifactFileName).toBe('workshop-id-selected.zip');

    const entries = unzipSync(new Uint8Array(result.artifactBytes));
    const entryNames = Object.keys(entries).sort();
    expect(entryNames).toEqual([
      'Budi-Santoso.pdf',
      'Rina-Kusuma-CERT-001.pdf',
      'Rina-Kusuma-CERT-002.pdf',
      'manifest.json',
    ]);

    const manifestInsideZip = parseManifestJson(strFromU8(entries['manifest.json']!));
    expect(manifestInsideZip.salt).toBe(lockedSalt);
    expect(manifestInsideZip.hashes).toHaveLength(4);
    expect(manifestInsideZip.hashes).toContain('f'.repeat(64));
  });

  it('aborts cleanly when cancelled before completion', async () => {
    const template = await createVectorTemplate();
    const fontsMap = {
      'playfair-bold': loadFontArrayBuffer('PlayfairDisplay-Bold.ttf'),
      'inter-semibold': loadFontArrayBuffer('Inter-SemiBold.ttf'),
    };
    const projectConfig = createDefaultProjectConfig();

    await expect(
      executeExportJob(
        {
          jobId: 'job-cancel',
          mode: 'full_zip',
          outputFormat: 'pdf',
          template,
          fontsMap,
          projectConfig,
          participants: makeParticipants(),
        },
        {
          shouldCancel: () => true,
          onProgress: () => {},
        }
      )
    ).rejects.toBeInstanceOf(JobCancelledError);
  });
});
