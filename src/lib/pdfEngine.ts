import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import QRCode from 'qrcode';
import { dataUrlToUint8Array } from './imageLayerLoader';
import {
  computePdfImageRect,
  computePdfQrBox,
  computePdfTextPosition,
  resolveLayerText,
  resolveLayerTypography,
} from './layoutMath';
import type {
  ImageLayer,
  ParticipantRecord,
  ProjectConfig,
  QrLayer,
  TextLayer,
} from '../types/certificate';
import type { WorkerTemplateInput } from '../types/worker';

export interface PdfRenderParticipantInput {
  participant: ParticipantRecord;
  qrUrl: string;
}

export function parseHexRgb(hex: string) {
  const cleaned = hex.trim().replace(/^#/, '');
  let normalized = cleaned;
  if (cleaned.length === 3) {
    normalized = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  if (!/^[a-f0-9]{6}$/i.test(normalized)) {
    return rgb(0.031, 0.031, 0.031);
  }
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

async function embedFontsSubsetted(
  pdfDoc: PDFDocument,
  fontsMap: Record<string, ArrayBuffer>
): Promise<Map<string, PDFFont>> {
  pdfDoc.registerFontkit(fontkit);
  const embedded = new Map<string, PDFFont>();
  for (const [fontId, fontBytes] of Object.entries(fontsMap)) {
    const font = await pdfDoc.embedFont(fontBytes, {
      subset: true,
      features: { liga: false, calt: false, dlig: false },
    });
    embedded.set(fontId, font);
  }
  return embedded;
}

async function embedOverlayImages(
  pdfDoc: PDFDocument,
  imageLayers: ImageLayer[]
): Promise<Map<string, PDFImage>> {
  const embedded = new Map<string, PDFImage>();
  for (const layer of imageLayers) {
    if (!layer.visible) continue;
    const bytes = dataUrlToUint8Array(layer.dataUrl);
    const img =
      layer.mimeType === 'image/png'
        ? await pdfDoc.embedPng(bytes)
        : await pdfDoc.embedJpg(bytes);
    embedded.set(layer.id, img);
  }
  return embedded;
}

function drawVectorQrOnPdfPage(
  page: PDFPage,
  qrLayer: QrLayer,
  qrUrl: string,
  naturalWidth: number,
  naturalHeight: number
): void {
  const box = computePdfQrBox(qrLayer, naturalWidth, naturalHeight);
  const bgColor = parseHexRgb(qrLayer.backgroundColor);
  const fgColor = parseHexRgb(qrLayer.foregroundColor);

  page.drawRectangle({
    x: box.x,
    y: box.y,
    width: box.size,
    height: box.size,
    color: bgColor,
  });

  const qr = QRCode.create(qrUrl, { errorCorrectionLevel: 'M' });
  const moduleCount = qr.modules.size;
  const quiet = Math.max(0, Math.round(qrLayer.quietZone));
  const totalModules = moduleCount + quiet * 2;
  const moduleSize = box.size / totalModules;
  const overlap = Math.min(0.04, moduleSize * 0.02);

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        const rectX = box.x + (col + quiet) * moduleSize;
        const rectY = box.y + box.size - (row + quiet + 1) * moduleSize;
        page.drawRectangle({
          x: rectX,
          y: rectY,
          width: moduleSize + overlap,
          height: moduleSize + overlap,
          color: fgColor,
        });
      }
    }
  }
}

function drawOverlaysOnPdfPage(params: {
  page: PDFPage;
  participant: ParticipantRecord;
  textLayers: TextLayer[];
  imageLayers: ImageLayer[];
  embeddedImages: Map<string, PDFImage>;
  qrLayer: QrLayer;
  qrUrl: string;
  embeddedFonts: Map<string, PDFFont>;
  naturalWidth: number;
  naturalHeight: number;
}): void {
  const {
    page,
    participant,
    textLayers,
    imageLayers,
    embeddedImages,
    qrLayer,
    qrUrl,
    embeddedFonts,
    naturalWidth,
    naturalHeight,
  } = params;

  for (const imgLayer of imageLayers) {
    if (!imgLayer.visible) continue;
    const embeddedImg = embeddedImages.get(imgLayer.id);
    if (!embeddedImg) continue;
    const rect = computePdfImageRect(imgLayer, naturalWidth, naturalHeight);
    page.drawImage(embeddedImg, {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    });
  }

  const fallbackFont = embeddedFonts.values().next().value;

  for (const layer of textLayers) {
    if (!layer.visible) continue;
    const text = resolveLayerText(layer, participant);
    if (!text) continue;

    const font = embeddedFonts.get(layer.fontId) ?? fallbackFont;
    if (!font) {
      throw new Error(`Font "${layer.fontId}" belum dimuat untuk ekspor PDF.`);
    }

    const typography = resolveLayerTypography({
      layer,
      text,
      naturalWidth,
      naturalHeight,
      measureWidth: (candidate, size) => font.widthOfTextAtSize(candidate, size),
    });

    const ascentHeight = font.heightAtSize(typography.fontSize, { descender: false });
    const pos = computePdfTextPosition({
      layer,
      naturalWidth,
      naturalHeight,
      textWidth: typography.measuredWidth,
      ascentHeight,
    });

    page.drawText(text, {
      x: pos.x,
      y: pos.y,
      size: typography.fontSize,
      font,
      color: parseHexRgb(layer.color),
    });
  }

  if (qrLayer.enabled && qrUrl) {
    drawVectorQrOnPdfPage(page, qrLayer, qrUrl, naturalWidth, naturalHeight);
  }
}

async function embedTemplateImage(
  pdfDoc: PDFDocument,
  template: WorkerTemplateInput
): Promise<PDFImage> {
  if (template.mimeType === 'image/png') {
    return pdfDoc.embedPng(template.bytes);
  }
  return pdfDoc.embedJpg(template.bytes);
}

/**
 * Renders a single certificate as a vector PDF (preserving vector template artwork
 * when template.kind === 'pdf', and embedding subsetted fonts + vector QR).
 */
export async function renderSinglePdf(params: {
  template: WorkerTemplateInput;
  fontsMap: Record<string, ArrayBuffer>;
  projectConfig: ProjectConfig;
  item: PdfRenderParticipantInput;
}): Promise<Uint8Array> {
  const { template, fontsMap, projectConfig, item } = params;
  const outputDoc = await PDFDocument.create();
  const embeddedFonts = await embedFontsSubsetted(outputDoc, fontsMap);
  const imageLayers = projectConfig.imageLayers ?? [];
  const embeddedImages = await embedOverlayImages(outputDoc, imageLayers);

  let page: PDFPage;
  let naturalWidth = template.naturalWidth;
  let naturalHeight = template.naturalHeight;

  if (template.kind === 'pdf') {
    const sourceDoc = await PDFDocument.load(template.bytes);
    const [copiedPage] = await outputDoc.copyPages(sourceDoc, [0]);
    if (!copiedPage) {
      throw new Error('Template PDF tidak memiliki halaman pertama.');
    }
    page = outputDoc.addPage(copiedPage);
    const size = page.getSize();
    naturalWidth = size.width;
    naturalHeight = size.height;
  } else {
    const embeddedImage = await embedTemplateImage(outputDoc, template);
    page = outputDoc.addPage([naturalWidth, naturalHeight]);
    page.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: naturalWidth,
      height: naturalHeight,
    });
  }

  drawOverlaysOnPdfPage({
    page,
    participant: item.participant,
    textLayers: projectConfig.textLayers,
    imageLayers,
    embeddedImages,
    qrLayer: projectConfig.qrLayer,
    qrUrl: item.qrUrl,
    embeddedFonts,
    naturalWidth,
    naturalHeight,
  });

  return outputDoc.save();
}

/**
 * Renders multiple certificates into a single merged multi-page PDF document,
 * sharing subsetted font & template resources for print-shop efficiency.
 */
export async function renderMergedPdf(params: {
  template: WorkerTemplateInput;
  fontsMap: Record<string, ArrayBuffer>;
  projectConfig: ProjectConfig;
  items: PdfRenderParticipantInput[];
  chunkSize?: number;
  shouldCancel?: () => boolean;
  onProgress?: (completed: number, total: number, currentName: string) => void;
}): Promise<Uint8Array> {
  const {
    template,
    fontsMap,
    projectConfig,
    items,
    chunkSize = 12,
    shouldCancel,
    onProgress,
  } = params;

  const mergedDoc = await PDFDocument.create();
  const embeddedFonts = await embedFontsSubsetted(mergedDoc, fontsMap);
  const imageLayers = projectConfig.imageLayers ?? [];
  const embeddedImages = await embedOverlayImages(mergedDoc, imageLayers);

  const sourceDoc =
    template.kind === 'pdf' ? await PDFDocument.load(template.bytes) : null;
  const embeddedImage =
    template.kind === 'image' ? await embedTemplateImage(mergedDoc, template) : null;

  const nameColumn = projectConfig.columnMapping.nameColumn;
  const total = items.length;

  for (let i = 0; i < total; i++) {
    if (shouldCancel?.()) {
      throw new Error('JOB_CANCELLED');
    }

    const item = items[i];
    if (!item) continue;

    let page: PDFPage;
    let naturalWidth = template.naturalWidth;
    let naturalHeight = template.naturalHeight;

    if (sourceDoc) {
      const [copiedPage] = await mergedDoc.copyPages(sourceDoc, [0]);
      if (!copiedPage) {
        throw new Error('Gagal menyalin halaman template PDF.');
      }
      page = mergedDoc.addPage(copiedPage);
      const size = page.getSize();
      naturalWidth = size.width;
      naturalHeight = size.height;
    } else if (embeddedImage) {
      page = mergedDoc.addPage([naturalWidth, naturalHeight]);
      page.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: naturalWidth,
        height: naturalHeight,
      });
    } else {
      throw new Error('Template sertifikat tidak valid.');
    }

    drawOverlaysOnPdfPage({
      page,
      participant: item.participant,
      textLayers: projectConfig.textLayers,
      imageLayers,
      embeddedImages,
      qrLayer: projectConfig.qrLayer,
      qrUrl: item.qrUrl,
      embeddedFonts,
      naturalWidth,
      naturalHeight,
    });

    const participantName =
      item.participant.fields[nameColumn] ?? item.participant.certId;
    onProgress?.(i + 1, total, participantName);

    if ((i + 1) % chunkSize === 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  if (shouldCancel?.()) {
    throw new Error('JOB_CANCELLED');
  }

  return mergedDoc.save();
}
