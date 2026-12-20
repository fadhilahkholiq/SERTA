export interface VerificationManifest {
  version: 1;
  eventSlug: string;
  eventName: string;
  organizer: string;
  issuedAt: string;
  hashAlgorithm: 'SHA-256';
  /** Random 128-bit hex salt generated once per event */
  salt: string;
  /** Deduplicated lowercase 64-char hex SHA-256 hashes; ZERO PII */
  hashes: string[];
}

export interface CompactQrPayloadData {
  /** Certificate ID */
  i: string;
  /** Participant full name */
  n: string;
  /** Participant role (optional, defaults to "") */
  r?: string;
}

export interface DecodedQrUrl {
  version: 1;
  eventSlug: string;
  data: {
    i: string;
    n: string;
    r: string;
  };
  hash: string;
  externalManifestUrl?: string;
}

export type VerificationStatus =
  | 'valid'
  | 'tampered'
  | 'revoked_or_missing'
  | 'manifest_unavailable'
  | 'invalid_qr';

export type ManifestSource = 'registry' | 'external' | 'manual';

export interface VerificationResult {
  status: VerificationStatus;
  reason: string;
  decoded?: DecodedQrUrl;
  computedHash?: string;
  manifest?: Omit<VerificationManifest, 'hashes' | 'salt'> & { hashCount: number };
  manifestSource?: ManifestSource;
}
