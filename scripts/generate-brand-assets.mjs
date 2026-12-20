import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

fs.mkdirSync('public', { recursive: true });

// 1. SERTA Logo / Favicon Vector SVG (32x32)
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none">
  <rect width="32" height="32" rx="7" fill="#080808"/>
  <rect x="6" y="7.5" width="20" height="17" rx="2.5" stroke="#ffffff" stroke-width="2.25"/>
  <path d="M11.5 16.3L14.6 19.3L20.5 13.2" stroke="#00d722" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

fs.writeFileSync('public/logo.svg', logoSvg, 'utf8');
fs.writeFileSync('public/favicon.svg', logoSvg, 'utf8');

// 2. Render PNG favicons (32x32 and 180x180 Apple Touch Icon)
const favicon32 = new Resvg(logoSvg, {
  fitTo: { mode: 'width', value: 32 },
}).render();
fs.writeFileSync('public/favicon-32x32.png', favicon32.asPng());

const appleIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180" fill="none">
  <rect width="180" height="180" fill="#080808"/>
  <rect x="34" y="42" width="112" height="96" rx="14" stroke="#ffffff" stroke-width="12"/>
  <path d="M65 92L82 108.5L115 74" stroke="#00d722" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
const apple180 = new Resvg(appleIconSvg, {
  fitTo: { mode: 'width', value: 180 },
}).render();
fs.writeFileSync('public/apple-touch-icon.png', apple180.asPng());

// 3. Build 1200x630 Open Graph Image (Swiss-Editorial Split Showcase)
const dotGridCircles = [];
for (let y = 24; y < 610; y += 20) {
  for (let x = 670; x < 1180; x += 20) {
    dotGridCircles.push(`<circle cx="${x}" cy="${y}" r="1.1" fill="#c8c8c8"/>`);
  }
}

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" fill="none">
  <!-- Base Canvas -->
  <rect width="1200" height="630" fill="#ffffff"/>
  <!-- Right Stage -->
  <rect x="640" y="0" width="560" height="630" fill="#ebebeb"/>
  <line x1="640" y1="0" x2="640" y2="630" stroke="#d8d8d8" stroke-width="2"/>
  ${dotGridCircles.join('\n  ')}

  <!-- Left Column: Brand + Headline + Pills -->
  <g transform="translate(64, 68)">
    <!-- Logo Mark + Wordmark -->
    <rect width="40" height="40" rx="8.5" fill="#080808"/>
    <rect x="7.5" y="9.5" width="25" height="21" rx="3" stroke="#ffffff" stroke-width="2.75"/>
    <path d="M14.4 20.4L18.2 24.1L25.6 16.5" stroke="#00d722" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

    <text x="54" y="29" font-family="Inter" font-size="26" font-weight="600" fill="#080808" letter-spacing="-0.5">SERTA</text>
  </g>

  <!-- Headline -->
  <text x="64" y="182" font-family="Inter" font-size="44" font-weight="600" fill="#080808" letter-spacing="-0.8">Buat Ribuan Sertifikat</text>
  <text x="64" y="236" font-family="Inter" font-size="44" font-weight="600" fill="#080808" letter-spacing="-0.8">&amp; Verifikasi QR</text>
  <text x="64" y="290" font-family="Inter" font-size="44" font-weight="600" fill="#080808" letter-spacing="-0.8">Langsung dari Browser</text>

  <!-- Subtitle -->
  <text x="64" y="348" font-family="Inter" font-size="20" font-weight="400" fill="#363636">Unggah desain PDF atau gambar serta daftar nama</text>
  <text x="64" y="378" font-family="Inter" font-size="20" font-weight="400" fill="#363636">peserta Excel/CSV. Cepat, rapi, dan tetap privat.</text>

  <!-- Bottom Feature Chips -->
  <g transform="translate(64, 444)">
    <rect x="0" y="0" width="154" height="44" rx="4" fill="#080808"/>
    <text x="20" y="28" font-family="Inter" font-size="16" font-weight="600" fill="#ffffff">Buka Studio →</text>

    <rect x="168" y="0" width="144" height="44" rx="4" fill="#f5f5f5" stroke="#d8d8d8" stroke-width="1.5"/>
    <text x="190" y="28" font-family="Inter" font-size="15" font-weight="600" fill="#080808">PDF &amp; PNG</text>

    <rect x="326" y="0" width="168" height="44" rx="4" fill="#f5f5f5" stroke="#d8d8d8" stroke-width="1.5"/>
    <text x="348" y="28" font-family="Inter" font-size="15" font-weight="600" fill="#080808">Verifikasi QR</text>
  </g>

  <text x="64" y="564" font-family="JetBrains Mono" font-size="13" font-weight="400" fill="#5a5a5a">serta.pages.dev · Buat &amp; Verifikasi Sertifikat Elektronik</text>

  <!-- Right Column: Framed Mini-Studio Window -->
  <g transform="translate(684, 96)">
    <!-- Shadow & Window Card -->
    <rect x="4" y="10" width="472" height="436" rx="8" fill="#080808" fill-opacity="0.08"/>
    <rect x="0" y="0" width="472" height="436" rx="8" fill="#ffffff" stroke="#d8d8d8" stroke-width="1.5"/>
    <!-- Window Chrome -->
    <line x1="0" y1="44" x2="472" y2="44" stroke="#d8d8d8" stroke-width="1.5"/>
    <circle cx="22" cy="22" r="4" fill="#d8d8d8"/>
    <circle cx="36" cy="22" r="4" fill="#d8d8d8"/>
    <circle cx="50" cy="22" r="4" fill="#d8d8d8"/>
    <text x="70" y="27" font-family="JetBrains Mono" font-size="12" fill="#5a5a5a">PRATINJAU LANGSUNG</text>
    <rect x="356" y="11" width="96" height="22" rx="3" fill="#f5f5f5" stroke="#d8d8d8" stroke-width="1"/>
    <text x="404" y="26" text-anchor="middle" font-family="Inter" font-size="11" font-weight="600" fill="#146ef5">Siap Cetak</text>

    <!-- Certificate Artboard Inside Window -->
    <rect x="26" y="72" width="420" height="298" fill="#ffffff" stroke="#d8d8d8" stroke-width="1.5"/>
    <rect x="38" y="84" width="396" height="274" fill="#ffffff" stroke="#ebebeb" stroke-width="1"/>
    <rect x="38" y="84" width="396" height="5" fill="#080808"/>

    <text x="236" y="120" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="#898989">SERTIFIKAT ELEKTRONIK RESMI</text>
    <text x="236" y="144" text-anchor="middle" font-family="Inter" font-size="16" font-weight="600" fill="#080808">SERTIFIKAT PENGHARGAAN</text>
    <text x="236" y="164" text-anchor="middle" font-family="Inter" font-size="11" fill="#5a5a5a">Diberikan dengan hormat kepada:</text>

    <!-- Orange Auto-shrink Pill -->
    <rect x="130" y="178" width="212" height="22" rx="3" fill="#ffffff" stroke="#d8d8d8" stroke-width="1"/>
    <text x="236" y="193" text-anchor="middle" font-family="Inter" font-size="11" font-weight="600" fill="#ff6b00">Ukuran teks otomatis menyesuaikan</text>

    <!-- Blue Selection Box & Handles -->
    <rect x="74" y="208" width="324" height="36" fill="none" stroke="#146ef5" stroke-width="1.5"/>
    <rect x="70" y="204" width="8" height="8" fill="#ffffff" stroke="#146ef5" stroke-width="1.5"/>
    <rect x="394" y="204" width="8" height="8" fill="#ffffff" stroke="#146ef5" stroke-width="1.5"/>
    <rect x="70" y="240" width="8" height="8" fill="#ffffff" stroke="#146ef5" stroke-width="1.5"/>
    <rect x="394" y="240" width="8" height="8" fill="#ffffff" stroke="#146ef5" stroke-width="1.5"/>
    <text x="236" y="232" text-anchor="middle" font-family="Inter" font-size="14" font-weight="600" fill="#080808">Prof. Dr. Ir. Hendrawan Kusumawardhana</text>

    <line x1="112" y1="258" x2="360" y2="258" stroke="#d8d8d8" stroke-width="1"/>
    <text x="236" y="276" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="#363636">PESERTA WORKSHOP KOMUNITAS</text>

    <!-- Signature & Verified Badge + QR -->
    <line x1="60" y1="326" x2="152" y2="326" stroke="#080808" stroke-width="1.2"/>
    <text x="60" y="340" font-family="Inter" font-size="10" font-weight="600" fill="#080808">Ketua Penyelenggara</text>

    <rect x="218" y="318" width="136" height="24" rx="4" fill="#00d722"/>
    <text x="286" y="334" text-anchor="middle" font-family="Inter" font-size="10.5" font-weight="600" fill="#080808">✓ TERVERIFIKASI ASLI</text>

    <!-- Stylized Crisp QR Block -->
    <rect x="366" y="294" width="52" height="52" fill="#ffffff" stroke="#d8d8d8" stroke-width="1"/>
    <rect x="371" y="299" width="12" height="12" fill="none" stroke="#080808" stroke-width="2.5"/>
    <rect x="375" y="303" width="4" height="4" fill="#080808"/>
    <rect x="401" y="299" width="12" height="12" fill="none" stroke="#080808" stroke-width="2.5"/>
    <rect x="405" y="303" width="4" height="4" fill="#080808"/>
    <rect x="371" y="329" width="12" height="12" fill="none" stroke="#080808" stroke-width="2.5"/>
    <rect x="375" y="333" width="4" height="4" fill="#080808"/>
    <rect x="388" y="304" width="6" height="6" fill="#080808"/>
    <rect x="388" y="315" width="8" height="8" fill="#080808"/>
    <rect x="401" y="317" width="6" height="6" fill="#080808"/>
    <rect x="392" y="329" width="8" height="6" fill="#080808"/>
    <rect x="404" y="329" width="9" height="9" fill="#080808"/>

    <!-- Window Bottom Strip -->
    <line x1="0" y1="392" x2="472" y2="392" stroke="#d8d8d8" stroke-width="1"/>
    <text x="26" y="418" font-family="Inter" font-size="12" fill="#5a5a5a">Rina Kusuma · Bagus Prasetyo · Prof. Dr. Ir. Hendrawan...</text>
  </g>
</svg>`;

const ogPng = new Resvg(ogSvg, {
  fitTo: { mode: 'width', value: 1200 },
  font: {
    fontFiles: [
      'public/fonts/Inter-Regular.ttf',
      'public/fonts/Inter-SemiBold.ttf',
      'public/fonts/JetBrainsMono-Regular.ttf',
    ],
    loadSystemFonts: false,
    defaultFontFamily: 'Inter',
  },
}).render();

fs.writeFileSync('public/og-image.png', ogPng.asPng());
console.log('Generated brand assets:', {
  logoSvg: fs.statSync('public/logo.svg').size,
  faviconSvg: fs.statSync('public/favicon.svg').size,
  favicon32Png: fs.statSync('public/favicon-32x32.png').size,
  appleTouchPng: fs.statSync('public/apple-touch-icon.png').size,
  ogImagePng: fs.statSync('public/og-image.png').size,
});
