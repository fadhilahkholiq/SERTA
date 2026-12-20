import type { ParticipantRecord, ProjectConfig, TemplateKind } from './certificate';
import type { VerificationManifest } from './manifest';

export type ExportMode = 'single' | 'partial_zip' | 'full_zip' | 'merged_pdf';

export type ExportOutputFormat = 'pdf' | 'png';

export interface WorkerTemplateInput {
  kind: TemplateKind;
  fileName: string;
  mimeType: string;
  naturalWidth: number;
  naturalHeight: number;
  bytes: ArrayBuffer;
  /** Optional pre-rasterized PNG bytes when exporting a PDF template as PNG */
  rasterizedPngBytes?: ArrayBuffer;
}

export interface StartJobPayload {
  jobId: string;
  mode: ExportMode;
  outputFormat: ExportOutputFormat;
  template: WorkerTemplateInput;
  fontsMap: Record<string, ArrayBuffer>;
  projectConfig: ProjectConfig;
  participants: ParticipantRecord[];
  existingManifest?: VerificationManifest;
  revokedHashes?: string[];
}

export type WorkerRequest =
  | {
      type: 'START_JOB';
      payload: StartJobPayload;
    }
  | {
      type: 'CANCEL_JOB';
      payload: {
        jobId: string;
      };
    };

export interface ProgressPayload {
  jobId: string;
  completed: number;
  total: number;
  currentName: string;
  itemsPerSec: number;
}

export interface CompletePayload {
  jobId: string;
  artifactBytes: ArrayBuffer;
  artifactMime: string;
  artifactFileName: string;
  manifest: VerificationManifest;
  generatedHashes: string[];
  durationMs: number;
}

export interface ErrorPayload {
  jobId: string;
  message: string;
  failedRowIndex?: number;
}

export type WorkerResponse =
  | {
      type: 'PROGRESS';
      payload: ProgressPayload;
    }
  | {
      type: 'COMPLETE';
      payload: CompletePayload;
    }
  | {
      type: 'ERROR';
      payload: ErrorPayload;
    };
