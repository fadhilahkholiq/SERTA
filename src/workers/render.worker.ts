import {
  executeExportJob,
  JobCancelledError,
  RowRenderError,
} from '../lib/exportJobEngine';
import type { WorkerRequest, WorkerResponse } from '../types/worker';

interface WorkerGlobalScopeLike {
  postMessage(message: WorkerResponse, transfer?: Transferable[]): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
}

const workerScope = self as unknown as WorkerGlobalScopeLike;
const cancelledJobs = new Set<string>();

function postWorkerMessage(
  response: WorkerResponse,
  transferables: Transferable[] = []
): void {
  if (transferables.length > 0) {
    workerScope.postMessage(response, transferables);
  } else {
    workerScope.postMessage(response);
  }
}

workerScope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;

  if (message.type === 'CANCEL_JOB') {
    cancelledJobs.add(message.payload.jobId);
    return;
  }

  if (message.type === 'START_JOB') {
    const { jobId } = message.payload;
    cancelledJobs.delete(jobId);

    try {
      const result = await executeExportJob(message.payload, {
        yieldMode: 'worker',
        shouldCancel: () => cancelledJobs.has(jobId),
        onProgress: (progress) => {
          postWorkerMessage({
            type: 'PROGRESS',
            payload: progress,
          });
        },
      });

      postWorkerMessage(
        {
          type: 'COMPLETE',
          payload: result,
        },
        [result.artifactBytes]
      );
    } catch (err) {
      if (err instanceof JobCancelledError) {
        postWorkerMessage({
          type: 'ERROR',
          payload: {
            jobId,
            message: 'Proses pembuatan sertifikat dibatalkan oleh pengguna.',
          },
        });
      } else if (err instanceof RowRenderError) {
        postWorkerMessage({
          type: 'ERROR',
          payload: {
            jobId,
            message: err.message,
            failedRowIndex: err.rowIndex,
          },
        });
      } else {
        postWorkerMessage({
          type: 'ERROR',
          payload: {
            jobId,
            message:
              err instanceof Error
                ? err.message
                : 'Terjadi kesalahan saat memproses sertifikat di worker.',
          },
        });
      }
    } finally {
      cancelledJobs.delete(jobId);
    }
  }
};
