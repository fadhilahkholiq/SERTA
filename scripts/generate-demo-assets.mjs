import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';

fs.mkdirSync('public/samples', { recursive: true });
fs.mkdirSync('public/registry', { recursive: true });

const SALT = '7a4e91c2b8f04d65a3198e7c204f6b1d';
const EVENT_SLUG = 'demo-2026';
const EVENT_NAME = 'Workshop Komunitas Digital Terbuka 2026';
const ORGANIZER = 'Komunitas Penggerak Literasi Digital';
const ISSUED_AT = '2026-12-20';

const participants = [
  ['DEMO-001', 'Rina Kusuma', 'Peserta'],
  ['DEMO-002', 'Adi Nugroho', 'Peserta'],
  ['DEMO-003', 'Prof. Dr. Ir. Hendrawan Kusumawardhana, M.Sc., Ph.D.', 'Pembicara Utama'],
  ['DEMO-004', 'Sari Wulandari', 'Panitia'],
  ['DEMO-005', 'Bagus Prasetyo Wibowo', 'Peserta'],
  ['DEMO-006', 'Dr. apt. Siti Rahmawati Kusumaningrum, S.Farm., M.Biomed.', 'Narasumber'],
  ['DEMO-007', 'Nadia Putri Maharani', 'Peserta'],
  ['DEMO-008', 'Fajar Ramadhan', 'Moderator'],
  ['DEMO-009', 'Dewi Anggraini', 'Peserta'],
  ['DEMO-010', 'Ir. Muhammad Fajaruddin Hidayatullah, S.T., M.Eng., IPM.', 'Mentor Teknis'],
  ['DEMO-011', 'Budi Santoso', 'Peserta'],
  ['DEMO-012', 'Lestari Puspita Sari', 'Peserta'],
  ['DEMO-013', 'Dimas Prakoso', 'Panitia'],
  ['DEMO-014', 'Ratna Permata Indah', 'Peserta'],
  ['DEMO-015', 'Yoga Pratama Putra', 'Peserta'],
  ['DEMO-016', 'Drs. Bambang Suryaningrat Adiwinoto, M.Pd.', 'Penasihat Acara'],
  ['DEMO-017', 'Citra Ayuningtyas', 'Peserta'],
  ['DEMO-018', 'Hendra Wijaya', 'Peserta'],
  ['DEMO-019', 'Ayu Kartika Dewi', 'Peserta'],
  ['DEMO-020', 'Kurniawan Dwi Saputra', 'Peserta'],
];

const csvLines = ['cert_id,nama,peran'];
for (const [id, name, role] of participants) {
  const esc = (v) => (v.includes(',') ? `"${v.replace(/"/g, '""')}"` : v);
  csvLines.push([esc(id), esc(name), esc(role)].join(','));
}
fs.writeFileSync('public/samples/sample-participants.csv', `${csvLines.join('\n')}\n`, 'utf8');

const norm = (s) => s.trim().normalize('NFC');
const hashes = participants.map(([id, name, role]) => {
  const canonical = `v1|${norm(id)}|${norm(name)}|${norm(role)}|${SALT}`;
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
});

const manifest = {
  version: 1,
  eventSlug: EVENT_SLUG,
  eventName: EVENT_NAME,
  organizer: ORGANIZER,
  issuedAt: ISSUED_AT,
  hashAlgorithm: 'SHA-256',
  salt: SALT,
  hashes,
};
fs.writeFileSync('public/registry/demo-2026.json', `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

const projectConfig = {
  schemaVersion: 1,
  eventSlug: EVENT_SLUG,
  eventName: EVENT_NAME,
  organizer: ORGANIZER,
  issuedAt: ISSUED_AT,
  salt: SALT,
  verificationBaseUrl: 'https://serta.pages.dev',
  columnMapping: {
    nameColumn: 'nama',
    roleColumn: 'peran',
    certIdColumn: 'cert_id',
  },
  textLayers: [
    {
      id: 'layer-name',
      columnKey: 'nama',
      label: 'Nama Peserta',
      visible: true,
      x: 0.5,
      y: 0.39,
      maxWidth: 0.74,
      align: 'center',
      fontId: 'playfair-bold',
      fontSizeRatio: 0.062,
      minFontSizeRatio: 0.025,
      color: '#080808',
      uppercase: false,
    },
    {
      id: 'layer-role',
      columnKey: 'peran',
      label: 'Peran / Kategori',
      visible: true,
      x: 0.5,
      y: 0.54,
      maxWidth: 0.58,
      align: 'center',
      fontId: 'inter-semibold',
      fontSizeRatio: 0.027,
      minFontSizeRatio: 0.016,
      color: '#363636',
      uppercase: true,
    },
    {
      id: 'layer-cert-id',
      columnKey: 'cert_id',
      label: 'ID Sertifikat',
      visible: true,
      x: 0.08,
      y: 0.855,
      maxWidth: 0.25,
      align: 'left',
      fontId: 'jetbrains-mono',
      fontSizeRatio: 0.018,
      minFontSizeRatio: 0.014,
      color: '#5a5a5a',
      uppercase: true,
    },
  ],
  qrLayer: {
    enabled: true,
    x: 0.815,
    y: 0.695,
    sizeRatio: 0.105,
    foregroundColor: '#080808',
    backgroundColor: '#ffffff',
    quietZone: 1,
  },
};
fs.writeFileSync(
  'public/samples/sample-project.serta.json',
  `${JSON.stringify(projectConfig, null, 2)}\n`,
  'utf8'
);

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createSamplePng(w, h) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const rowStart = y * (w * 3 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < w; x++) {
      const idx = rowStart + 1 + x * 3;
      const inOuter =
        (x >= 48 && x <= w - 49 && (y === 48 || y === 49 || y === h - 49 || y === h - 50)) ||
        (y >= 48 && y <= h - 49 && (x === 48 || x === 49 || x === w - 49 || x === w - 50));
      const inInner =
        (x >= 68 && x <= w - 69 && (y === 68 || y === h - 69)) ||
        (y >= 68 && y <= h - 69 && (x === 68 || x === w - 69));
      const inTopBar = x >= 68 && x <= w - 69 && y >= 68 && y <= 82;
      const inDivider =
        x >= Math.round(w * 0.16) &&
        x <= Math.round(w * 0.84) &&
        y >= Math.round(h * 0.495) &&
        y <= Math.round(h * 0.495) + 2;
      let r = 255;
      let g = 255;
      let b = 255;
      if (inOuter || inTopBar) {
        r = 8;
        g = 8;
        b = 8;
      } else if (inInner || inDivider) {
        r = 216;
        g = 216;
        b = 216;
      }
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const doc = await PDFDocument.create();
doc.registerFontkit(fontkit);
const fBold = await doc.embedFont(fs.readFileSync('public/fonts/Inter-SemiBold.ttf'), {
  subset: true,
});
const fReg = await doc.embedFont(fs.readFileSync('public/fonts/Inter-Regular.ttf'), {
  subset: true,
});
const fMono = await doc.embedFont(fs.readFileSync('public/fonts/JetBrainsMono-Regular.ttf'), {
  subset: true,
  features: { liga: false, calt: false, dlig: false },
});

const W = 842;
const H = 595;
const page = doc.addPage([W, H]);

page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(1, 1, 1) });
page.drawRectangle({
  x: 24,
  y: 24,
  width: W - 48,
  height: H - 48,
  borderColor: rgb(0.031, 0.031, 0.031),
  borderWidth: 1.5,
});
page.drawRectangle({
  x: 34,
  y: 34,
  width: W - 68,
  height: H - 68,
  borderColor: rgb(0.847, 0.847, 0.847),
  borderWidth: 0.75,
});
page.drawRectangle({
  x: 34,
  y: H - 42,
  width: W - 68,
  height: 8,
  color: rgb(0.031, 0.031, 0.031),
});

page.drawText('SERTA // VERIFIED DIGITAL CERTIFICATE', {
  x: 56,
  y: H - 72,
  size: 8.5,
  font: fMono,
  color: rgb(0.353, 0.353, 0.353),
});

const title = 'SERTIFIKAT PENGHARGAAN';
page.drawText(title, {
  x: (W - fBold.widthOfTextAtSize(title, 22)) / 2,
  y: H - 135,
  size: 22,
  font: fBold,
  color: rgb(0.031, 0.031, 0.031),
});

const sub = 'Diberikan dengan hormat kepada:';
page.drawText(sub, {
  x: (W - fReg.widthOfTextAtSize(sub, 12)) / 2,
  y: H - 172,
  size: 12,
  font: fReg,
  color: rgb(0.353, 0.353, 0.353),
});

page.drawLine({
  start: { x: W * 0.16, y: H - 295 },
  end: { x: W * 0.84, y: H - 295 },
  thickness: 0.8,
  color: rgb(0.847, 0.847, 0.847),
});

const desc1 = 'Atas partisipasi aktif dalam kegiatan';
page.drawText(desc1, {
  x: (W - fReg.widthOfTextAtSize(desc1, 11)) / 2,
  y: H - 375,
  size: 11,
  font: fReg,
  color: rgb(0.353, 0.353, 0.353),
});
page.drawText(EVENT_NAME, {
  x: (W - fBold.widthOfTextAtSize(EVENT_NAME, 14)) / 2,
  y: H - 398,
  size: 14,
  font: fBold,
  color: rgb(0.031, 0.031, 0.031),
});
const orgLine = `${ORGANIZER}  •  20 Desember 2026`;
page.drawText(orgLine, {
  x: (W - fReg.widthOfTextAtSize(orgLine, 10)) / 2,
  y: H - 418,
  size: 10,
  font: fReg,
  color: rgb(0.353, 0.353, 0.353),
});

page.drawLine({
  start: { x: 68, y: 116 },
  end: { x: 240, y: 116 },
  thickness: 0.75,
  color: rgb(0.031, 0.031, 0.031),
});
page.drawText('Ketua Penyelenggara', {
  x: 68,
  y: 100,
  size: 9.5,
  font: fBold,
  color: rgb(0.031, 0.031, 0.031),
});

page.drawText('Pindai QR untuk verifikasi', {
  x: W * 0.815 - 6,
  y: 74,
  size: 7.5,
  font: fMono,
  color: rgb(0.353, 0.353, 0.353),
});

const pdfBytes = await doc.save();
fs.writeFileSync('public/samples/sample-template.pdf', pdfBytes);
fs.writeFileSync('public/samples/sample-template.png', createSamplePng(1684, 1190));

console.log('Generated demo assets:', {
  pdfBytes: pdfBytes.length,
  pngBytes: fs.statSync('public/samples/sample-template.png').size,
  participants: participants.length,
  hashes: hashes.length,
});
