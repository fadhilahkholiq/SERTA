export type TemplateKind = 'pdf' | 'image';

interface TemplateAssetBase {
  fileName: string;
  mimeType: string;
  /** Native width: PDF points (pt) for PDF, pixels (px) for Image */
  naturalWidth: number;
  /** Native height: PDF points (pt) for PDF, pixels (px) for Image */
  naturalHeight: number;
  /** Raw template bytes passed to worker */
  bytes: ArrayBuffer;
  /** Rasterized preview data URL or Object URL for editor canvas */
  previewUrl: string;
}

export interface PdfTemplateAsset extends TemplateAssetBase {
  kind: 'pdf';
  /** Total pages in PDF (editor operates on page 1) */
  pageCount: number;
}

export interface ImageTemplateAsset extends TemplateAssetBase {
  kind: 'image';
  /** Always 1 for raster image templates */
  pageCount: 1;
}

export type TemplateAsset = PdfTemplateAsset | ImageTemplateAsset;

export type TextAlignment = 'left' | 'center' | 'right';

export interface TextLayer {
  id: string;
  /** CSV column key bound to this layer (e.g., "nama", "peran", "cert_id") */
  columnKey: string;
  label: string;
  visible: boolean;
  /** Anchor X ratio (0..1) from left edge */
  x: number;
  /** Anchor Y ratio (0..1) from top edge (top of text bounding box) */
  y: number;
  /** Max allowed horizontal width ratio (0..1) before auto-shrink triggers */
  maxWidth: number;
  align: TextAlignment;
  fontId: string;
  /** Base font size expressed as ratio of template naturalHeight (e.g., 0.055) */
  fontSizeRatio: number;
  /** Minimum auto-shrink floor as ratio of naturalHeight (e.g., 0.022) */
  minFontSizeRatio: number;
  /** Hex color string, e.g. "#1E293B" */
  color: string;
  uppercase?: boolean;
}

export interface QrLayer {
  enabled: boolean;
  /** Top-left X ratio (0..1) */
  x: number;
  /** Top-left Y ratio (0..1) */
  y: number;
  /** Square side length as ratio of naturalWidth (e.g., 0.12) */
  sizeRatio: number;
  foregroundColor: string;
  backgroundColor: string;
  /** QR margin modules (default: 1 or 2) */
  quietZone: number;
}

export interface ImageLayer {
  id: string;
  label: string;
  visible: boolean;
  /** Top-left X ratio (0..1) */
  x: number;
  /** Top-left Y ratio (0..1) */
  y: number;
  /** Width as ratio of template naturalWidth (e.g., 0.18) */
  widthRatio: number;
  /** Image height / width ratio to preserve original proportions */
  aspectRatio: number;
  mimeType: 'image/png' | 'image/jpeg';
  /** Base64 data URL (persists in .serta.json and transfers cleanly to worker) */
  dataUrl: string;
}

export interface ParticipantRecord {
  rowIndex: number;
  certId: string;
  /** Raw CSV key-value pairs */
  fields: Record<string, string>;
  selected: boolean;
}

export interface ColumnMapping {
  nameColumn: string;
  roleColumn?: string;
  certIdColumn?: string;
}

export interface ProjectConfig {
  schemaVersion: 1;
  eventSlug: string;
  eventName: string;
  organizer: string;
  /** ISO date YYYY-MM-DD */
  issuedAt: string;
  /** Locked when imported from existing manifest.json */
  salt: string;
  /** Default: window.location.origin */
  verificationBaseUrl: string;
  /** Optional BYO-Static raw JSON URL */
  externalManifestUrl?: string;
  columnMapping: ColumnMapping;
  textLayers: TextLayer[];
  imageLayers?: ImageLayer[];
  qrLayer: QrLayer;
}

export type FontKind = 'preset' | 'custom';

export interface FontDescriptor {
  id: string;
  name: string;
  family: string;
  kind: FontKind;
  /** Public URL for preset fonts, undefined for uploaded custom fonts */
  url?: string;
  fileName: string;
}
