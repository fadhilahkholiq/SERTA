# SERTA — Sertifikat Elektronik Ringkas, Terverifikasi, Aman

Generator sertifikat massal (PDF vektor & PNG) serta sistem verifikasi kode QR anti-pemalsuan yang berjalan **100% di browser (client-side)** tanpa server maupun penyimpanan data pribadi peserta.

- [Galeri Screenshot](SCREENSHOTS.md)
- [Alur Kerja](#cara-penggunaan--alur-kerja)
- [Instalasi Lokal](#menjalankan-secara-lokal)
- [Deploy Cloudflare Pages](#deploy-ke-cloudflare-pages)

### Halaman Utama (`/`)

<kbd><img src="docs/screenshots/01-beranda-hero.png" alt="" /></kbd>

### Studio Pembuatan Sertifikat (`/studio`)

<kbd><img src="docs/screenshots/07-studio-autoshrink-dan-qr.png" alt="" /></kbd>

### Verifikasi Keaslian QR (`/verify`)

<kbd><img src="docs/screenshots/09-verifikasi-terverifikasi-asli.png" alt="" /></kbd>

---

## Ringkasan Fitur

- **100% Client-Side & Privasi Terjaga (Zero-PII):** Seluruh pemrosesan template, daftar nama peserta, pembuatan PDF/PNG, hashing kriptografis, hingga pengemasan ZIP berjalan langsung di browser perangkat pengguna.
- **Dukungan Template PDF Vektor & Gambar (`PNG`/`JPG`):**
  - Desain `.pdf` mempertahankan ketajaman vektor dan menghasilkan teks sertifikat yang dapat diseleksi dengan subsetting font (`pdf-lib` + `@pdf-lib/fontkit`).
  - Desain `.png`/`.jpg` dirender ke gambar resolusi tinggi lewat `OffscreenCanvas` (dengan fallback main-thread bila diperlukan).
- **Web Worker Anti-Freeze:** Proses batch ribuan sertifikat, perhitungan hash `SHA-256`, dan pengarsipan ZIP (`fflate`) berjalan di dalam `Web Worker` (`src/workers/render.worker.ts`) per chunk sehingga UI tetap responsif.
- **Tata Letak Presisi & Auto-Shrink Tipografi:**
  - Sistem koordinat ternormalisasi (`0.0`–`1.0`) menyelaraskan pratinjau kanvas dengan hasil ekspor PDF maupun PNG secara konsisten.
  - Fitur **Cek Nama Terpanjang** otomatis menguji dan mengecilkan ukuran font agar nama bergelar panjang tetap muat di dalam batas lebar (`maxWidth`).
  - Mendukung unggah font kustom (`.ttf`/`.otf`) serta layer gambar tanda tangan/stempel PNG transparan.
- **Mode Ekspor Fleksibel:**
  - **Satuan:** Unduh langsung 1 file `.pdf` atau `.png` tanpa pembungkus ZIP.
  - **Sebagian / Terpilih:** Ekspor baris yang dicentang atau disaring.
  - **Massal:** Unduh semua dalam arsip `.zip` (beserta `manifest.json`) atau satu dokumen **PDF Gabungan** multi-halaman.
  - **Simpan & Muat Proyek (`.serta.json`)** serta **Mode Revisi** (mengimpor `manifest.json` lama dengan `salt` terkunci untuk menambah atau mencabut sertifikat).
- **Verifikasi QR Tanpa Server Database:**
  - Setiap sertifikat memuat QR menuju `/verify` dengan payload ringkas dan digest `SHA-256` (`v1|certId|name|role|salt`).
  - File `manifest.json` hanya berisi metadata acara, `salt`, dan daftar hash **tanpa nama atau email peserta**.
  - Mendukung verifikasi otomatis via `/registry/<slug>.json`, URL manifest HTTPS eksternal, unggah file `manifest.json` lokal (offline), serta pemindaian kamera langsung (`jsqr`).

---

## Rute Aplikasi

| Rute | Deskripsi |
| :--- | :--- |
| `/` | Halaman utama dengan Mini-Studio interaktif, ringkasan fitur, alur kerja, dan navigasi |
| `/studio` | Ruang kerja utama untuk unggah template, impor CSV, atur tata letak, pratinjau, dan ekspor |
| `/demo` | Sandbox demo instan dengan template PDF vektor, 20 peserta contoh, dan manifest publik `demo-2026` |
| `/verify` | Halaman verifikasi keaslian sertifikat via tautan QR, kamera, atau file `manifest.json` offline |
| `/panduan` | Halaman panduan penggunaan lengkap dengan pemutar video demo berbab dan galeri 6 langkah |

Lihat tangkapan layar lengkap seluruh fitur di **[SCREENSHOTS.md](SCREENSHOTS.md)**.

---

## Tech Stack

- **Framework & Build:** React 18, TypeScript, Vite 6, Tailwind CSS
- **Routing & State:** React Router v7, Zustand
- **Mesin PDF & Gambar:** `pdfjs-dist` (pratinjau PDF lokal), `pdf-lib` + `@pdf-lib/fontkit` (ekspor PDF vektor), `OffscreenCanvas`
- **Data, ZIP, & QR:** `papaparse` (CSV `,`/`;` + UTF-8 BOM), `fflate` (ZIP), `qrcode`, `jsqr`
- **Kriptografi & UI:** Web Crypto API (`SHA-256`), `lucide-react`, `@fontsource/inter`, `@fontsource/jetbrains-mono`
- **Pengujian:** Vitest

---

## Menjalankan Secara Lokal

### Prasyarat
- **Node.js** versi 18 atau lebih baru (disarankan v20/v22)
- **npm**

### Langkah Instalasi

```bash
git clone https://github.com/fadhilahkholiq/SERTA.git
cd SERTA
npm install
npm run dev
```

Aplikasi akan berjalan secara lokal pada `http://localhost:5173`.

### Skrip yang Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Vite |
| `npm run build` | Memeriksa tipe TypeScript (`tsc -b`) dan memaketkan build produksi ke `dist/` |
| `npm run preview` | Menjalankan pratinjau hasil build produksi secara lokal |
| `npm test` | Menjalankan seluruh pengujian unit & integrasi Vitest sekali jalan |
| `npm run test:watch` | Menjalankan Vitest dalam mode pantau interaktif |

---

## Cara Penggunaan & Alur Kerja

1. **Siapkan Desain Sertifikat Kosong:** Buat desain sertifikat dalam format `.pdf`, `.png`, atau `.jpg` dengan area kosong untuk nama peserta, peran, tanda tangan opsional, dan kode QR.
2. **Siapkan Daftar Peserta (`.csv`):** Ekspor data peserta dari Excel atau Google Sheets ke format CSV (mendukung pemisah `,` maupun `;`):
   ```csv
   cert_id,nama,peran
   DEMO-001,Rina Kusuma,Peserta
   DEMO-002,"Dr. apt. Siti Rahmawati Kusumaningrum, S.Farm., M.Biomed.",Narasumber
   ```
3. **Atur Posisi di `/studio`:** Unggah template dan CSV, atur posisi kotak teks/QR langsung di kanvas, uji penyesuaian otomatis dengan **Cek Nama Terpanjang**, lalu aktifkan **Pratinjau QR Asli**.
4. **Ekspor Sertifikat & `manifest.json`:** Klik **Generate Semua** untuk mengunduh arsip ZIP sertifikat beserta file `manifest.json`.
5. **Aktifkan Verifikasi QR:** Unggah file `manifest.json` ke folder statis `/registry/<slug>.json` pada situs Anda (atau ke URL HTTPS statis mana pun jika menggunakan tautan manifest eksternal).

---

## Deploy ke Cloudflare Pages

SERTA dirancang sebagai aplikasi statis 100% dan siap di-deploy ke **Cloudflare Pages** tanpa konfigurasi server tambahan:

1. Hubungkan repositori ini di dashboard **Cloudflare Pages**.
2. Gunakan pengaturan build berikut:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. File [`public/_redirects`](public/_redirects) menangani fallback rute SPA (`/studio`, `/demo`, `/verify`, `/panduan`), sedangkan [`public/_headers`](public/_headers) mengatur header keamanan (`X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`) dan cache statis.

---

## Struktur Proyek

```text
SERTA/
├── docs/
│   └── screenshots/          # Dokumentasi tangkapan layar fitur (dipakai README & SCREENSHOTS.md)
├── public/
│   ├── fonts/                # Font preset lokal (.ttf) untuk render PDF & Canvas offline
│   ├── guide/                # Video demo MP4 dan gambar panduan untuk halaman /panduan
│   ├── registry/             # Registri manifest publik statis (termasuk demo-2026.json)
│   ├── samples/              # Aset contoh untuk /demo (PDF, PNG, CSV, .serta.json)
│   ├── _headers              # Aturan header keamanan & cache Cloudflare Pages
│   ├── _redirects            # Aturan fallback SPA Cloudflare Pages
│   ├── robots.txt            # Konfigurasi perayapan mesin pencari
│   └── sitemap.xml           # Peta situs statis untuk rute publik
├── scripts/
│   ├── generate-brand-assets.mjs
│   └── generate-demo-assets.mjs
├── src/
│   ├── components/           # Komponen UI (home, layout, studio, verify, ui)
│   ├── lib/                  # Mesin murni (pdfEngine, canvasEngine, crypto, csvParser, dll.) & __tests__
│   ├── pages/                # Halaman rute (HomePage, StudioPage, DemoPage, VerifyPage, GuidePage)
│   ├── store/                # State management Zustand (useStudioStore.ts)
│   ├── styles/               # Token desain CSS (tokens.css)
│   ├── types/                # Kontrak tipe TypeScript
│   └── workers/              # Web Worker pemrosesan batch & ZIP (render.worker.ts)
├── SCREENSHOTS.md            # Galeri screenshot lengkap seluruh fitur
├── package.json
└── vite.config.ts
```
