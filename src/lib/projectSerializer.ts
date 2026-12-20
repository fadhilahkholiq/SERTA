import { generateSalt, validateExternalManifestUrl } from './crypto';
import type { ImageLayer, ProjectConfig, QrLayer, TextLayer } from '../types/certificate';

export function createDefaultTextLayers(): TextLayer[] {
  return [
    {
      id: 'layer-name',
      columnKey: 'nama',
      label: 'Nama Peserta',
      visible: true,
      x: 0.5,
      y: 0.44,
      maxWidth: 0.78,
      align: 'center',
      fontId: 'playfair-bold',
      fontSizeRatio: 0.062,
      minFontSizeRatio: 0.024,
      color: '#080808',
      uppercase: false,
    },
    {
      id: 'layer-role',
      columnKey: 'peran',
      label: 'Peran / Kategori',
      visible: true,
      x: 0.5,
      y: 0.56,
      maxWidth: 0.6,
      align: 'center',
      fontId: 'inter-semibold',
      fontSizeRatio: 0.028,
      minFontSizeRatio: 0.016,
      color: '#363636',
      uppercase: true,
    },
  ];
}

export function createDefaultQrLayer(): QrLayer {
  return {
    enabled: true,
    x: 0.82,
    y: 0.72,
    sizeRatio: 0.11,
    foregroundColor: '#080808',
    backgroundColor: '#ffffff',
    quietZone: 1,
  };
}

export function createDefaultProjectConfig(
  overrides?: Partial<ProjectConfig>
): ProjectConfig {
  const defaultOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://serta.pages.dev';

  return {
    schemaVersion: 1,
    eventSlug: overrides?.eventSlug ?? 'acara-sertifikat-2026',
    eventName: overrides?.eventName ?? 'Workshop Komunitas Terbuka 2026',
    organizer: overrides?.organizer ?? 'Komunitas Penyelenggara',
    issuedAt: overrides?.issuedAt ?? new Date().toISOString().slice(0, 10),
    salt: overrides?.salt ?? generateSalt(),
    verificationBaseUrl: overrides?.verificationBaseUrl ?? defaultOrigin,
    ...(overrides?.externalManifestUrl
      ? { externalManifestUrl: overrides.externalManifestUrl }
      : {}),
    columnMapping: overrides?.columnMapping ?? {
      nameColumn: 'nama',
      roleColumn: 'peran',
      certIdColumn: 'cert_id',
    },
    textLayers: overrides?.textLayers ?? createDefaultTextLayers(),
    imageLayers: overrides?.imageLayers ?? [],
    qrLayer: overrides?.qrLayer ?? createDefaultQrLayer(),
  };
}

export function serializeProjectConfig(config: ProjectConfig): string {
  return JSON.stringify(config, null, 2);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateTextLayer(raw: unknown, index: number): TextLayer {
  if (!isRecord(raw)) {
    throw new Error(`Konfigurasi layer teks ke-${index + 1} tidak valid.`);
  }
  const align = raw.align;
  if (align !== 'left' && align !== 'center' && align !== 'right') {
    throw new Error(`Alignment layer teks "${String(raw.label ?? index)}" tidak valid.`);
  }
  if (
    typeof raw.id !== 'string' ||
    typeof raw.columnKey !== 'string' ||
    typeof raw.label !== 'string' ||
    typeof raw.visible !== 'boolean' ||
    typeof raw.x !== 'number' ||
    typeof raw.y !== 'number' ||
    typeof raw.maxWidth !== 'number' ||
    typeof raw.fontId !== 'string' ||
    typeof raw.fontSizeRatio !== 'number' ||
    typeof raw.minFontSizeRatio !== 'number' ||
    typeof raw.color !== 'string'
  ) {
    throw new Error(`Properti layer teks ke-${index + 1} belum lengkap.`);
  }

  return {
    id: raw.id,
    columnKey: raw.columnKey,
    label: raw.label,
    visible: raw.visible,
    x: raw.x,
    y: raw.y,
    maxWidth: raw.maxWidth,
    align,
    fontId: raw.fontId,
    fontSizeRatio: raw.fontSizeRatio,
    minFontSizeRatio: raw.minFontSizeRatio,
    color: raw.color,
    ...(typeof raw.uppercase === 'boolean' ? { uppercase: raw.uppercase } : {}),
  };
}

function validateImageLayer(raw: unknown, index: number): ImageLayer {
  if (!isRecord(raw)) {
    throw new Error(`Konfigurasi layer gambar ke-${index + 1} tidak valid.`);
  }
  const mime = raw.mimeType;
  if (mime !== 'image/png' && mime !== 'image/jpeg') {
    throw new Error(`Tipe gambar layer ke-${index + 1} harus PNG atau JPEG.`);
  }
  if (
    typeof raw.id !== 'string' ||
    typeof raw.label !== 'string' ||
    typeof raw.visible !== 'boolean' ||
    typeof raw.x !== 'number' ||
    typeof raw.y !== 'number' ||
    typeof raw.widthRatio !== 'number' ||
    typeof raw.aspectRatio !== 'number' ||
    typeof raw.dataUrl !== 'string' ||
    !raw.dataUrl.startsWith('data:image/')
  ) {
    throw new Error(`Properti layer gambar ke-${index + 1} belum lengkap.`);
  }

  return {
    id: raw.id,
    label: raw.label,
    visible: raw.visible,
    x: raw.x,
    y: raw.y,
    widthRatio: raw.widthRatio,
    aspectRatio: raw.aspectRatio,
    mimeType: mime,
    dataUrl: raw.dataUrl,
  };
}

function validateQrLayer(raw: unknown): QrLayer {
  if (!isRecord(raw)) {
    throw new Error('Konfigurasi layer QR tidak valid.');
  }
  if (
    typeof raw.enabled !== 'boolean' ||
    typeof raw.x !== 'number' ||
    typeof raw.y !== 'number' ||
    typeof raw.sizeRatio !== 'number' ||
    typeof raw.foregroundColor !== 'string' ||
    typeof raw.backgroundColor !== 'string' ||
    typeof raw.quietZone !== 'number'
  ) {
    throw new Error('Properti layer QR pada file proyek belum lengkap.');
  }

  return {
    enabled: raw.enabled,
    x: raw.x,
    y: raw.y,
    sizeRatio: raw.sizeRatio,
    foregroundColor: raw.foregroundColor,
    backgroundColor: raw.backgroundColor,
    quietZone: raw.quietZone,
  };
}

/**
 * Parses and validates a `.serta.json` project file.
 */
export function parseProjectConfig(rawJson: string): ProjectConfig {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File proyek .serta.json bukan format JSON yang valid.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Struktur file proyek .serta.json tidak valid.');
  }
  if (parsed.schemaVersion !== 1) {
    throw new Error('Versi skema .serta.json tidak didukung (harus schemaVersion: 1).');
  }
  if (
    typeof parsed.eventSlug !== 'string' ||
    typeof parsed.eventName !== 'string' ||
    typeof parsed.organizer !== 'string' ||
    typeof parsed.issuedAt !== 'string' ||
    typeof parsed.salt !== 'string' ||
    typeof parsed.verificationBaseUrl !== 'string'
  ) {
    throw new Error('Metadata acara pada file proyek .serta.json tidak lengkap.');
  }
  if (!isRecord(parsed.columnMapping) || typeof parsed.columnMapping.nameColumn !== 'string') {
    throw new Error('Pemetaan kolom CSV pada file proyek .serta.json tidak valid.');
  }
  if (!Array.isArray(parsed.textLayers)) {
    throw new Error('Daftar textLayers pada file proyek .serta.json harus berupa array.');
  }

  let externalManifestUrl: string | undefined;
  if (typeof parsed.externalManifestUrl === 'string' && parsed.externalManifestUrl.trim()) {
    const validExternal = validateExternalManifestUrl(parsed.externalManifestUrl);
    if (!validExternal) {
      throw new Error('URL manifest eksternal pada file proyek harus menggunakan HTTPS.');
    }
    externalManifestUrl = validExternal;
  }

  return {
    schemaVersion: 1,
    eventSlug: parsed.eventSlug,
    eventName: parsed.eventName,
    organizer: parsed.organizer,
    issuedAt: parsed.issuedAt,
    salt: parsed.salt,
    verificationBaseUrl: parsed.verificationBaseUrl,
    ...(externalManifestUrl ? { externalManifestUrl } : {}),
    columnMapping: {
      nameColumn: parsed.columnMapping.nameColumn,
      ...(typeof parsed.columnMapping.roleColumn === 'string'
        ? { roleColumn: parsed.columnMapping.roleColumn }
        : {}),
      ...(typeof parsed.columnMapping.certIdColumn === 'string'
        ? { certIdColumn: parsed.columnMapping.certIdColumn }
        : {}),
    },
    textLayers: parsed.textLayers.map((layer, index) => validateTextLayer(layer, index)),
    imageLayers: Array.isArray(parsed.imageLayers)
      ? parsed.imageLayers.map((layer, index) => validateImageLayer(layer, index))
      : [],
    qrLayer: validateQrLayer(parsed.qrLayer),
  };
}
