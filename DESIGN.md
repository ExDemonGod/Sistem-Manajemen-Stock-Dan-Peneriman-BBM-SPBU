# DESIGN.md — Sistem Informasi Manajemen Stok & Penerimaan BBM SPBU (v1.1)

> Clinical blueprint on frosted paper — antarmuka monokromatik bergaya *shadcn/ui* untuk operasional SPBU yang jelas, cepat dipindai, dan bebas distraksi visual.

**Theme:** Light  
**Status:** Diselaraskan dengan PRD v1.1 & prototipe terpisah (`index.html`, `styles.css`, `script.js`)

---

## 1. Prinsip Desain & Identitas Visual

1. **Achromatic by default:** Warna utama sistem hanya hitam (`#0a0a0a`), putih (`#ffffff`), dan abu-abu netral (`#f5f5f5` / `#fafafa` / `#e5e5e5`). Warna merah (`#e7000b`) dicadangkan **eksklusif** untuk status kritis, error, penolakan dokumen, pembatalan (*void*), atau hutang jatuh tempo.
2. **Hierarki melalui radius:** Komponen interaktif (tombol, input, select, badge, tab, nav item) menggunakan radius `18px` (kapsul/pill), sementara kontainer kartu dan modal menggunakan radius `24px`.
3. **Elevasi tipis (whisper-quiet):** Kartu mengandalkan garis tepi tipis `1px solid #e5e5e5` dan bayangan halus, tanpa gradasi atau bayangan berwarna.
4. **Penamaan kontekstual SPBU (bukan Branch Manager):**
   * Dashboard Pemilik → **`Panel Pemilik SPBU`** *(Ringkasan stok tangki, penjualan, hutang, dan persetujuan aktif)*
   * Manajemen Pengguna → **`Kelola Akun Staf`** *(soft disable tanpa menghapus riwayat audit)*
   * Badge otorisasi → **`Akses Khusus Pemilik`**
5. **Kejelasan angka operasional:** Seluruh data Liter, Rupiah, angka meter pompa, dan nomor dokumen wajib memakai `font-variant-numeric: tabular-nums` (class `.tabular`).

---

## 2. Design Tokens — Warna (`styles.css`)

| Nama | Nilai Hex | CSS Variable | Peran di Sistem |
| :--- | :--- | :--- | :--- |
| Canvas | `#f5f5f5` | `--color-canvas` | Latar belakang halaman, fill tombol sekunder, fill input saat istirahat |
| Paper | `#ffffff` | `--color-paper` | Permukaan kartu, modal, topbar, halaman cetak |
| Surface Alt | `#fafafa` | `--color-surface-alt` | Latar sidebar navigasi, baris hover tabel, teks tombol utama |
| Ink | `#0a0a0a` | `--color-ink` | Teks utama, heading, latar tombol primary, state aktif sidebar |
| Ink Soft | `#171717` | `--color-ink-soft` | Hover tombol primary, badge solid |
| Mid Gray | `#737373` | `--color-mid-gray` | Teks sekunder, label uppercase, placeholder, metadata |
| Hairline | `#e5e5e5` | `--color-hairline` | Border kartu, divider tabel, outline button, outline badge |
| Ember | `#e7000b` | `--color-ember` | Error, aksi destruktif, stok kritis, selisih minus, status `Ditolak` / `Jatuh Tempo` / `Dibatalkan` |
| Ember Bg | `#fef2f2` | `--color-ember-bg` | Latar alert error & badge bahaya |
| Ember Border | `#fecaca` | `--color-ember-border` | Border alert error, tombol destruktif, badge bahaya |

---

## 3. Design Tokens — Tipografi

* **Font Utama:** `'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (`--font-sans`)
* **Bobot:** `400` (regular), `500` (medium), `600` (semibold)
* **Angka Operasional:** `font-variant-numeric: tabular-nums` pada seluruh nilai volume (`L`), nominal (`Rp`), angka meter pompa, dan nomor dokumen.

| Role / Class | Ukuran | Weight | Line Height | Letter Spacing | Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--text-caption` / `.caption-label` | `12px` | `500` | `1.33` | `0.05em` (uppercase) | Label KPI card, header grup |
| `--text-body` | `14px` | `400` | `1.43` | — | Teks isi, input, form |
| Table / Nav / Button | `13px` | `500` | — | — | Baris tabel, menu sidebar, tombol |
| `--text-subheading` | `18px` | `600` | `1.56` | — | Judul bagian sekunder |
| `--text-heading-sm` / `.page-title` | `24px` | `600` | `1.30` | `-0.025em` | Judul halaman |
| `--text-heading` / `.stat-value--sm` | `30px` | `600` | `1.20` | `-0.025em` | Angka KPI utama pada kartu |
| `--text-heading-lg` / `.stat-value` | `36px` | `600` | `1.11` | `-0.025em` | Metrik besar (display KPI) |

---

## 4. Layout, Spacing & Elevation

| Properti | Nilai Token | Keterangan |
| :--- | :--- | :--- |
| Max Width Konten | `1280px` (`--max-width`) | Area konten utama di kanan sidebar |
| Lebar Sidebar | `260px` (`--sidebar-width`) | Fixed di desktop; slide-in drawer pada layar `<= 768px` |
| Tinggi Topbar | `64px` (`--topbar-height`) | Sticky di atas dengan breadcrumb, search trigger `⌘K`, dan role switcher |
| Padding Kartu | `20px` (`--card-padding`) | Standar seluruh `.card` (`.login-card`: `32px 28px`) |
| Radius Kecil | `6px` (`--radius-sm`) | Indikator keyboard (`kbd`) |
| Radius Nested | `10px` (`--radius-nested`) | Alert box, print sheet, logo kecil |
| Radius Kontrol | `18px` (`--radius-control`) | Button, input, select, badge, nav item, tab |
| Radius Kartu | `24px` (`--radius-card`) | Card, modal, login card, skeleton |
| Shadow Card | `0 0 0 1px rgba(23,23,23,.05), 0 1px 3px rgba(0,0,0,.08), 0 1px 2px -1px rgba(0,0,0,.06)` | Elevasi sangat tipis |
| Shadow Modal | `0 20px 50px rgba(0,0,0,.16)` | Modal & toast |

### Breakpoint Responsif
* **Desktop (`> 1024px`):** Grid 4 kolom, 3 kolom, dan 2 kolom normal.
* **Tablet (`<= 1024px`):** `.grid-4` dan `.grid-3` otomatis turun menjadi 2 kolom.
* **Mobile (`<= 768px`):** Sidebar menjadi drawer tersembunyi (buka lewat tombol `Menu`), seluruh grid menjadi 1 kolom, padding dipersempit ke `16px`.
* **Print (`@media print`):** Sidebar, topbar, dan footer modal disembunyikan otomatis untuk cetak **PO 3 Rangkap**, **BKK**, dan **Kartu Stok**.

---

## 5. Komponen Utama

1. **Buttons (`.btn`)** — tinggi `36px` (`.btn-sm`: `30px`), radius `18px`, font `13px/500`.
   * `.btn-primary`: `#0a0a0a` bg, `#fafafa` text (aksi utama: Masuk, Simpan, Setujui, Terbitkan PO, Bayar).
   * `.btn-secondary`: `#f5f5f5` bg, `#0a0a0a` text (aksi pendamping).
   * `.btn-outline`: transparan, border `1px solid #e5e5e5` (Cetak, Reset Sandi, Ekspor CSV).
   * `.btn-destructive`: transparan, teks `#e7000b`, border `#fecaca` (Tolak, Nonaktifkan, Void).
2. **Badges Status Dokumen & Akun (`.badge`)** — radius `18px`, font `12px/500`.
   * **Solid (`.badge-solid`):** `Disetujui`, `Selesai`, `Lunas`, `Aktif`, tangki `Aman`.
   * **Soft (`.badge-soft`):** `Menunggu Persetujuan`, `Menunggu Pengiriman`, `Sebagian Dibayar`, tangki `Mendekati Minimum`.
   * **Outline (`.badge-outline`):** `Belum Lunas`, `Draft`, `Nonaktif`, label `Akses Khusus Pemilik`.
   * **Danger (`.badge-danger`):** `Ditolak`, `Jatuh Tempo`, `Dibatalkan`, tangki `Kritis`.
3. **Tank Progress Bar (`.tank-bar`)** — tinggi `8px`, radius penuh:
   * `Aman`: fill `#0a0a0a`
   * `Mendekati Minimum` (`<= min`): fill `#737373`
   * `Kritis` (`<= 75% min`): fill `#e7000b`
4. **Inputs & Forms (`.input`, `.select`, `.textarea`)** — fill `#f5f5f5`, border transparan saat istirahat, berubah menjadi border `#0a0a0a` + fill `#ffffff` saat fokus.
5. **Status UI Wajib (Mode Demo di Sidebar):**
   * `Normal`: menampilkan seluruh data simulasi.
   * `Loading`: menampilkan skeleton shimmer (`.skeleton`).
   * `Empty`: menampilkan empty state informatif (`.empty-state`).
6. **Modal & Toast:** Dialog terpusat dengan backdrop gelap tipis (`rgba(10,10,10,0.35)`), tombol tutup jelas, serta toast notifikasi pojok kanan bawah.

---

## 6. Arsitektur 11 Layar & Hak Akses (RBAC)

| No | Layar di Prototipe | ID Halaman | Pengguna Utama | Komponen Kunci |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Login, Ganti Kata Sandi Awal & Pemulihan** | `#login-view` | Semua Peran | Form kredensial tunggal (tanpa login sosial/daftar mandiri), wajib ganti sandi awal, lupa sandi khusus Pemilik, lockout 5x gagal, chip akses cepat demo |
| 2 | **Panel Pemilik SPBU / Ringkasan Operasional** | `dashboard` | Pemilik, Pengawas, Admin | 4 stat card, 3 kartu level tangki + progress bar, antrean persetujuan terbaru |
| 3 | **Kelola Akun Staf** | `staff` | Pemilik SPBU | 3 stat card, tabel akun staf, tambah staf, reset sandi sementara, toggle Aktif/Nonaktif (*soft disable*) |
| 4 | **Data Master** | `master` | Admin, Pemilik | Tab BBM & Tangki (+ modal Kalibrasi Dipstick), Data Supplier, Parameter & Toleransi (input editable) |
| 5 & 9 | **PP & BA Penyesuaian** | `approvals` | Pemilik, Pengawas | Tab Permintaan Pembelian (PP) & Berita Acara (BA), aksi Setujui / Tolak dengan modal alasan wajib |
| 6 | **Daftar & Cetak PO** | `po` | Admin, Pengawas, Pemilik | PP disetujui siap terbit PO, riwayat PO, modal pratinjau cetak **3 Rangkap**, aksi **Void** |
| 7 | **Penerimaan BBM (BPB) & Input Faktur** | `bpb` | Pengawas, Admin, Pemilik | Form catat BPB (ukur sebelum/sesudah bongkar), tambah stok otomatis, riwayat BPB & status faktur |
| 8 | **Input Meter Pompa & Ukur Tangki** | `meter` | Operator, Pengawas | Halaman utama pasca-login Operator, form meter awal/akhir, konversi cepat dipstick (cm → Liter) |
| 10 | **Hutang & Pembayaran BKK** | `payables` | Admin, Pemilik | 3 stat card hutang (merah untuk Jatuh Tempo), modal pembayaran penuh/bertahap, pratinjau cetak BKK |
| 11 | **Kartu Stok Digital & Pusat Laporan** | `reports` | Pemilik, Admin, Pengawas | Filter BBM & Tangki, tabel jejak audit mutasi stok, ekspor CSV langsung & Cetak/PDF |

---

## 7. Do's & Don'ts

### Do
* Pertahankan skema warna monokromatik; gunakan `#e7000b` **hanya** untuk kondisi bahaya, error, atau penolakan.
* Selalu pasang class `.tabular` pada angka volume, harga, nominal hutang, dan kode dokumen.
* Pertahankan pemisahan file (`index.html`, `styles.css`, `script.js`) dan ubah token tampilan cukup melalui blok `:root` di `styles.css`.
* Pastikan setiap aksi penolakan (`Tolak`) mewajibkan alasan yang terekam pada riwayat dokumen.

### Don't
* Jangan menambahkan tombol login sosial (Google/Apple) atau registrasi mandiri pada halaman login.
* Jangan menghapus data akun staf secara permanen; gunakan status **Nonaktif** (*soft disable*).
* Jangan menggunakan gradasi warna, bayangan berwarna, atau warna aksen dekoratif di luar palet netral.
