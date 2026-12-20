import QRCode from 'qrcode';
import { getFontDescriptor } from './fontRegistry';
import { dataUrlToUint8Array } from './imageLayerLoader';
import {
  computeCanvasImageRect,
  computeCanvasQrBox,
  computeCanvasTextPosition,
  resolveLayerText,
  resolveLayerTypography,
} from './layoutMath';
import type {
  ParticipantRecord,
  ProjectConfig,
  QrLayer,
  TextLayer,
} from '../types/certificate';
import type { WorkerTemplateInput } from '../types/worker';

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type Any2DContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

export function supportsOffscreenCanvas(): boolean {
  return (
    typeof OffscreenCanvas !== 'undefined' &&
    typeof OffscreenCanvas.prototype.convertToBlob === 'function'
  );
}

function createSurface(width: number, height: number): {
  canvas: AnyCanvas;
  ctx: Any2DContext;
} {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));

  if (supportsOffscreenCanvas()) {
    const canvas = new OffscreenCanvas(safeW, safeH);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Gagal membuat konteks OffscreenCanvas 2D.');
    }
    return { canvas, ctx };
  }

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = safeW;
    canvas.height = safeH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Gagal membuat konteks Canvas 2D pada browser.');
    }
    return { canvas, ctx };
  }

  throw new Error('Lingkungan tidak mendukung OffscreenCanvas maupun DOM Canvas.');
}

async function canvasToPngBytes(canvas: AnyCanvas): Promise<Uint8Array> {
  if (typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas) {
    const blob = await canvas.convertToBlob({ type: 'image/png' });
    return new Uint8Array(await blob.arrayBuffer());
  }

  const htmlCanvas = canvas as HTMLCanvasElement;
  const blob = await new Promise<Blob>((resolve, reject) => {
    htmlCanvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Gagal mengekspor gambar PNG dari kanvas.'));
    }, 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

async function registerCanvasFonts(
  fontsMap: Record<string, ArrayBuffer>
): Promise<Map<string, string>> {
  const familyMap = new Map<string, string>();

  const fontSet =
    typeof globalThis !== 'undefined' && 'fonts' in globalThis
      ? (globalThis as unknown as { fonts?: FontFaceSet }).fonts
      : typeof document !== 'undefined'
        ? document.fonts
        : undefined;

  for (const [fontId, bytes] of Object.entries(fontsMap)) {
    const descriptor = getFontDescriptor(fontId);
    const family =
      descriptor?.family ?? `SertaWorkerFont_${fontId.replace(/[^a-zA-Z0-9_]/g, '_')}`;
    familyMap.set(fontId, family);

    if (fontSet && typeof FontFace !== 'undefined') {
      try {
        const face = new FontFace(family, bytes.slice(0));
        const loaded = await face.load();
        fontSet.add(loaded);
      } catch {
        // Fallback cleanly if FontFace fails inside headless context
      }
    }
  }

  return familyMap;
}

async function drawTemplateBlobToSurface(
  ctx: Any2DContext,
  blob: Blob,
  dx: number,
  dy: number,
  targetWidth: number,
  targetHeight: number
): Promise<void> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(blob);
    try {
      ctx.drawImage(bitmap, dx, dy, targetWidth, targetHeight);
    } finally {
      bitmap.close();
    }
    return;
  }

  if (typeof document !== 'undefined') {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Gagal memuat gambar latar template.'));
        el.src = url;
      });
      ctx.drawImage(img, dx, dy, targetWidth, targetHeight);
    } finally {
      URL.revokeObjectURL(url);
    }
    return;
  }

  throw new Error('Browser tidak mendukung createImageBitmap untuk merender gambar.');
}

function drawQrOnCanvas(
  ctx: Any2DContext,
  qrLayer: QrLayer,
  qrUrl: string,
  canvasWidth: number,
  canvasHeight: number
): void {
  const box = computeCanvasQrBox(qrLayer, canvasWidth, canvasHeight);
  ctx.fillStyle = qrLayer.backgroundColor;
  ctx.fillRect(box.x, box.y, box.size, box.size);

  const qr = QRCode.create(qrUrl, { errorCorrectionLevel: 'M' });
  const moduleCount = qr.modules.size;
  const quiet = Math.max(0, Math.round(qrLayer.quietZone));
  const totalModules = moduleCount + quiet * 2;
  const moduleSize = box.size / totalModules;

  ctx.fillStyle = qrLayer.foregroundColor;
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        const rectX = box.x + (col + quiet) * moduleSize;
        const rectY = box.y + (row + quiet) * moduleSize;
        ctx.fillRect(rectX, rectY, Math.ceil(moduleSize), Math.ceil(moduleSize));
      }
    }
  }
}

function drawTextLayersOnCanvas(params: {
  ctx: Any2DContext;
  participant: ParticipantRecord;
  textLayers: TextLayer[];
  fontFamilyMap: Map<string, string>;
  canvasWidth: number;
  canvasHeight: number;
}): void {
  const { ctx, participant, textLayers, fontFamilyMap, canvasWidth, canvasHeight } = params;

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  for (const layer of textLayers) {
    if (!layer.visible) continue;
    const text = resolveLayerText(layer, participant);
    if (!text) continue;

    const family = fontFamilyMap.get(layer.fontId) ?? 'Inter, sans-serif';
    const typography = resolveLayerTypography({
      layer,
      text,
      naturalWidth: canvasWidth,
      naturalHeight: canvasHeight,
      measureWidth: (candidate, size) => {
        ctx.font = `${size}px "${family}", sans-serif`;
        return ctx.measureText(candidate).width;
      },
    });

    const pos = computeCanvasTextPosition({
      layer,
      naturalWidth: canvasWidth,
      naturalHeight: canvasHeight,
      textWidth: typography.measuredWidth,
    });

    ctx.font = `${typography.fontSize}px "${family}", sans-serif`;
    ctx.fillStyle = layer.color;
    ctx.fillText(text, pos.x, pos.y);
  }
}

export interface CanvasRenderSession {
  renderParticipantPng(participant: ParticipantRecord, qrUrl: string): Promise<Uint8Array>;
  dispose(): void;
}

/**
 * Prepares a reusable raster template session (decoding template bitmap once and
 * immediately closing the ImageBitmap) for fast batch PNG exports.
 */
export async function createCanvasRenderSession(params: {
  template: WorkerTemplateInput;
  fontsMap: Record<string, ArrayBuffer>;
  projectConfig: ProjectConfig;
}): Promise<CanvasRenderSession> {
  const { template, fontsMap, projectConfig } = params;

  let canvasWidth = Math.max(1, Math.round(template.naturalWidth));
  let canvasHeight = Math.max(1, Math.round(template.naturalHeight));
  let backgroundBlob: Blob;

  if (template.kind === 'image') {
    backgroundBlob = new Blob([template.bytes], { type: template.mimeType });
  } else {
    if (!template.rasterizedPngBytes) {
      throw new Error(
        'Ekspor PNG dari template PDF memerlukan gambar latar ter-rasterisasi.'
      );
    }
    const scale = Math.min(3, Math.max(2, 2400 / template.naturalWidth));
    canvasWidth = Math.max(1, Math.round(template.naturalWidth * scale));
    canvasHeight = Math.max(1, Math.round(template.naturalHeight * scale));
    backgroundBlob = new Blob([template.rasterizedPngBytes], { type: 'image/png' });
  }

  const fontFamilyMap = await registerCanvasFonts(fontsMap);

  const bgSurface = createSurface(canvasWidth, canvasHeight);
  await drawTemplateBlobToSurface(
    bgSurface.ctx,
    backgroundBlob,
    0,
    0,
    canvasWidth,
    canvasHeight
  );

  // Composite visible signature/image layers once onto the reusable background surface
  for (const imgLayer of projectConfig.imageLayers ?? []) {
    if (!imgLayer.visible) continue;
    const rawBytes = dataUrlToUint8Array(imgLayer.dataUrl);
    const imgBlob = new Blob([new Uint8Array(rawBytes)], { type: imgLayer.mimeType });
    const rect = computeCanvasImageRect(imgLayer, canvasWidth, canvasHeight);
    await drawTemplateBlobToSurface(
      bgSurface.ctx,
      imgBlob,
      rect.x,
      rect.y,
      rect.width,
      rect.height
    );
  }

  const drawSurface = createSurface(canvasWidth, canvasHeight);

  return {
    async renderParticipantPng(
      participant: ParticipantRecord,
      qrUrl: string
    ): Promise<Uint8Array> {
      drawSurface.ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      drawSurface.ctx.drawImage(bgSurface.canvas, 0, 0, canvasWidth, canvasHeight);

      drawTextLayersOnCanvas({
        ctx: drawSurface.ctx,
        participant,
        textLayers: projectConfig.textLayers,
        fontFamilyMap,
        canvasWidth,
        canvasHeight,
      });

      if (projectConfig.qrLayer.enabled && qrUrl) {
        drawQrOnCanvas(
          drawSurface.ctx,
          projectConfig.qrLayer,
          qrUrl,
          canvasWidth,
          canvasHeight
        );
      }

      return canvasToPngBytes(drawSurface.canvas);
    },
    dispose() {
      bgSurface.canvas.width = 0;
      bgSurface.canvas.height = 0;
      drawSurface.canvas.width = 0;
      drawSurface.canvas.height = 0;
    },
  };
}

/**
 * Renders a single certificate to PNG bytes.
 */
export async function renderSinglePng(params: {
  template: WorkerTemplateInput;
  fontsMap: Record<string, ArrayBuffer>;
  projectConfig: ProjectConfig;
  participant: ParticipantRecord;
  qrUrl: string;
}): Promise<Uint8Array> {
  const session = await createCanvasRenderSession({
    template: params.template,
    fontsMap: params.fontsMap,
    projectConfig: params.projectConfig,
  });
  try {
    return await session.renderParticipantPng(params.participant, params.qrUrl);
  } finally {
    session.dispose();
  }
}
