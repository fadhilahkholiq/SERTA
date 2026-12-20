import type { ImageLayer } from '../types/certificate';

/**
 * Decodes a base64 `data:image/...` URL into raw binary bytes cleanly in
 * browser, Web Worker, and Node environments.
 */
export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) {
    throw new Error('Format data URL gambar tanda tangan tidak valid.');
  }
  const base64 = dataUrl.slice(commaIdx + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToDataUrl(buffer: ArrayBuffer, mimeType: string): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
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

  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error('Gagal membaca dimensi gambar tanda tangan.'));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Loads an uploaded PNG/JPG signature or stamp image file into an ImageLayer
 * positioned by default near the bottom-left signatory area.
 */
export async function loadSignatureImageLayer(file: File): Promise<ImageLayer> {
  const lower = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  let mimeType: 'image/png' | 'image/jpeg';
  if (mime === 'image/png' || lower.endsWith('.png')) {
    mimeType = 'image/png';
  } else if (
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg')
  ) {
    mimeType = 'image/jpeg';
  } else {
    throw new Error('Format gambar tanda tangan harus PNG (.png) atau JPG (.jpg/.jpeg).');
  }

  const bytes = await file.arrayBuffer();
  const blob = new Blob([bytes], { type: mimeType });
  const { width, height } = await readImageDimensions(blob);
  if (width <= 0 || height <= 0) {
    throw new Error('Dimensi gambar tanda tangan tidak valid.');
  }

  const cleanLabel =
    file.name.replace(/\.(png|jpe?g)$/i, '').trim() || 'Tanda Tangan';

  return {
    id: `sig-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label: cleanLabel,
    visible: true,
    x: 0.08,
    y: 0.69,
    widthRatio: 0.18,
    aspectRatio: height / width,
    mimeType,
    dataUrl: arrayBufferToDataUrl(bytes, mimeType),
  };
}
