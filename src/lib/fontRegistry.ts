import type { FontDescriptor } from '../types/certificate';

export const PRESET_FONTS: FontDescriptor[] = [
  {
    id: 'playfair-bold',
    name: 'Playfair Display Bold',
    family: 'SertaPlayfairDisplayBold',
    kind: 'preset',
    url: '/fonts/PlayfairDisplay-Bold.ttf',
    fileName: 'PlayfairDisplay-Bold.ttf',
  },
  {
    id: 'plus-jakarta-semibold',
    name: 'Plus Jakarta Sans SemiBold',
    family: 'SertaPlusJakartaSansSemiBold',
    kind: 'preset',
    url: '/fonts/PlusJakartaSans-SemiBold.ttf',
    fileName: 'PlusJakartaSans-SemiBold.ttf',
  },
  {
    id: 'inter-semibold',
    name: 'Inter SemiBold',
    family: 'SertaInterSemiBold',
    kind: 'preset',
    url: '/fonts/Inter-SemiBold.ttf',
    fileName: 'Inter-SemiBold.ttf',
  },
  {
    id: 'inter-regular',
    name: 'Inter Regular',
    family: 'SertaInterRegular',
    kind: 'preset',
    url: '/fonts/Inter-Regular.ttf',
    fileName: 'Inter-Regular.ttf',
  },
  {
    id: 'jetbrains-mono',
    name: 'JetBrains Mono Regular',
    family: 'SertaJetBrainsMonoRegular',
    kind: 'preset',
    url: '/fonts/JetBrainsMono-Regular.ttf',
    fileName: 'JetBrainsMono-Regular.ttf',
  },
];

const fontBytesCache = new Map<string, ArrayBuffer>();
const customFontDescriptors = new Map<string, FontDescriptor>();
const loadedBrowserFaces = new Set<string>();

function isValidFontExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return lower.endsWith('.ttf') || lower.endsWith('.otf');
}

function hasValidFontMagicBytes(bytes: ArrayBuffer): boolean {
  if (bytes.byteLength < 4) return false;
  const view = new DataView(bytes);
  const tag = view.getUint32(0, false);
  // 0x00010000 (TrueType), 'OTTO' (CFF OpenType), 'true' (Apple TrueType), 'ttcf' (TrueType collection)
  return (
    tag === 0x00010000 ||
    tag === 0x4f54544f ||
    tag === 0x74727565 ||
    tag === 0x74746366
  );
}

export function getAllAvailableFonts(): FontDescriptor[] {
  return [...PRESET_FONTS, ...Array.from(customFontDescriptors.values())];
}

export function getFontDescriptor(fontId: string): FontDescriptor | undefined {
  return (
    PRESET_FONTS.find((f) => f.id === fontId) ?? customFontDescriptors.get(fontId)
  );
}

async function registerBrowserFontFace(
  descriptor: FontDescriptor,
  bytes: ArrayBuffer
): Promise<void> {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') {
    return;
  }
  if (loadedBrowserFaces.has(descriptor.id)) {
    return;
  }
  try {
    const face = new FontFace(descriptor.family, bytes.slice(0));
    const loaded = await face.load();
    document.fonts.add(loaded);
    loadedBrowserFaces.add(descriptor.id);
  } catch {
    // Non-fatal in headless or restricted canvas environments
  }
}

/**
 * Loads and caches raw font bytes for a preset or registered custom font.
 * Always returns a fresh ArrayBuffer copy so transfers never detach the cache.
 */
export async function getFontBytes(fontId: string): Promise<ArrayBuffer> {
  const cached = fontBytesCache.get(fontId);
  if (cached) {
    return cached.slice(0);
  }

  const descriptor = getFontDescriptor(fontId);
  if (!descriptor) {
    throw new Error(`Font "${fontId}" tidak ditemukan di registri font.`);
  }
  if (!descriptor.url) {
    throw new Error(`Byte font kustom "${descriptor.name}" belum dimuat.`);
  }

  const response = await fetch(descriptor.url);
  if (!response.ok) {
    throw new Error(`Gagal memuat font "${descriptor.name}" (${response.status}).`);
  }

  const bytes = await response.arrayBuffer();
  fontBytesCache.set(fontId, bytes);
  await registerBrowserFontFace(descriptor, bytes);
  return bytes.slice(0);
}

/**
 * Registers a user-uploaded `.ttf` or `.otf` font file into cache and browser FontFaceSet.
 */
export async function registerCustomFontFile(file: File): Promise<FontDescriptor> {
  if (!isValidFontExtension(file.name)) {
    throw new Error('Format font tidak didukung. Unggah file .ttf atau .otf.');
  }

  const bytes = await file.arrayBuffer();
  if (!hasValidFontMagicBytes(bytes)) {
    throw new Error('File font rusak atau bukan berkas TrueType/OpenType (.ttf/.otf) yang valid.');
  }

  const cleanStem = file.name.replace(/\.(ttf|otf)$/i, '').trim() || 'Custom Font';
  const id = `custom-${cleanStem.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
  const family = `SertaCustom_${id.replace(/[^a-zA-Z0-9_]/g, '_')}`;

  const descriptor: FontDescriptor = {
    id,
    name: `${cleanStem} (Kustom)`,
    family,
    kind: 'custom',
    fileName: file.name,
  };

  fontBytesCache.set(id, bytes);
  customFontDescriptors.set(id, descriptor);
  await registerBrowserFontFace(descriptor, bytes);

  return descriptor;
}

/**
 * Ensures a font is loaded into `document.fonts` so HTML5 Canvas / CSS previews
 * match the exported PDF typography.
 */
export async function ensureFontReadyForPreview(fontId: string): Promise<FontDescriptor> {
  const descriptor = getFontDescriptor(fontId) ?? PRESET_FONTS[0]!;
  await getFontBytes(descriptor.id);
  return descriptor;
}

/**
 * Collects fresh ArrayBuffer copies for all requested font IDs to pass into `render.worker.ts`.
 */
export async function collectFontBytesMap(
  fontIds: string[]
): Promise<Record<string, ArrayBuffer>> {
  const uniqueIds = Array.from(new Set(fontIds));
  const map: Record<string, ArrayBuffer> = {};
  await Promise.all(
    uniqueIds.map(async (id) => {
      map[id] = await getFontBytes(id);
    })
  );
  return map;
}

/**
 * Clears cached custom fonts (useful in tests or project resets).
 */
export function clearCustomFonts(): void {
  for (const id of customFontDescriptors.keys()) {
    fontBytesCache.delete(id);
    loadedBrowserFaces.delete(id);
  }
  customFontDescriptors.clear();
}
