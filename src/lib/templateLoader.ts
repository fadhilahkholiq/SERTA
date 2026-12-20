import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  ImageTemplateAsset,
  PdfTemplateAsset,
  TemplateAsset,
} from '../types/certificate';

let workerConfigured = false;

export function ensurePdfJsWorkerConfigured(): void {
  if (!workerConfigured && typeof window !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    workerConfigured = true;
  }
}

export interface LoadedTemplateResult {
  asset: TemplateAsset;
  warning?: string;
}

const IMAGE_MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};

function detectTemplateType(file: File): { kind: 'pdf' | 'image'; mimeType: string } {
  const lowerName = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  if (mime === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return { kind: 'pdf', mimeType: 'application/pdf' };
  }

  if (mime === 'image/png' || lowerName.endsWith('.png')) {
    return { kind: 'image', mimeType: 'image/png' };
  }

  if (
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg')
  ) {
    return { kind: 'image', mimeType: 'image/jpeg' };
  }

  const ext = lowerName.split('.').pop() ?? '';
  const mapped = IMAGE_MIME_MAP[ext];
  if (mapped) {
    return { kind: 'image', mimeType: mapped };
  }

  throw new Error(
    'Format template tidak didukung. Unggah file PDF (.pdf), PNG (.png), atau JPG (.jpg/.jpeg).'
  );
}

async function readImageDimensions(
  blob: Blob
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(blob);
    try {
      return { width: bitmap.width, height: bitmap.height };
    } finally {
      bitmap.close();
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    return await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => {
        reject(new Error('Gagal membaca dimensi gambar template.'));
      };
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function loadImageTemplate(
  fileName: string,
  mimeType: string,
  bytes: ArrayBuffer
): Promise<LoadedTemplateResult> {
  const blob = new Blob([bytes], { type: mimeType });
  const previewUrl = URL.createObjectURL(blob);

  try {
    const { width, height } = await readImageDimensions(blob);
    if (width <= 0 || height <= 0) {
      throw new Error('Dimensi gambar template tidak valid.');
    }

    const asset: ImageTemplateAsset = {
      kind: 'image',
      fileName,
      mimeType,
      naturalWidth: width,
      naturalHeight: height,
      bytes,
      previewUrl,
      pageCount: 1,
    };

    return { asset };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Gagal memuat gambar template.');
  }
}

async function loadPdfTemplate(
  fileName: string,
  bytes: ArrayBuffer
): Promise<LoadedTemplateResult> {
  ensurePdfJsWorkerConfigured();

  // Clone before passing to pdfjs so worker transfer never detaches asset.bytes
  const clonedData = new Uint8Array(bytes.slice(0));
  const loadingTask = pdfjsLib.getDocument({ data: clonedData });

  let pdfDoc: pdfjsLib.PDFDocumentProxy;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    const errName =
      typeof err === 'object' && err !== null && 'name' in err
        ? String((err as { name: unknown }).name)
        : '';
    if (errName === 'PasswordException') {
      throw new Error(
        'File PDF terenkripsi atau dilindungi kata sandi. Gunakan PDF tanpa proteksi kata sandi.'
      );
    }
    throw new Error(
      'File PDF tidak dapat dibaca atau rusak. Pastikan file PDF sertifikat valid.'
    );
  }

  try {
    const pageCount = pdfDoc.numPages;
    if (pageCount < 1) {
      throw new Error('File PDF tidak memiliki halaman.');
    }

    const page = await pdfDoc.getPage(1);
    try {
      const baseViewport = page.getViewport({ scale: 1 });
      const naturalWidth = baseViewport.width;
      const naturalHeight = baseViewport.height;

      if (naturalWidth <= 0 || naturalHeight <= 0) {
        throw new Error('Ukuran halaman PDF tidak valid.');
      }

      const previewScale = Math.min(2, 1600 / naturalWidth);
      const previewViewport = page.getViewport({ scale: previewScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(previewViewport.width));
      canvas.height = Math.max(1, Math.round(previewViewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser tidak mendukung konteks Canvas 2D untuk pratinjau PDF.');
      }

      await page.render({
        canvasContext: ctx,
        viewport: previewViewport,
      }).promise;

      const previewBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Gagal membuat gambar pratinjau PDF.'));
        }, 'image/png');
      });

      const previewUrl = URL.createObjectURL(previewBlob);

      const asset: PdfTemplateAsset = {
        kind: 'pdf',
        fileName,
        mimeType: 'application/pdf',
        naturalWidth,
        naturalHeight,
        bytes,
        previewUrl,
        pageCount,
      };

      const warning =
        pageCount > 1
          ? `Template PDF memiliki ${pageCount} halaman. SERTA hanya menggunakan Halaman 1 sebagai latar sertifikat.`
          : undefined;

      return {
        asset,
        ...(warning ? { warning } : {}),
      };
    } finally {
      page.cleanup();
    }
  } finally {
    await pdfDoc.destroy();
  }
}

/**
 * Loads a PDF or raster image (PNG/JPG) template file into a unified TemplateAsset.
 */
export async function loadTemplateFile(file: File): Promise<LoadedTemplateResult> {
  const { kind, mimeType } = detectTemplateType(file);
  const bytes = await file.arrayBuffer();

  if (kind === 'pdf') {
    return loadPdfTemplate(file.name, bytes);
  }
  return loadImageTemplate(file.name, mimeType, bytes);
}

/**
 * Loads a PDF or image template from pre-fetched raw bytes (used by /demo).
 */
export async function loadTemplateFromBytes(params: {
  fileName: string;
  mimeType: string;
  bytes: ArrayBuffer;
}): Promise<LoadedTemplateResult> {
  if (params.mimeType === 'application/pdf' || params.fileName.toLowerCase().endsWith('.pdf')) {
    return loadPdfTemplate(params.fileName, params.bytes);
  }
  return loadImageTemplate(params.fileName, params.mimeType, params.bytes);
}
