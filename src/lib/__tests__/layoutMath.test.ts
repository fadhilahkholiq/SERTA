import { describe, expect, it } from 'vitest';
import type { ImageLayer, ParticipantRecord, QrLayer, TextLayer } from '../../types/certificate';
import {
  computeAutoShrinkFontSize,
  computeCanvasImageRect,
  computeCanvasQrBox,
  computeCanvasTextPosition,
  computePdfImageRect,
  computePdfQrBox,
  computePdfTextPosition,
  resolveLayerText,
  resolveLayerTypography,
} from '../layoutMath';

// Monospaced deterministic mock measurer: width = chars * fontSize * 0.55
const mockMeasure = (text: string, fontSize: number): number => text.length * fontSize * 0.55;

const sampleTextLayer: TextLayer = {
  id: 'layer-name',
  columnKey: 'nama',
  label: 'Nama Peserta',
  visible: true,
  x: 0.5,
  y: 0.4,
  maxWidth: 0.7,
  align: 'center',
  fontId: 'playfair-bold',
  fontSizeRatio: 0.06,
  minFontSizeRatio: 0.025,
  color: '#080808',
};

const sampleQrLayer: QrLayer = {
  enabled: true,
  x: 0.8,
  y: 0.75,
  sizeRatio: 0.12,
  foregroundColor: '#080808',
  backgroundColor: '#ffffff',
  quietZone: 1,
};

describe('layoutMath engine', () => {
  it('inverts Y-axis accurately between Canvas and PDF for QR boxes', () => {
    const W = 842; // A4 landscape width in pt
    const H = 595; // A4 landscape height in pt

    const canvasBox = computeCanvasQrBox(sampleQrLayer, W, H);
    const pdfBox = computePdfQrBox(sampleQrLayer, W, H);

    expect(canvasBox.size).toBeCloseTo(0.12 * 842, 4);
    expect(canvasBox.x).toBeCloseTo(0.8 * 842, 4);
    expect(canvasBox.y).toBeCloseTo(0.75 * 595, 4);

    // pdf-lib origin is bottom-left: y_pdf = H - (y * H) - S
    expect(pdfBox.x).toBeCloseTo(canvasBox.x, 4);
    expect(pdfBox.size).toBeCloseTo(canvasBox.size, 4);
    expect(pdfBox.y).toBeCloseTo(H - canvasBox.y - canvasBox.size, 4);
  });

  it('computes alignment and PDF baseline Y-inversion accurately for text layers', () => {
    const W = 1000;
    const H = 700;
    const textWidth = 200;
    const ascentHeight = 32;

    const canvasCenter = computeCanvasTextPosition({
      layer: { ...sampleTextLayer, align: 'center' },
      naturalWidth: W,
      naturalHeight: H,
      textWidth,
    });
    expect(canvasCenter).toEqual({ x: 400, y: 280 });

    const pdfCenter = computePdfTextPosition({
      layer: { ...sampleTextLayer, align: 'center' },
      naturalWidth: W,
      naturalHeight: H,
      textWidth,
      ascentHeight,
    });
    expect(pdfCenter).toEqual({ x: 400, y: 700 - 280 - 32 });

    const left = computePdfTextPosition({
      layer: { ...sampleTextLayer, align: 'left' },
      naturalWidth: W,
      naturalHeight: H,
      textWidth,
      ascentHeight,
    });
    expect(left.x).toBe(500);

    const right = computePdfTextPosition({
      layer: { ...sampleTextLayer, align: 'right' },
      naturalWidth: W,
      naturalHeight: H,
      textWidth,
      ascentHeight,
    });
    expect(right.x).toBe(300);
  });

  it('keeps short names at base font size without shrinking', () => {
    const result = computeAutoShrinkFontSize({
      text: 'Rina Kusuma',
      baseFontSize: 40,
      minFontSize: 16,
      maxWidth: 600,
      measureWidth: mockMeasure,
    });

    expect(result.wasShrunk).toBe(false);
    expect(result.fontSize).toBe(40);
    expect(result.measuredWidth).toBeLessThanOrEqual(600);
  });

  it('deterministically auto-shrinks long titled names to fit maxWidth', () => {
    const longName = 'Prof. Dr. Ir. Hendrawan Kusumawardhana, M.Sc., Ph.D.';
    const result = resolveLayerTypography({
      layer: sampleTextLayer,
      text: longName,
      naturalWidth: 842,
      naturalHeight: 595,
      measureWidth: mockMeasure,
    });

    expect(result.wasShrunk).toBe(true);
    expect(result.fontSize).toBeLessThan(result.baseFontSize);
    expect(result.fontSize).toBeGreaterThanOrEqual(result.minFontSize);
    expect(result.measuredWidth).toBeLessThanOrEqual(result.maxWidthPx);
  });

  it('clamps auto-shrink at minFontSize floor for extreme strings', () => {
    const extremeName = 'A'.repeat(200);
    const result = computeAutoShrinkFontSize({
      text: extremeName,
      baseFontSize: 48,
      minFontSize: 18,
      maxWidth: 400,
      measureWidth: mockMeasure,
    });

    expect(result.wasShrunk).toBe(true);
    expect(result.fontSize).toBe(18);
  });

  it('resolves layer text with uppercase option', () => {
    const participant: ParticipantRecord = {
      rowIndex: 0,
      certId: 'CERT-001',
      fields: { nama: '  Budi Santoso  ', peran: 'Peserta Terbaik' },
      selected: true,
    };

    expect(resolveLayerText(sampleTextLayer, participant)).toBe('Budi Santoso');
    expect(
      resolveLayerText({ ...sampleTextLayer, columnKey: 'peran', uppercase: true }, participant)
    ).toBe('PESERTA TERBAIK');
  });

  it('computes Canvas and PDF Y-inverted rectangles accurately for signature ImageLayer', () => {
    const imgLayer: ImageLayer = {
      id: 'sig-1',
      label: 'Tanda Tangan',
      visible: true,
      x: 0.1,
      y: 0.7,
      widthRatio: 0.2,
      aspectRatio: 0.5,
      mimeType: 'image/png',
      dataUrl: 'data:image/png;base64,AA==',
    };
    const W = 842;
    const H = 595;

    const canvasRect = computeCanvasImageRect(imgLayer, W, H);
    const pdfRect = computePdfImageRect(imgLayer, W, H);

    expect(canvasRect.width).toBeCloseTo(0.2 * 842, 4);
    expect(canvasRect.height).toBeCloseTo(0.2 * 842 * 0.5, 4);
    expect(pdfRect.x).toBeCloseTo(canvasRect.x, 4);
    expect(pdfRect.y).toBeCloseTo(H - canvasRect.y - canvasRect.height, 4);
  });
});
