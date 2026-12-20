import type { ImageLayer, ParticipantRecord, QrLayer, TextLayer } from '../types/certificate';

export type TextWidthMeasurer = (text: string, fontSize: number) => number;

export interface AutoShrinkResult {
  fontSize: number;
  measuredWidth: number;
  wasShrunk: boolean;
}

export interface ComputedBox {
  x: number;
  y: number;
  size: number;
}

export interface ComputedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ComputedPoint {
  x: number;
  y: number;
}

export function clampNormalized(value: number, min = 0, max = 1): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Resolves the display text for a given TextLayer and ParticipantRecord,
 * applying uppercase transformation when configured.
 */
export function resolveLayerText(
  layer: TextLayer,
  participant: ParticipantRecord
): string {
  const raw =
    participant.fields[layer.columnKey] ??
    (layer.columnKey === 'certId' ? participant.certId : '');
  const trimmed = raw.trim();
  return layer.uppercase ? trimmed.toUpperCase() : trimmed;
}

/**
 * Deterministic auto-shrink sizing shared by Live Preview, Canvas export, and PDF export.
 * Starts at baseFontSize, scales proportionally if textWidth > maxWidth, then steps down
 * by 0.5 units until text fits within maxWidth or hits minFontSize.
 */
export function computeAutoShrinkFontSize(params: {
  text: string;
  baseFontSize: number;
  minFontSize: number;
  maxWidth: number;
  measureWidth: TextWidthMeasurer;
}): AutoShrinkResult {
  const { text, baseFontSize, minFontSize, maxWidth, measureWidth } = params;
  const safeMin = Math.max(1, minFontSize);
  const safeBase = Math.max(safeMin, baseFontSize);

  let currentSize = safeBase;
  let currentWidth = measureWidth(text, currentSize);

  if (!text || maxWidth <= 0 || currentWidth <= maxWidth || currentSize <= safeMin) {
    return {
      fontSize: currentSize,
      measuredWidth: currentWidth,
      wasShrunk: false,
    };
  }

  // Proportional first jump followed by 0.5-unit refinement steps
  currentSize = Math.max(safeMin, currentSize * (maxWidth / currentWidth));
  currentWidth = measureWidth(text, currentSize);

  let guard = 0;
  while (currentWidth > maxWidth && currentSize > safeMin && guard < 1000) {
    currentSize = Math.max(safeMin, currentSize - 0.5);
    currentWidth = measureWidth(text, currentSize);
    guard += 1;
  }

  return {
    fontSize: currentSize,
    measuredWidth: currentWidth,
    wasShrunk: currentSize < safeBase,
  };
}

/**
 * Computes horizontal draw X given normalized anchor X, alignment, and measured text width.
 */
export function computeAlignedX(
  anchorRatioX: number,
  naturalWidth: number,
  align: TextLayer['align'],
  textWidth: number
): number {
  const anchorX = anchorRatioX * naturalWidth;
  if (align === 'center') {
    return anchorX - textWidth / 2;
  }
  if (align === 'right') {
    return anchorX - textWidth;
  }
  return anchorX;
}

/**
 * Computes Canvas top-left text draw coordinates (`ctx.textBaseline = 'top'`).
 */
export function computeCanvasTextPosition(params: {
  layer: TextLayer;
  naturalWidth: number;
  naturalHeight: number;
  textWidth: number;
}): ComputedPoint {
  const { layer, naturalWidth, naturalHeight, textWidth } = params;
  return {
    x: computeAlignedX(layer.x, naturalWidth, layer.align, textWidth),
    y: layer.y * naturalHeight,
  };
}

/**
 * Computes pdf-lib bottom-left baseline text draw coordinates using font ascent height.
 * Formula: y_pdf = H - (y * H) - font.heightAtSize(F, { descender: false })
 */
export function computePdfTextPosition(params: {
  layer: TextLayer;
  naturalWidth: number;
  naturalHeight: number;
  textWidth: number;
  ascentHeight: number;
}): ComputedPoint {
  const { layer, naturalWidth, naturalHeight, textWidth, ascentHeight } = params;
  return {
    x: computeAlignedX(layer.x, naturalWidth, layer.align, textWidth),
    y: naturalHeight - layer.y * naturalHeight - ascentHeight,
  };
}

/**
 * Computes QR bounding box in Canvas (top-left origin) coordinates.
 */
export function computeCanvasQrBox(
  layer: QrLayer,
  naturalWidth: number,
  naturalHeight: number
): ComputedBox {
  const size = layer.sizeRatio * naturalWidth;
  return {
    x: layer.x * naturalWidth,
    y: layer.y * naturalHeight,
    size,
  };
}

/**
 * Computes QR bounding box in pdf-lib (bottom-left origin) coordinates.
 * Formula: y_pdf = H - (y * H) - S
 */
export function computePdfQrBox(
  layer: QrLayer,
  naturalWidth: number,
  naturalHeight: number
): ComputedBox {
  const size = layer.sizeRatio * naturalWidth;
  return {
    x: layer.x * naturalWidth,
    y: naturalHeight - layer.y * naturalHeight - size,
    size,
  };
}

/**
 * Computes image/signature bounding box in Canvas (top-left origin) coordinates.
 */
export function computeCanvasImageRect(
  layer: ImageLayer,
  naturalWidth: number,
  naturalHeight: number
): ComputedRect {
  const width = layer.widthRatio * naturalWidth;
  const height = width * layer.aspectRatio;
  return {
    x: layer.x * naturalWidth,
    y: layer.y * naturalHeight,
    width,
    height,
  };
}

/**
 * Computes image/signature bounding box in pdf-lib (bottom-left origin) coordinates.
 * Formula: y_pdf = H - (y * H) - height
 */
export function computePdfImageRect(
  layer: ImageLayer,
  naturalWidth: number,
  naturalHeight: number
): ComputedRect {
  const width = layer.widthRatio * naturalWidth;
  const height = width * layer.aspectRatio;
  return {
    x: layer.x * naturalWidth,
    y: naturalHeight - layer.y * naturalHeight - height,
    width,
    height,
  };
}

/**
 * Computes full active text metrics (font size in native units, auto-shrink status)
 * for a layer and participant using a provided text width measurer.
 */
export function resolveLayerTypography(params: {
  layer: TextLayer;
  text: string;
  naturalWidth: number;
  naturalHeight: number;
  measureWidth: TextWidthMeasurer;
}): AutoShrinkResult & { baseFontSize: number; minFontSize: number; maxWidthPx: number } {
  const { layer, text, naturalWidth, naturalHeight, measureWidth } = params;
  const baseFontSize = layer.fontSizeRatio * naturalHeight;
  const minFontSize = layer.minFontSizeRatio * naturalHeight;
  const maxWidthPx = layer.maxWidth * naturalWidth;

  const shrunk = computeAutoShrinkFontSize({
    text,
    baseFontSize,
    minFontSize,
    maxWidth: maxWidthPx,
    measureWidth,
  });

  return {
    ...shrunk,
    baseFontSize,
    minFontSize,
    maxWidthPx,
  };
}
