import {
  computeCertificateHash,
  constantTimeEqual,
  generateSalt,
} from './crypto';
import type {
  DecodedQrUrl,
  ManifestSource,
  VerificationManifest,
  VerificationResult,
} from '../types/manifest';

const HEX_64_REGEX = /^[a-f0-9]{64}$/i;
const HEX_SALT_REGEX = /^[a-f0-9]{16,128}$/i;

function normalizeHashes(hashes: string[]): string[] {
  const unique = new Set<string>();
  for (const h of hashes) {
    const trimmed = h.trim().toLowerCase();
    if (HEX_64_REGEX.test(trimmed)) {
      unique.add(trimmed);
    }
  }
  return Array.from(unique);
}

/**
 * Creates a Zero-PII static verification manifest.
 */
export function createManifest(params: {
  eventSlug: string;
  eventName: string;
  organizer: string;
  issuedAt: string;
  salt?: string;
  hashes?: string[];
}): VerificationManifest {
  const eventSlug = params.eventSlug.trim();
  if (!eventSlug) {
    throw new Error('Slug acara wajib diisi untuk membuat manifest verifikasi.');
  }

  const salt = params.salt?.trim().toLowerCase() || generateSalt();

  return {
    version: 1,
    eventSlug,
    eventName: params.eventName.trim() || eventSlug,
    organizer: params.organizer.trim() || '-',
    issuedAt: params.issuedAt.trim() || new Date().toISOString().slice(0, 10),
    hashAlgorithm: 'SHA-256',
    salt,
    hashes: normalizeHashes(params.hashes ?? []),
  };
}

/**
 * Parses and strictly validates an imported or fetched `manifest.json` string.
 */
export function parseManifestJson(rawJson: string): VerificationManifest {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File manifest.json tidak valid (bukan format JSON yang benar).');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Struktur manifest.json tidak valid.');
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.version !== 1) {
    throw new Error('Versi manifest tidak didukung (harus version: 1).');
  }
  if (obj.hashAlgorithm !== 'SHA-256') {
    throw new Error('Algoritma hash manifest tidak didukung (harus SHA-256).');
  }
  if (typeof obj.eventSlug !== 'string' || !obj.eventSlug.trim()) {
    throw new Error('Field eventSlug pada manifest.json wajib diisi.');
  }
  if (typeof obj.eventName !== 'string' || !obj.eventName.trim()) {
    throw new Error('Field eventName pada manifest.json wajib diisi.');
  }
  if (typeof obj.organizer !== 'string') {
    throw new Error('Field organizer pada manifest.json tidak valid.');
  }
  if (typeof obj.issuedAt !== 'string' || !obj.issuedAt.trim()) {
    throw new Error('Field issuedAt pada manifest.json wajib diisi.');
  }
  if (typeof obj.salt !== 'string' || !HEX_SALT_REGEX.test(obj.salt.trim())) {
    throw new Error('Field salt pada manifest.json tidak valid.');
  }
  if (!Array.isArray(obj.hashes)) {
    throw new Error('Field hashes pada manifest.json harus berupa array.');
  }

  const validHashes: string[] = [];
  for (const item of obj.hashes) {
    if (typeof item !== 'string' || !HEX_64_REGEX.test(item.trim())) {
      throw new Error('Terdapat entri hash yang tidak valid di dalam manifest.json.');
    }
    validHashes.push(item.trim().toLowerCase());
  }

  return {
    version: 1,
    eventSlug: obj.eventSlug.trim(),
    eventName: obj.eventName.trim(),
    organizer: obj.organizer.trim(),
    issuedAt: obj.issuedAt.trim(),
    hashAlgorithm: 'SHA-256',
    salt: obj.salt.trim().toLowerCase(),
    hashes: Array.from(new Set(validHashes)),
  };
}

/**
 * Serializes a manifest to formatted JSON with zero PII.
 */
export function serializeManifestJson(manifest: VerificationManifest): string {
  return JSON.stringify(manifest, null, 2);
}

/**
 * Merges newly generated hashes into an existing manifest while preserving
 * the locked salt & event metadata, and optionally revoking old typo hashes.
 */
export function mergeAndRevokeManifest(params: {
  existing: VerificationManifest;
  addedHashes: string[];
  revokedHashes?: string[];
}): {
  manifest: VerificationManifest;
  addedCount: number;
  revokedCount: number;
} {
  const { existing, addedHashes, revokedHashes = [] } = params;
  const hashSet = new Set(existing.hashes.map((h) => h.toLowerCase()));

  let revokedCount = 0;
  for (const revokeCandidate of revokedHashes) {
    const clean = revokeCandidate.trim().toLowerCase();
    if (HEX_64_REGEX.test(clean) && hashSet.delete(clean)) {
      revokedCount += 1;
    }
  }

  let addedCount = 0;
  for (const addCandidate of addedHashes) {
    const clean = addCandidate.trim().toLowerCase();
    if (HEX_64_REGEX.test(clean) && !hashSet.has(clean)) {
      hashSet.add(clean);
      addedCount += 1;
    }
  }

  const updated: VerificationManifest = {
    version: 1,
    eventSlug: existing.eventSlug,
    eventName: existing.eventName,
    organizer: existing.organizer,
    issuedAt: existing.issuedAt,
    hashAlgorithm: 'SHA-256',
    salt: existing.salt,
    hashes: Array.from(hashSet),
  };

  return {
    manifest: updated,
    addedCount,
    revokedCount,
  };
}

/**
 * Computes the canonical hash of an outdated/typo certificate record using the
 * existing manifest's locked salt so it can be revoked during revision merge.
 */
export async function computeRevocationHash(params: {
  certId: string;
  name: string;
  role?: string;
  lockedSalt: string;
}): Promise<string> {
  return computeCertificateHash({
    certId: params.certId,
    name: params.name,
    role: params.role ?? '',
    salt: params.lockedSalt,
  });
}

/**
 * Verifies a decoded QR URL payload against a loaded VerificationManifest.
 */
export async function verifyQrAgainstManifest(params: {
  decoded: DecodedQrUrl;
  manifest: VerificationManifest;
  manifestSource: ManifestSource;
}): Promise<VerificationResult> {
  const { decoded, manifest, manifestSource } = params;

  const manifestSummary = {
    version: manifest.version,
    eventSlug: manifest.eventSlug,
    eventName: manifest.eventName,
    organizer: manifest.organizer,
    issuedAt: manifest.issuedAt,
    hashAlgorithm: manifest.hashAlgorithm,
    hashCount: manifest.hashes.length,
  };

  if (manifest.eventSlug !== decoded.eventSlug) {
    return {
      status: 'revoked_or_missing',
      reason: `Kode acara pada manifest ("${manifest.eventSlug}") tidak cocok dengan QR sertifikat ("${decoded.eventSlug}").`,
      decoded,
      manifest: manifestSummary,
      manifestSource,
    };
  }

  const computedHash = await computeCertificateHash({
    certId: decoded.data.i,
    name: decoded.data.n,
    role: decoded.data.r,
    salt: manifest.salt,
  });

  if (!constantTimeEqual(computedHash, decoded.hash)) {
    return {
      status: 'tampered',
      reason: 'Hash tidak cocok: data peserta pada tautan QR telah diubah atau tidak sesuai.',
      decoded,
      computedHash,
      manifest: manifestSummary,
      manifestSource,
    };
  }

  const isRegistered = manifest.hashes.some((entry) =>
    constantTimeEqual(entry, computedHash)
  );

  if (!isRegistered) {
    return {
      status: 'revoked_or_missing',
      reason: 'Sertifikat tidak ditemukan atau telah dicabut dari manifest verifikasi resmi.',
      decoded,
      computedHash,
      manifest: manifestSummary,
      manifestSource,
    };
  }

  return {
    status: 'valid',
    reason: 'Sertifikat terverifikasi asli dan tercatat di manifest statis.',
    decoded,
    computedHash,
    manifest: manifestSummary,
    manifestSource,
  };
}
