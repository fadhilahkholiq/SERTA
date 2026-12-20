import * as pdfjsLib from 'pdfjs-dist';
import { supportsOffscreenCanvas } from './canvasEngine';
import { executeExportJob, JobCancelledError, RowRenderError } from './exportJobEngine';
import { collectFontBytesMap } from './fontRegistry';
import { ensurePdfJsWorkerConfigured } from './templateLoader';
import type { ParticipantRecord, ProjectConfig, TemplateAsset } from '../types/certificate';
import type { VerificationManifest } from '../types/manifest';
import type {
  CompletePayload,
  ExportMode,
  ExportOutputFormat,
  ProgressPayload,
  StartJobPayload,
  WorkerResponse,
  WorkerTemplateInput,
} from '../types/worker';

export interface RunExportJobOptions {
  mode: ExportMode;
  outputFormat: ExportOutputFormat;
  template: TemplateAsset;
  projectConfig: ProjectConfig;
  participants: ParticipantRecord[];
  existingManifest?: VerificationManifest;
  revokedHashes?: string[];
  onProgress?: (progress: ProgressPayload) => void;
}

export interface ExportJobHandle {
  promise: Promise<CompletePayload>;
  cancel: () => void;
}

async function rasterizePdfPageToPngBytes(
  pdfBytes: ArrayBuffer,
  naturalWidth: number
): Promise<ArrayBuffer> {
  ensurePdfJsWorkerConfigured();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(pdfBytes.slice(0)) });
  const pdfDoc = await loadingTask.promise;
  try {
    const page = await pdfDoc.getPage(1);
    try {
      const scale = Math.min(3, Math.max(2, 2400 / naturalWidth));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser tidak mendukung Canvas 2D untuk merasterisasi PDF.');
      }
      await page.render({ canvasContext: ctx, viewport }).promise;
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error('Gagal mengonversi template PDF ke PNG.'));
        }, 'image/png');
      });
      return await blob.arrayBuffer();
    } finally {
      page.cleanup();
    }
  } finally {
    await pdfDoc.destroy();
  }
}

function cloneFontsMap(fontsMap: Record<string, ArrayBuffer>): Record<string, ArrayBuffer> {
  const cloned: Record<string, ArrayBuffer> = {};
  for (const [key, buf] of Object.entries(fontsMap)) {
    cloned[key] = buf.slice(0);
  }
  return cloned;
}

/**
 * Starts an export job in the dedicated render.worker.ts Web Worker,
 * falling back cleanly to main-thread chunked execution when Worker or
 * OffscreenCanvas (for PNG export) is unavailable.
 */
export function startExportJob(options: RunExportJobOptions): ExportJobHandle {
  const jobId = `job-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  let cancelled = false;
  let activeWorker: Worker | null = null;

  const cancel = () => {
    cancelled = true;
    if (activeWorker) {
      activeWorker.postMessage({
        type: 'CANCEL_JOB',
        payload: { jobId },
      });
    }
  };

  const promise = (async (): Promise<CompletePayload> => {
    const activeFontIds = options.projectConfig.textLayers
      .filter((l) => l.visible)
      .map((l) => l.fontId);
    const fontsMap = await collectFontBytesMap(activeFontIds);

    let rasterizedPngBytes: ArrayBuffer | undefined;
    if (options.outputFormat === 'png' && options.template.kind === 'pdf') {
      rasterizedPngBytes = await rasterizePdfPageToPngBytes(
        options.template.bytes,
        options.template.naturalWidth
      );
    }

    const templateInput: WorkerTemplateInput = {
      kind: options.template.kind,
      fileName: options.template.fileName,
      mimeType: options.template.mimeType,
      naturalWidth: options.template.naturalWidth,
      naturalHeight: options.template.naturalHeight,
      bytes: options.template.bytes.slice(0),
      ...(rasterizedPngBytes ? { rasterizedPngBytes } : {}),
    };

    const startPayload: StartJobPayload = {
      jobId,
      mode: options.mode,
      outputFormat: options.outputFormat,
      template: templateInput,
      fontsMap: cloneFontsMap(fontsMap),
      projectConfig: options.projectConfig,
      participants: options.participants,
      ...(options.existingManifest ? { existingManifest: options.existingManifest } : {}),
      ...(options.revokedHashes && options.revokedHashes.length > 0
        ? { revokedHashes: options.revokedHashes }
        : {}),
    };

    const canUseWorker =
      typeof Worker !== 'undefined' &&
      (options.outputFormat === 'pdf' || supportsOffscreenCanvas());

    if (!canUseWorker) {
      return executeExportJob(startPayload, {
        yieldMode: 'raf',
        shouldCancel: () => cancelled,
        onProgress: (progress) => options.onProgress?.(progress),
      });
    }

    const worker = new Worker(
      new URL('../workers/render.worker.ts', import.meta.url),
      { type: 'module' }
    );
    activeWorker = worker;

    const runViaWorker = () =>
      new Promise<CompletePayload>((resolve, reject) => {
        worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
          const msg = event.data;
          if (msg.payload.jobId !== jobId) return;

          if (msg.type === 'PROGRESS') {
            options.onProgress?.(msg.payload);
          } else if (msg.type === 'COMPLETE') {
            worker.terminate();
            activeWorker = null;
            resolve(msg.payload);
          } else if (msg.type === 'ERROR') {
            worker.terminate();
            activeWorker = null;
            reject(new Error(msg.payload.message));
          }
        };

        worker.onerror = (err) => {
          worker.terminate();
          activeWorker = null;
          reject(new Error(err.message || 'Worker ekspor mengalami kegagalan tak terduga.'));
        };

        const transferList: Transferable[] = [startPayload.template.bytes];
        if (startPayload.template.rasterizedPngBytes) {
          transferList.push(startPayload.template.rasterizedPngBytes);
        }
        for (const buf of Object.values(startPayload.fontsMap)) {
          transferList.push(buf);
        }

        worker.postMessage(
          {
            type: 'START_JOB',
            payload: startPayload,
          },
          transferList
        );
      });

    try {
      return await runViaWorker();
    } catch (err) {
      if (
        err instanceof Error &&
        err.message === 'FALLBACK_MAIN_THREAD_CANVAS' &&
        !cancelled
      ) {
        // Re-clone fresh template/font buffers since previous transfer detached them
        const fallbackPayload: StartJobPayload = {
          ...startPayload,
          template: {
            ...templateInput,
            bytes: options.template.bytes.slice(0),
            ...(rasterizedPngBytes ? { rasterizedPngBytes: rasterizedPngBytes.slice(0) } : {}),
          },
          fontsMap: cloneFontsMap(fontsMap),
        };
        return executeExportJob(fallbackPayload, {
          yieldMode: 'raf',
          shouldCancel: () => cancelled,
          onProgress: (progress) => options.onProgress?.(progress),
        });
      }

      if (err instanceof JobCancelledError) {
        throw new Error('Proses pembuatan sertifikat dibatalkan oleh pengguna.');
      }
      if (err instanceof RowRenderError) {
        throw new Error(err.message);
      }
      throw err;
    }
  })();

  return { promise, cancel };
}
