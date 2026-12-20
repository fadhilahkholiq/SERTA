# Galeri Screenshot Fitur SERTA

Dokumen ini memuat tangkapan layar terbaru dari seluruh fitur utama **SERTA** (*Sertifikat Elektronik Ringkas, Terverifikasi, Aman*) pada resolusi desktop `1280×800`.

---

## Daftar Fitur yang Ditampilkan

1. [Halaman Utama (`/`)](#1-halaman-utama-)
2. [Mode Demo Instan (`/demo`)](#2-mode-demo-instan-demo)
3. [Studio Pembuatan Sertifikat (`/studio`)](#3-studio-pembuatan-sertifikat-studio)
4. [Verifikasi Keaslian QR (`/verify`)](#4-verifikasi-keaslian-qr-verify)
5. [Halaman Panduan & Video Demo (`/panduan`)](#5-halaman-panduan--video-demo-panduan)

---

## 1. Halaman Utama (`/`)

### Hero & Mini-Studio Interaktif
Menampilkan headline utama, akses cepat ke Studio/Demo/Verifikasi, ringkasan keunggulan, serta mini-studio interaktif di sebelah kanan untuk menguji penyesuaian nama panjang secara langsung.

<kbd><img src="docs/screenshots/01-beranda-hero.png" alt="" /></kbd>

### Bento Grid Fitur Utama
Menjelaskan kemampuan inti SERTA: dukungan desain PDF/PNG/JPG, pemrosesan ratusan sertifikat di latar belakang (Web Worker), pilihan unduh satuan/sebagian/ZIP/gabung PDF, serta verifikasi QR tanpa menyimpan data pribadi di server.

<kbd><img src="docs/screenshots/02-beranda-fitur-bento.png" alt="" /></kbd>

### Alur Kerja 3 Langkah, CTA Penutup, dan Footer
Ringkasan alur kerja tiga tahap (`Unggah` → `Atur Posisi` → `Unduh & Bagikan`), banner ajakan membuka Demo/Studio, serta footer rata tengah dengan logo SERTA, navigasi halaman, dan tautan GitHub.

<kbd><img src="docs/screenshots/03-beranda-alur-dan-footer.png" alt="" /></kbd>

---

## 2. Mode Demo Instan (`/demo`)

Memuat otomatis template sertifikat PDF vektor, 20 data peserta contoh, tanda tangan, serta pengaturan layer teks/QR yang terhubung dengan manifest publik `demo-2026` sehingga pengguna dapat langsung menguji proses ekspor hingga verifikasi dalam satu klik.

<kbd><img src="docs/screenshots/04-demo-instan.png" alt="" /></kbd>

---

## 3. Studio Pembuatan Sertifikat (`/studio`)

### Tampilan Awal Studio
Ruang kerja tiga panel: panel kiri untuk mengunggah template, CSV, proyek `.serta.json`, atau mode revisi; kanvas tengah dengan stage dot-grid; serta inspektor kanan untuk layer teks, tanda tangan PNG, QR, dan kontrol ekspor.

<kbd><img src="docs/screenshots/05-studio-awal.png" alt="" /></kbd>

### Unggah Template PDF & Daftar Peserta CSV
Setelah file desain sertifikat dan CSV diunggah, tab **Peserta** menampilkan tabel data lengkap dengan fitur pencarian, filter peran, kotak centang seleksi, pratinjau per baris, dan unduh satuan (1 file langsung).

<kbd><img src="docs/screenshots/06-studio-template-dan-peserta.png" alt="" /></kbd>

### Uji Nama Terpanjang (Auto-Shrink) & Pratinjau QR Asli
Tombol **Cek Nama Terpanjang** langsung memilih peserta dengan nama terpanjang dan mengecilkan ukuran huruf otomatis (`Auto-shrink: 37pt → 23pt`) agar tetap muat di dalam batas lebar, disertai **Pratinjau QR Asli** untuk memastikan keterbacaan kode QR.

<kbd><img src="docs/screenshots/07-studio-autoshrink-dan-qr.png" alt="" /></kbd>

### Ekspor Massal Web Worker (ZIP + `manifest.json`)
Proses pembuatan seluruh sertifikat dijalankan di Web Worker tanpa membuat browser membeku. Setelah selesai, pengguna dapat mengunduh arsip `.zip` berisi seluruh sertifikat beserta file `manifest.json` berisi hash SHA-256 tanpa PII.

<kbd><img src="docs/screenshots/08-studio-ekspor-selesai.png" alt="" /></kbd>

---

## 4. Verifikasi Keaslian QR (`/verify`)

### Sertifikat Terverifikasi Asli & Bukti Hash SHA-256
Ketika tautan QR dipindai atau dibuka, halaman `/verify` mencocokkan payload sertifikat terhadap manifest statis dan menampilkan status **TERVERIFIKASI ASLI** beserta panel rincian bukti hash SHA-256.

<kbd><img src="docs/screenshots/09-verifikasi-terverifikasi-asli.png" alt="" /></kbd>

### Deteksi Perubahan Data / Pemalsuan (`TIDAK VALID`)
Jika satu karakter saja pada nama atau parameter sertifikat diubah, perhitungan hash tidak lagi cocok dengan manifest dan sistem langsung menolaknya dengan status **TIDAK VALID**.

<kbd><img src="docs/screenshots/10-verifikasi-tidak-valid.png" alt="" /></kbd>

---

## 5. Halaman Panduan & Video Demo (`/panduan`)

Halaman panduan khusus yang menyatukan video demo alur lengkap beserta tombol lompat bab waktu, 6 langkah panduan visual dengan lightbox zoom, dan daftar persiapan praktis bagi panitia acara.

<kbd><img src="docs/screenshots/11-panduan-dan-video-demo.png" alt="" /></kbd>
