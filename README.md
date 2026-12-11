# Praktek Dokter Andar — QR Code Tanda Tangan Digital

Aplikasi web modern & profesional untuk membuat dan memverifikasi **QR Code Tanda Tangan Digital & Cap Resmi** bagi:

- **Dokter:** dr. Andar Jimmy Pintabar, M.A.P
- **SIP:** 503/130/SIPD/DPMPTSP/2022
- **Lokasi Praktek:** Apotek Agung, Jl. Lintas Melawi, Sintang, Kalimantan Barat
- **Tautan Resmi:** [https://praktek-dokter-andar.pages.dev](https://praktek-dokter-andar.pages.dev)
- **Tautan Tanda Tangan Langsung (`/ttd`):** [https://praktek-dokter-andar.pages.dev/ttd](https://praktek-dokter-andar.pages.dev/ttd)

## Fitur Utama

1. **Generator QR Code Tanda Tangan Digital**
   - **Mode Dokumen Spesifik** (Surat Keterangan Sehat, Surat Keterangan Sakit, Resep Dokter, Surat Rujukan, Resume Medis, dll.) dengan kode verifikasi unik (mis. `PDA-2612-XXXXX`) dan sidik jari kriptografis SHA-256.
   - **Mode QR Tanda Tangan Cepat (`/ttd`)** yang langsung menampilkan tanda tangan, cap resmi, dan identitas dokter secara permanen.
   - 3 pilihan bingkai QR siap pakai: **Bingkai Profesional**, **QR Polos HD**, dan **Kartu TTD + QR Siap Tempel** (format PNG HD & SVG Vektor).
2. **Halaman Tampilan Scan QR (`/v/:kode` & `/ttd`)**
   - Menampilkan badge verifikasi sah, **Tanda Tangan Digital**, **Cap / Stempel Resmi Praktek**, **Nama Lengkap & Gelar**, lokasi praktek dengan tombol **Google Maps**, detail dokumen, serta tombol **Cetak / Simpan PDF**.
3. **Studio Kustomisasi Tanda Tangan & Cap**
   - Pilih tanda tangan **Kaligrafi**, **Gambar Langsung (Signature Pad)** dengan jari/stylus/mouse, atau **Upload Foto/PNG** (dengan fitur otomatis hapus background kertas putih).
   - 3 model cap resmi (Bulat Klasik Dokter, Oval Klinik, Persegi Panjang Modern) + pilihan warna tinta stempel + pengaturan SIP/STR & jadwal praktek.
   - Tersimpan di **Cloudflare D1** dengan proteksi **PIN Dokter** (default awal: `123456`, dapat diganti langsung di aplikasi).
4. **Riwayat & Kontrol Keabsahan Dokumen**
   - Melacak jumlah scan setiap dokumen serta fitur **Cabut / Aktifkan Kembali** keabsahan dokumen kapan saja.

## Arsitektur Teknis

- **Hosting & Edge API:** Cloudflare Pages + Pages Advanced Mode Worker (`public/_worker.js`)
- **Database:** Cloudflare D1 (`praktek-dokter-andar-db`, wilayah APAC)
- **Frontend:** Vanilla HTML5, CSS3 Modern, SVG Stamp Renderer, & Canvas HD QR Generator (tanpa ketergantungan CDN eksternal untuk QR)

## Struktur Proyek

```text
praktek-dokter-andar/
├── public/
│   ├── _worker.js          # Cloudflare Pages Edge Worker (REST API + SSR Verifikasi)
│   ├── index.html          # Dashboard & Generator QR Code
│   ├── verify.html         # Halaman Tampilan Hasil Scan QR (TTD + Cap + Nama)
│   ├── favicon.svg         # Ikon aplikasi
│   ├── manifest.json       # PWA Manifest
│   ├── css/styles.css      # Desain UI modern profesional
│   └── js/
│       ├── app.js          # Logika generator QR, signature pad, & riwayat
│       ├── stamp.js        # Renderer SVG Cap Resmi & Tanda Tangan
│       └── qrcode.min.js   # Pustaka QR lokal
├── schema.sql              # Skema database Cloudflare D1
├── wrangler.jsonc          # Konfigurasi Cloudflare Pages & D1
└── .github/workflows/deploy.yml
```
