import { strToU8, Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { createCanvasRenderSession, renderSinglePng, supportsOffscreenCanvas } from './canvasEngine';
import { buildVerificationUrl, computeCertificateHash } from './crypto';
import { buildSingleFilename, buildUniqueParticipantFilenames, sanitizeFilename } from './filename';
import { createManifest, mergeAndRevokeManifest, serializeManifestJson } from './manifestManager';
import { renderMergedPdf, renderSinglePdf } from './pdfEngine';
import type { ParticipantRecord, ProjectConfig } from '../types/certificate';
import type { VerificationManifest } from '../types/manifest';
import type { CompletePayload, ProgressPayload, StartJobPayload } from '../types/worker';

const CHUNK_SIZE = 12;

export interface ExportJobCallbacks {
  shouldCancel: () => boolean;
  onProgress: (progress: ProgressPayload) => void;
  yieldMode?: 'worker' | 'raf';
}

function yieldBetweenChunks(mode: 'worker' | 'raf'): Promise<void> {
  if (mode === 'raf' && typeof requestAnimationFrame === 'function') {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function toTightArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function concatUint8Chunks(chunks: Uint8Array[], totalBytes: number): ArrayBuffer {
  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out.buffer;
}

function getParticipantFields(
  participant: ParticipantRecord,
  config: ProjectConfig
): { name: string; role: string } {
  const name = (participant.fields[config.columnMapping.nameColumn] ?? '').trim() || participant.certId;
  const role = config.columnMapping.roleColumn
    ? (participant.fields[config.columnMapping.roleColumn] ?? '').trim()
    : '';
  return { name, role };
}

async function prepareParticipantPayloads(params: {
  participants: ParticipantRecord[];
  projectConfig: ProjectConfig;
  activeSalt: string;
}): Promise<Array<{ participant: ParticipantRecord; hash: string; qrUrl: string }>> {
  const { participants, projectConfig, activeSalt } = params;
  const prepared: Array<{ participant: ParticipantRecord; hash: string; qrUrl: string }> = [];

  for (const participant of participants) {
    const { name, role } = getParticipantFields(participant, projectConfig);
    const hash = await computeCertificateHash({
      certId: participant.certId,
      name,
      role,
      salt: activeSalt,
    });

    const qrUrl = projectConfig.qrLayer.enabled
      ? buildVerificationUrl({
          baseUrl: projectConfig.verificationBaseUrl,
          eventSlug: projectConfig.eventSlug,
          certId: participant.certId,
          name,
          role,
          hash,
          externalManifestUrl: projectConfig.externalManifestUrl,
        })
      : '';

    prepared.push({ participant, hash, qrUrl });
  }

  return prepared;
}

function buildFinalManifest(params: {
  projectConfig: ProjectConfig;
  activeSalt: string;
  generatedHashes: string[];
  existingManifest?: VerificationManifest;
  revokedHashes?: string[];
}): VerificationManifest {
  const { projectConfig, activeSalt, generatedHashes, existingManifest, revokedHashes } = params;
  if (existingManifest) {
    return mergeAndRevokeManifest({
      existing: existingManifest,
      addedHashes: generatedHashes,
      revokedHashes,
    }).manifest;
  }
  return createManifest({
    eventSlug: projectConfig.eventSlug,
    eventName: projectConfig.eventName,
    organizer: projectConfig.organizer,
    issuedAt: projectConfig.issuedAt,
    salt: activeSalt,
    hashes: generatedHashes,
  });
}

function computeItemsPerSec(completed: number, startTimeMs: number): number {
  const elapsedSec = (performance.now() - startTimeMs) / 1000;
  if (elapsedSec <= 0.001) return 0;
  return Number((completed / elapsedSec).toFixed(1));
}

export class JobCancelledError extends Error {
  constructor() {
    super('JOB_CANCELLED');
    this.name = 'JobCancelledError';
  }
}

export class RowRenderError extends Error {
  readonly rowIndex: number;
  constructor(message: string, rowIndex: number) {
    super(message);
    this.name = 'RowRenderError';
    this.rowIndex = rowIndex;
  }
}

/**
 * Executes a certificate rendering and packaging job (used inside render.worker.ts
 * or as a main-thread fallback when OffscreenCanvas is unavailable).
 */
export async function executeExportJob(
  payload: StartJobPayload,
  callbacks: ExportJobCallbacks
): Promise<CompletePayload> {
  const {
    jobId,
    mode,
    outputFormat,
    template,
    fontsMap,
    projectConfig,
    participants,
    existingManifest,
    revokedHashes,
  } = payload;

  const yieldMode = callbacks.yieldMode ?? 'worker';

  if (participants.length === 0) {
    throw new Error('Tidak ada peserta yang dipilih untuk diproses.');
  }

  if (outputFormat === 'png' && yieldMode === 'worker' && !supportsOffscreenCanvas()) {
    throw new Error('FALLBACK_MAIN_THREAD_CANVAS');
  }

  const startTimeMs = performance.now();
  const activeSalt = existingManifest ? existingManifest.salt : projectConfig.salt;
  const safeSlug = sanitizeFilename(projectConfig.eventSlug, 'sertifikat');
  const nameColumn = projectConfig.columnMapping.nameColumn;

  const prepared = await prepareParticipantPayloads({
    participants,
    projectConfig,
    activeSalt,
  });

  if (callbacks.shouldCancel()) {
    throw new JobCancelledError();
  }

  const generatedHashes = prepared.map((item) => item.hash);
  const manifest = buildFinalManifest({
    projectConfig,
    activeSalt,
    generatedHashes,
    existingManifest,
    revokedHashes,
  });

  // 1. Single-file direct export (no ZIP wrapper)
  if (mode === 'single') {
    const first = prepared[0];
    if (!first) {
      throw new Error('Peserta untuk unduhan tunggal tidak ditemukan.');
    }
    const participantName =
      first.participant.fields[nameColumn] ?? first.participant.certId;

    let renderedBytes: Uint8Array;
    try {
      if (outputFormat === 'pdf') {
        renderedBytes = await renderSinglePdf({
          template,
          fontsMap,
          projectConfig,
          item: { participant: first.participant, qrUrl: first.qrUrl },
        });
      } else {
        renderedBytes = await renderSinglePng({
          template,
          fontsMap,
          projectConfig,
          participant: first.participant,
          qrUrl: first.qrUrl,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal merender sertifikat.';
      throw new RowRenderError(msg, first.participant.rowIndex);
    }

    callbacks.onProgress({
      jobId,
      completed: 1,
      total: 1,
      currentName: participantName,
      itemsPerSec: computeItemsPerSec(1, startTimeMs),
    });

    const artifactBytes = toTightArrayBuffer(renderedBytes);
    const durationMs = Math.max(1, Math.round(performance.now() - startTimeMs));

    return {
      jobId,
      artifactBytes,
      artifactMime: outputFormat === 'pdf' ? 'application/pdf' : 'image/png',
      artifactFileName: buildSingleFilename(first.participant, nameColumn, outputFormat),
      manifest,
      generatedHashes,
      durationMs,
    };
  }

  // 2. Merged multi-page PDF export (print-ready)
  if (mode === 'merged_pdf') {
    let pdfBytes: Uint8Array;
    try {
      pdfBytes = await renderMergedPdf({
        template,
        fontsMap,
        projectConfig,
        items: prepared.map((item) => ({
          participant: item.participant,
          qrUrl: item.qrUrl,
        })),
        chunkSize: CHUNK_SIZE,
        shouldCancel: callbacks.shouldCancel,
        onProgress: (completed, total, currentName) => {
          callbacks.onProgress({
            jobId,
            completed,
            total,
            currentName,
            itemsPerSec: computeItemsPerSec(completed, startTimeMs),
          });
        },
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'JOB_CANCELLED') {
        throw new JobCancelledError();
      }
      throw err;
    }

    const artifactBytes = toTightArrayBuffer(pdfBytes);
    const durationMs = Math.max(1, Math.round(performance.now() - startTimeMs));

    return {
      jobId,
      artifactBytes,
      artifactMime: 'application/pdf',
      artifactFileName: `${safeSlug}-print.pdf`,
      manifest,
      generatedHashes,
      durationMs,
    };
  }

  // 3. Partial or Full Batch ZIP export via streaming fflate.Zip
  const fileNamesMap = buildUniqueParticipantFilenames(
    participants,
    nameColumn,
    outputFormat
  );

  const zipChunks: Uint8Array[] = [];
  let zipTotalBytes = 0;

  let resolveZip!: () => void;
  let rejectZip!: (reason?: unknown) => void;
  const zipDone = new Promise<void>((resolve, reject) => {
    resolveZip = resolve;
    rejectZip = reject;
  });

  const zipStream = new Zip((err, chunk, final) => {
    if (err) {
      rejectZip(err);
      return;
    }
    if (chunk) {
      zipChunks.push(chunk);
      zipTotalBytes += chunk.byteLength;
    }
    if (final) {
      resolveZip();
    }
  });

  const pngSession =
    outputFormat === 'png'
      ? await createCanvasRenderSession({ template, fontsMap, projectConfig })
      : null;

  const total = prepared.length;

  try {
    for (let i = 0; i < total; i++) {
      if (callbacks.shouldCancel()) {
        zipStream.terminate();
        throw new JobCancelledError();
      }

      const item = prepared[i];
      if (!item) continue;

      const entryFileName =
        fileNamesMap.get(item.participant.rowIndex) ??
        `sertifikat-${item.participant.rowIndex + 1}.${outputFormat}`;
      const participantName =
        item.participant.fields[nameColumn] ?? item.participant.certId;

      let certBytes: Uint8Array;
      try {
        if (outputFormat === 'pdf') {
          certBytes = await renderSinglePdf({
            template,
            fontsMap,
            projectConfig,
            item: { participant: item.participant, qrUrl: item.qrUrl },
          });
        } else {
          if (!pngSession) {
            throw new Error('Sesi render PNG tidak tersedia.');
          }
          certBytes = await pngSession.renderParticipantPng(
            item.participant,
            item.qrUrl
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal merender sertifikat.';
        zipStream.terminate();
        throw new RowRenderError(msg, item.participant.rowIndex);
      }

      const zipEntry =
        outputFormat === 'png'
          ? new ZipPassThrough(entryFileName)
          : new ZipDeflate(entryFileName, { level: 6 });

      zipStream.add(zipEntry);
      zipEntry.push(certBytes, true);

      const completed = i + 1;
      callbacks.onProgress({
        jobId,
        completed,
        total,
        currentName: participantName,
        itemsPerSec: computeItemsPerSec(completed, startTimeMs),
      });

      if (completed % CHUNK_SIZE === 0 && completed < total) {
        await yieldBetweenChunks(yieldMode);
      }
    }

    if (callbacks.shouldCancel()) {
      zipStream.terminate();
      throw new JobCancelledError();
    }

    // Append Zero-PII manifest.json at ZIP root
    const manifestBytes = strToU8(serializeManifestJson(manifest));
    const manifestEntry = new ZipDeflate('manifest.json', { level: 6 });
    zipStream.add(manifestEntry);
    manifestEntry.push(manifestBytes, true);

    zipStream.end();
    await zipDone;
  } finally {
    pngSession?.dispose();
  }

  const artifactBytes = concatUint8Chunks(zipChunks, zipTotalBytes);
  const durationMs = Math.max(1, Math.round(performance.now() - startTimeMs));
  const zipFileName =
    mode === 'partial_zip'
      ? `${safeSlug}-selected.zip`
      : `${safeSlug}-certificates.zip`;

  return {
    jobId,
    artifactBytes,
    artifactMime: 'application/zip',
    artifactFileName: zipFileName,
    manifest,
    generatedHashes,
    durationMs,
  };
}
