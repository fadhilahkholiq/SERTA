import type { CompactQrPayloadData, DecodedQrUrl } from '../types/manifest';

const HEX_SHA256_REGEX = /^[a-f0-9]{64}$/i;
const HEX_BYTES = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

/**
 * Normalizes a canonical field value per architecture spec:
 * trims surrounding whitespace and normalizes Unicode to NFC.
 */
export function normalizeCanonicalPart(value: string): string {
  return value.trim().normalize('NFC');
}

/**
 * Builds the canonical v1 payload string prior to SHA-256 hashing.
 * Format: `v1|certId|name|role|salt`
 */
export function buildCanonicalPayload(
  certId: string,
  name: string,
  role: string,
  salt: string
): string {
  return `v1|${normalizeCanonicalPart(certId)}|${normalizeCanonicalPart(name)}|${normalizeCanonicalPart(role)}|${salt}`;
}

/**
 * Generates a cryptographically random 128-bit lowercase hex salt (32 hex chars).
 */
export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b !== undefined) {
      hex += HEX_BYTES[b];
    }
  }
  return hex;
}

/**
 * Computes a lowercase 64-character SHA-256 hex digest using Web Crypto API.
 */
export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  const view = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < view.length; i++) {
    const b = view[i];
    if (b !== undefined) {
      hex += HEX_BYTES[b];
    }
  }
  return hex;
}

/**
 * Computes the canonical SHA-256 certificate verification hash.
 */
export async function computeCertificateHash(params: {
  certId: string;
  name: string;
  role?: string;
  salt: string;
}): Promise<string> {
  const canonical = buildCanonicalPayload(
    params.certId,
    params.name,
    params.role ?? '',
    params.salt
  );
  return sha256Hex(canonical);
}

/**
 * Encodes a UTF-8 string into URL-safe unpadded Base64URL.
 */
export function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b !== undefined) {
      binary += String.fromCharCode(b);
    }
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decodes an unpadded or padded Base64URL string back into UTF-8 text.
 */
export function decodeBase64Url(encoded: string): string {
  if (!/^[A-Za-z0-9\-_]+={0,2}$/.test(encoded)) {
    throw new Error('Format Base64URL tidak valid.');
  }
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/**
 * Validates that an external BYO-Static manifest URL uses HTTPS.
 */
export function validateExternalManifestUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Builds the compact QR verification URL for a certificate.
 */
export function buildVerificationUrl(params: {
  baseUrl: string;
  eventSlug: string;
  certId: string;
  name: string;
  role?: string;
  hash: string;
  externalManifestUrl?: string;
}): string {
  const cleanBase = params.baseUrl.trim().replace(/\/+$/, '');
  const url = new URL(`${cleanBase}/verify`);

  const compactData: CompactQrPayloadData = {
    i: normalizeCanonicalPart(params.certId),
    n: normalizeCanonicalPart(params.name),
  };
  const cleanRole = normalizeCanonicalPart(params.role ?? '');
  if (cleanRole.length > 0) {
    compactData.r = cleanRole;
  }

  url.searchParams.set('v', '1');
  url.searchParams.set('e', params.eventSlug.trim());
  url.searchParams.set('d', encodeBase64Url(JSON.stringify(compactData)));
  url.searchParams.set('h', params.hash.toLowerCase());

  if (params.externalManifestUrl) {
    const safeExternal = validateExternalManifestUrl(params.externalManifestUrl);
    if (!safeExternal) {
      throw new Error('URL manifest eksternal harus menggunakan protokol HTTPS yang valid.');
    }
    url.searchParams.set('m', safeExternal);
  }

  return url.toString();
}

/**
 * Parses and validates a QR verification URL or query string.
 * Returns null when required parameters or payload structure are invalid.
 */
export function parseVerificationUrl(rawUrlOrSearch: string): DecodedQrUrl | null {
  const trimmed = rawUrlOrSearch.trim();
  if (!trimmed) return null;

  let searchParams: URLSearchParams;
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      searchParams = new URL(trimmed).searchParams;
    } else if (trimmed.startsWith('?')) {
      searchParams = new URLSearchParams(trimmed);
    } else if (trimmed.includes('?')) {
      const idx = trimmed.indexOf('?');
      searchParams = new URLSearchParams(trimmed.slice(idx));
    } else {
      searchParams = new URLSearchParams(trimmed);
    }
  } catch {
    return null;
  }

  const version = searchParams.get('v');
  const eventSlug = searchParams.get('e')?.trim() ?? '';
  const rawData = searchParams.get('d') ?? '';
  const hash = searchParams.get('h')?.trim() ?? '';
  const rawExternalManifest = searchParams.get('m');

  if (version !== '1' || !eventSlug || !rawData || !HEX_SHA256_REGEX.test(hash)) {
    return null;
  }

  let parsedPayload: unknown;
  try {
    const jsonText = decodeBase64Url(rawData);
    parsedPayload = JSON.parse(jsonText);
  } catch {
    return null;
  }

  if (typeof parsedPayload !== 'object' || parsedPayload === null || Array.isArray(parsedPayload)) {
    return null;
  }

  const record = parsedPayload as Record<string, unknown>;
  const i = typeof record.i === 'string' ? normalizeCanonicalPart(record.i) : '';
  const n = typeof record.n === 'string' ? normalizeCanonicalPart(record.n) : '';
  const r = typeof record.r === 'string' ? normalizeCanonicalPart(record.r) : '';

  if (!i || !n) {
    return null;
  }

  let externalManifestUrl: string | undefined;
  if (rawExternalManifest !== null && rawExternalManifest.trim() !== '') {
    const validated = validateExternalManifestUrl(rawExternalManifest);
    if (!validated) {
      return null;
    }
    externalManifestUrl = validated;
  }

  return {
    version: 1,
    eventSlug,
    data: { i, n, r },
    hash: hash.toLowerCase(),
    ...(externalManifestUrl ? { externalManifestUrl } : {}),
  };
}

/**
 * Constant-time string comparison for fixed-length SHA-256 hex strings.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const normA = a.toLowerCase();
  const normB = b.toLowerCase();
  const maxLen = Math.max(normA.length, normB.length);
  let diff = normA.length ^ normB.length;
  for (let i = 0; i < maxLen; i++) {
    const charA = i < normA.length ? normA.charCodeAt(i) : 0;
    const charB = i < normB.length ? normB.charCodeAt(i) : 0;
    diff |= charA ^ charB;
  }
  return diff === 0;
}
