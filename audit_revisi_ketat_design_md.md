# DESIGN.md — SIM-BBM SPBU v1.1 (Revisi Hasil Audit)

Dokumen ini adalah acuan tunggal antarmuka (UI) dan interaksi (UX) bagi *engineer* frontend dan QA untuk **Sistem Informasi Manajemen Stok & Penerimaan BBM SPBU (v1.1)**. Setiap aturan visual di bawah ini terikat langsung pada kecepatan eksekusi tugas dan pencegahan kesalahan input di PRD v1.1.

---

## 0. Ringkasan Audit & Pemangkasan (v1.0 → v1.1)

Sebelum spesifikasi teknis, berikut temuan yang telah **ditandai, diketatkan, atau dipangkas** dari draf sebelumnya:

| Temuan Audit di Draf Sebelumnya | Status | Perubahan Terukur di Revisi Ini |
| :--- | :--- | :--- |
| Token `--radius-full` untuk "avatar inisial jika diperlukan" | **DIPANGKAS** | Dihapus. Aplikasi internal 4 peran tidak membutuhkan avatar; tampilkan teks **Nama + Peran** (contoh: `Budi (Operator)`) agar ruang vertikal layar tidak terbuang. |
| "Baris *zebra*" pada `--color-bg-subtle` | **DIPANGKAS** | Dihapus. Baris bergantian warna menyulitkan mata membedakan baris aktif/error di bawah sinar matahari. Diganti garis bawah solid `1px solid #CBD2D9` dan *highlight* baris hanya saat *hover* atau status error. |
| "Tampilkan `progress bar` horizontal tinggi `12px`" tanpa batas numerik jelas | **DIKETATKAN** | Dipertahankan hanya sebagai indikator perbandingan **Volume Aktual vs Kapasitas**, ditambah garis batas minimum solid `2px` dan label angka eksplisit (`Sisa: 4.200 L / Min: 5.000 L`). |
| "Skala spacing 4px–48px" tanpa aturan kapan tiap angka dipakai | **DIKETATKAN** | Dibatasi ke 5 nilai aktif (`4, 8, 12, 16, 24px`). Nilai `20, 32, 40, 48px` dihapus agar tidak terjadi ketidaksinkronan padding antar *engineer*. |
| "Draf otomatis ke lokal setiap perubahan field" | **DIKETATKAN** | Wajib *debounce* **`300ms`**, batas usia draf lokal **`72 jam`**, dan indikator waktu simpan terakhir (`Draf tersimpan 09:42`). |
| "Layar wajib mendukung cetak" & "waktu wajar ≤ 3 detik" | **DIKETATKAN** | Ditetapkan target *bundle* JS awal **`<= 250KB` (gzip)**, *timeout* permintaan API **`10 detik`**, dan *retry* otomatis **`3x` (*exponential backoff*: `2s`, `4s`, `8s`)**. |
| "Halaman detail PP/BA" dengan kalimat umum | **DIKETATKAN** | Ditetapkan struktur **3 blok tetap** (Ringkasan Angka, Selisih/Alasan, Tombol Keputusan) agar Pemilik bisa memutuskan Setujui/Tolak dalam `< 15 detik` di ponsel. |

---

## 1. Arah Desain & Prinsip

Aplikasi ini adalah **alat kerja operasional lapangan (field utility)** berbasis kontras tinggi, bukan aplikasi *consumer* atau *dashboard* analitik dekoratif.

### Yang Diambil
1. **Hierarki Berbasis Tugas Kritis (Action-First):** Setiap peran langsung mendarat di pekerjaan utamanya setelah *login* tanpa melewati halaman ringkasan umum.
   * *Alasan operasional:* Operator di pulau pompa wajib bisa menyelesaikan input meter dan *dipstick* dalam `< 30` detik tanpa menavigasi menu berlapis.
2. **Permukaan Datar & Border Tegas (High-Contrast Flat):** Pemisahan antar elemen menggunakan *border* solid `1px`–`2px`, tanpa bayangan.
   * *Alasan teknis:* Bayangan tipis (*soft drop shadow*) hilang total di bawah sinar matahari langsung pada layar LCD ponsel Android kelas menengah.
3. **Kepadatan Data Adaptif:** Mobile (`<768px`) memakai daftar kartu vertikal satu kolom; Desktop (`>=768px`) memakai tabel padat tinggi baris **`40px`** dengan *sticky header*.
   * *Alasan operasional:* Pengawas/Operator berdiri sambil memegang ponsel, sedangkan Admin memverifikasi ratusan baris PO, faktur, dan kartu stok di monitor kantor.
4. **Ketahanan Offline & Umpan Balik Eksplisit:** Setiap transaksi tulis (*write action*) oleh Operator/Pengawas memiliki antrean lokal dengan cap waktu dan tombol kirim ulang manual.
   * *Alasan operasional:* Area tangki pendam dan pulau pompa sering mengalami sinyal putus-nyambung yang berisiko menghilangkan data input jika form gagal kirim tanpa antrean lokal.

### Yang Sengaja TIDAK Diambil
* **DILARANG** gradien, efek neon, *glassmorphism*/blur, *glow*, atau *drop shadow* berlapis.
  * *Alasan teknis:* Efek *blur* dan bayangan berlapis membebani GPU Android kelas menengah dan menurunkan rasio kontras teks di luar ruangan.
* **DILARANG** palet ungu, indigo, atau cyan ala templat SaaS.
  * *Alasan operasional:* Palet dingin saturasi tinggi menyulitkan pembedaan antara tombol aksi utama dan indikator status kritis.
* **DILARANG** ilustrasi dekoratif, avatar pengguna, ikon animasi, dan grafik donat/garis pada seluruh layar.
  * *Alasan teknis:* Aset dekoratif memperbesar ukuran bundel pada jaringan lambat dan menggeser tombol aksi utama keluar dari *viewport* ponsel `360x640px`.
* **DILARANG** tata letak *dashboard* generik (4 kartu statistik sama besar di atas grafik).
  * *Alasan operasional:* Angka agregat tanpa konteks tindakan memperlambat keputusan; Pemilik butuh antrean persetujuan PP/BA langsung di layar pertama.

---

## 2. Design Tokens

Seluruh nilai warna telah diuji terhadap **WCAG 2.1 AA/AAA** (`>=4.5:1` untuk teks normal, `>=3:1` untuk komponen UI).

### 2.1 Warna (Color Tokens)

Batas ketat: **1 warna identitas** (`brand`), **1 warna aksen CTA** (`cta`), dan **3 warna semantik** (`ok`, `warn`, `danger`) yang terpisah tegas.

| Token | Hex | Peran & Aturan Pakai | Rasio Kontras |
| :--- | :--- | :--- | :--- |
| `--color-bg-canvas` | `#F4F6F8` | Latar belakang utama halaman | — |
| `--color-bg-surface` | `#FFFFFF` | Latar kartu, tabel, input, *modal*, dan *bottom nav* | — |
| `--color-bg-subtle` | `#E9ECEF` | Latar *header* tabel dan state *disabled* (**bukan** baris zebra) | — |
| `--color-border-default` | `#CBD2D9` | Garis pemisah kartu, sel tabel, dan *divider* (`1px solid`) | `1.5:1` (struktural) |
| `--color-border-strong` | `#616E7C` | Border input aktif/default agar terlihat di bawah terik matahari | `4.8:1` vs `#FFFFFF` |
| `--color-text-primary` | `#111827` | Teks utama, angka meter, nominal rupiah, judul | `17.7:1` vs `#FFFFFF` |
| `--color-text-secondary` | `#3E4C59` | Label form, teks bantu, metadata tabel | `8.5:1` vs `#FFFFFF` |
| `--color-text-muted` | `#52606D` | Placeholder (wajib tetap terbaca), cap waktu | `6.4:1` vs `#FFFFFF` |
| **Identitas (1)** | | | |
| `--color-brand-primary` | `#1B365D` | *Top app bar*, *active nav* desktop, *header* cetak PO/BKK | `12.1:1` (teks `#FFFFFF`) |
| `--color-brand-tint` | `#E6ECF5` | Latar baris tabel terpilih & *chip* filter aktif | `10.1:1` vs `#1B365D` |
| **Aksen CTA Utama (1)** | | | |
| `--color-cta-bg` | `#0F62FE` | Khusus **maksimal 1 tombol aksi utama** per layar/dialog | `4.8:1` (teks `#FFFFFF`) |
| `--color-cta-hover` | `#0353E9` | State *hover* / *pressed* tombol CTA utama | `5.8:1` (teks `#FFFFFF`) |
| **Semantik (Terpisah)** | | | |
| `--color-ok-text` | `#0E5A36` | Teks & ikon: `Disetujui`, `Lunas`, `Aman`, `Normal` | `8.1:1` vs `#E3F5EC` |
| `--color-ok-bg` | `#E3F5EC` | Latar badge ok (`border: 1px solid #1E8E5A`) | — |
| `--color-warn-text` | `#7A4100` | Teks & ikon: `Mendekati Minimum`, `Sebagian Dibayar`, `Menunggu Persetujuan` | `7.1:1` vs `#FFF4D6` |
| `--color-warn-bg` | `#FFF4D6` | Latar badge peringatan (`border: 1px solid #B86B00`) | — |
| `--color-danger-text` | `#8E1B1B` | Teks & ikon: `Kritis`, `Jatuh Tempo`, `Ditolak`, `Perlu Peninjauan Selisih` | `7.2:1` vs `#FDECEC` |
| `--color-danger-bg` | `#FDECEC` | Latar badge bahaya/error (`border: 1px solid #C81E1E`) | — |

* **Larangan Warna:**
  * **DILARANG** memakai `--color-cta-bg` untuk *badge*, ikon non-tombol, atau indikator navigasi.
  * **DILARANG** memakai `--color-danger-*` untuk tombol *secondary* biasa; hanya untuk `Tolak`, `Void/Batalkan`, dan `Nonaktifkan Akun`.
  * **DILARANG** menampilkan status hanya dengan warna/titik; **wajib** pasangan **ikon (`14px`) + teks status eksplisit** (contoh: `[▲] Kritis`, `[✓] Disetujui`, `[×] Ditolak`).

### 2.2 Tipografi

* **Font Stack:** `Inter, system-ui, -apple-system, Roboto, sans-serif`.
  * *Alasan teknis:* `Roboto` tersedia bawaan di Android sehingga *rendering* instan tanpa memblokir layar saat jaringan lambat.
* **Aturan Angka Tabular (Wajib):** Seluruh volume Liter, angka meter pompa, tinggi *dipstick* (cm/mm), nominal Rupiah, nomor dokumen, dan tanggal **wajib** menggunakan `font-variant-numeric: tabular-nums;`.
  * *Alasan operasional:* Digit berlebar sama memastikan kolom volume liter dan nominal rupiah sejajar lurus vertikal sehingga selisih 1 digit langsung terlihat saat audit.

| Token | Mobile (`<768px`) | Desktop (`>=768px`) | Berat / Line Height | Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| `--text-kpi` | `28px` | `32px` | `700` / `1.15` | Volume tangki (Liter) & total hutang jatuh tempo |
| `--text-page-title` | `20px` | `24px` | `700` / `1.25` | Judul layar utama |
| `--text-section` | `16px` | `18px` | `600` / `1.35` | Judul kartu, grup form, nama tangki |
| `--text-body` | `16px` | `14px` | `400` / `1.5` | Teks isi & seluruh `<input>` mobile (mencegah *auto-zoom*) |
| `--text-table` | `14px` | `13px` | `400` / `1.4` | Isi baris tabel desktop, metadata kartu |
| `--text-label` | `13px` | `12px` | `600` / `1.3` | Label `<label>` permanen, *header* kolom tabel |
| `--text-badge` | `12px` | `12px` | `600` / `1.2` | Teks di dalam *badge* status |

* **Batas Keras:** Teks `<input>` di mobile **DILARANG `< 16px`**. Teks apa pun di seluruh aplikasi **DILARANG `< 12px`**.

### 2.3 Spacing, Radius, Elevasi & Target Sentuh

* **Skala Spacing Aktif (Hanya 5 Token):**
  * `space-1` = `4px` (jarak ikon ke teks dalam *badge*/tombol)
  * `space-2` = `8px` (jarak antar tombol berdampingan, *gap* label ke input)
  * `space-3` = `12px` (padding internal kartu mobile, jarak antar *field* desktop)
  * `space-4` = `16px` (padding halaman mobile, jarak antar *field* mobile, padding kartu desktop)
  * `space-6` = `24px` (padding halaman desktop, jarak antar blok section)
* **Border Radius (Hanya 2 Token):**
  * `--radius-sm`: `4px` (tombol, *badge*, *input*, *select*)
  * `--radius-md`: `8px` (kartu tangki, dialog konfirmasi, panel form)
* **Elevasi (Nol Bayangan):**
  * Default: `box-shadow: none; border: 1px solid #CBD2D9;`
  * *Modal / Bottom Sheet*: `box-shadow: none; border: 2px solid #616E7C;`, *backdrop* solid `rgba(17, 24, 39, 0.6)`.
* **Ukuran Target Sentuh (Touch Targets):**
  * Tombol, `<input>`, `<select>`, dan item *bottom nav* mobile: tinggi minimal **`48px`** (tombol `Simpan` utama Operator: **`52px`**).
  * Jarak horizontal/vertikal antar dua elemen klik: minimal **`8px`**.
  * *Alasan operasional:* Mencegah salah tekan (*mis-tap*) saat pengguna memakai perangkat sambil berdiri, satu tangan, atau tangan berdebu di area pompa.

---

## 3. Arsitektur Layar & Navigasi per Peran

### 3.1 Aturan Breakpoint & Shell Navigasi
* **Mobile (`<768px`):**
  * **Bottom Navigation Bar** tetap (`position: fixed; bottom: 0; height: 64px;`), maksimal **4 item** (ikon `24px` + label 1 kata `12px`).
  * **Top App Bar** (`height: 56px`): Kiri = judul halaman; Kanan = indikator status jaringan / jumlah antrean *offline*.
  * **DILARANG** menampilkan form 2 kolom di mobile; seluruh *field* ditumpuk 1 kolom penuh.
* **Desktop (`>=768px`):**
  * **Sidebar Kiri Tetap** (`width: 240px`, latar `#1B365D`, teks `#FFFFFF`).
  * Konten utama `max-width: 1280px` (khusus tabel Kartu Stok Digital & Laporan: `100%` lebar *viewport*).
  * Filter tabel tampil horizontal satu baris di atas tabel (**dilarang** disembunyikan di balik tombol *drawer* di desktop).

### 3.2 Peta Navigasi & Layar Utama Pasca-Login

| Peran | Layar Utama (Landing) | Mobile Bottom Nav (`<768px`, Maks 4) | Sidebar Desktop (`>=768px`) |
| :--- | :--- | :--- | :--- |
| **Pemilik SPBU** | **Antrean Persetujuan** (PP & BA menunggu di blok atas, diikuti tangki kritis/minimum) | 1. `Beranda`<br>2. `Setujui` (+angka antrean)<br>3. `Staf`<br>4. `Laporan` | • Branch Manager (Tangki & Ringkasan)<br>• Persetujuan PP<br>• Persetujuan BA Selisih<br>• Manajemen Staf (Branch Manager)<br>• Hutang Jatuh Tempo (Lihat)<br>• Kartu Stok & Laporan |
| **Operator** | **Input Meter & Dipstick Harian** (langsung form input hari ini) | 1. `Harian`<br>2. `Bongkar`<br>3. `Riwayat`<br>4. `Akun` | • Input Meter & Ukur Tangki<br>• Ukur Bongkar (BPB)<br>• Riwayat Input<br>• Pengaturan Akun |
| **Pengawas** | **Stok Kritis & Selisih** (tangki $\le$ minimum + status `Perlu Peninjauan Selisih`) | 1. `Stok`<br>2. `PP`<br>3. `BPB`<br>4. `BA` | • Monitoring Tangki & Harian<br>• Permintaan Pembelian (PP)<br>• Penerimaan BBM (BPB)<br>• Berita Acara (BA) Selisih<br>• Riwayat PO (Lihat)<br>• Kartu Stok Digital |
| **Admin** | **Operasional Dokumen & Hutang** (PP `Disetujui` siap PO + Hutang jatuh tempo) | 1. `PO`<br>2. `Hutang`<br>3. `Master`<br>4. `Laporan` | • Ringkasan Operasional<br>• Purchase Order (PO & Cetak)<br>• Faktur & Penerimaan<br>• Hutang & Pembayaran (BKK)<br>• Data Master (BBM, Tangki, Kalibrasi, Supplier, Toleransi)<br>• Kartu Stok & Pusat Laporan |

* **Struktur Wajib Layar Detail Persetujuan (PP & BA):** Terdiri dari **3 blok tetap** berurutan agar keputusan selesai dalam `< 15 detik`:
  1. **Blok Angka Inti:** Volume Liter / Selisih vs Toleransi / Nominal Estimasi (`tabular-nums`).
  2. **Blok Bukti & Catatan:** Pembuat, cap waktu, dan penyebab/keterangan.
  3. **Blok Keputusan Tetap (*Sticky Bottom* di Mobile):** Tombol `Tolak` (kiri, *outline danger*) dan `Setujui` (kanan, `--color-cta-bg`).

---

## 4. Inventaris Komponen & 6 State Wajib

Setiap komponen di bawah ini **wajib** memiliki 6 state eksplisit: `Default`, `Loading`, `Empty` (dengan 1 aksi lanjut), `Error/Validation` (dengan solusi terukur), `Disabled`, dan `Confirmation` (untuk aksi tak terbalik).

| Komponen | Spesifikasi Teknis & State Wajib |
| :--- | :--- |
| **Status Badge** | Tinggi `24px`, padding `0 8px`, ikon `14px` + teks `12px` SemiBold. Wajib memakai penamaan PRD: `Draft`, `Menunggu Persetujuan`, `Disetujui`, `Ditolak`, `Selesai`, `Dibatalkan`. |
| **Kartu Level Tangki** | Menampilkan: (1) Nama Tangki & Jenis BBM, (2) Volume Aktual (`tabular-nums`, `28px`), (3) *Bar* linear tinggi `12px` dengan garis vertikal batas minimum `2px` + label `Sisa / Min / Kapasitas`, (4) Status Badge. |
| **Tombol (Primary / Secondary / Danger)** | Mobile: `48px` (aksi utama Operator `52px`). Desktop: `40px`. `Loading`: tombol `disabled`, teks berganti kata kerja aktif (contoh: `Menyimpan...`) + *spinner* `16px`. `Disabled`: latar `#E9ECEF`, teks `#52606D`. |
| **Input Angka (Liter, Meter, Dipstick, Rp)** | Wajib `inputmode="decimal"` atau `numeric`. Satuan (`L`, `cm`, `mm`, `Rp`) terkunci di dalam sisi input. `Error`: border `2px solid #C81E1E` + pesan spesifik menyebut angka batas (contoh: *"Melebihi sisa hutang Rp 12.500.000. Masukkan maksimal Rp 12.500.000."*). |
| **Tabel (Desktop) / Kartu Baris (Mobile)** | Desktop: *sticky header*, tinggi baris `40px`, garis bawah `1px solid #CBD2D9` (tanpa zebra), klik baris membuka detail. Mobile: kartu vertikal maksimal **4 baris info**. `Empty`: teks sebab kosong + **tepat 1 tombol aksi** (contoh: *"Belum ada PP menunggu persetujuan."* + `[Lihat Riwayat PP]`). |
| **Dialog Konfirmasi Aksi Tak Terbalik** | Wajib untuk: `Setujui BA Penyesuaian`, `Tolak PP/BA`, `Void/Batalkan PO`, `Nonaktifkan Akun Staf`, `Reset Kata Sandi`. Isi: 1 kalimat dampak data + tombol label spesifik (dilarang `"Ya"`/`"OK"`). |
| **Banner Status Jaringan & Antrean Offline** | Menempel di bawah *Top App Bar* saat *offline* atau ada antrean: `[!] Koneksi terputus — 2 input tersimpan lokal.` + tombol `[Kirim Ulang]` saat sinyal kembali. |

---

## 5. Aturan Interaksi & Edge Case PRD

1. **Validasi Form Real-Time & Server:**
   * Error muncul **saat *blur* atau saat klik `Simpan`** (**dilarang** muncul saat pengguna baru mengetik digit pertama).
   * Aturan keras PRD: nominal pembayaran hutang wajib `> 0` dan `<= sisa hutang`; meter akhir pompa wajib `>= meter awal`; volume bongkar + stok awal wajib `<= kapasitas tangki`.
2. **Konversi Dipstick & Pembulatan:**
   * Form ukur tangki (Modul 5 & 6) wajib menyediakan *segmented toggle* 2 pilihan: **`Input Liter`** | **`Input Tinggi Dipstick (cm/mm)`**.
   * Pada mode *dipstick*, hasil konversi Liter tampil *read-only* tepat di bawah input beserta label aturan pembulatan yang aktif (misal: `Pembulatan: 2 desimal`).
3. **Alur Penolakan Wajib Alasan (PP & BA):**
   * Klik `Tolak` membuka *bottom sheet*/modal berisi *textarea* **Alasan Penolakan (wajib, min 10 karakter)**. Tombol `Konfirmasi Penolakan` terkunci (`disabled`) sampai `>= 10` karakter terpenuhi.
   * Di layar Pengawas, alasan penolakan tampil permanen di dalam kotak `#FDECEC` (`border: 1px solid #C81E1E`) di paling atas detail PP/BA sebelum tombol revisi.
4. **Selisih Dalam vs Luar Toleransi:**
   * `Selisih <= batas toleransi`: badge `[✓] Normal` (hijau), tidak memblokir tutup harian.
   * `Selisih > batas toleransi`: badge `[▲] Perlu Peninjauan Selisih` (merah) + banner wajib buat BA Penyesuaian Stok sebelum saldo akhir disahkan.
5. **Mode Offline & Antrean Kirim (Terukur):**
   * Berlaku **hanya** untuk: `Input Meter Pompa`, `Ukur Tangki Harian`, dan `Ukur Bongkar BPB`.
   * *Auto-save* draf lokal: *debounce* **`300ms`**, usia simpan draf maksimal **`72 jam`**, dengan label waktu simpan terakhir.
   * Pengiriman ulang: *timeout* API **`10 detik`**, *retry* otomatis **`3x` (`2s`, `4s`, `8s`)** memakai `UUID` *idempotency* per transaksi untuk mencegah data ganda.
   * **Aksi Persetujuan (Pemilik) & Pembayaran Hutang/BKK (Admin) WAJIB *online***; tombol `disabled` dengan teks *"Membutuhkan koneksi internet."*
6. **Aturan Cetak & Ekspor (Khusus Desktop):**
   * Cetak resmi **PO (3 rangkap)**, **BKK**, dan ekspor **Excel/CSV** dioptimalkan penuh untuk **Desktop (`>=768px`)**.
   * Di Mobile (`<768px`), tampilkan pratinjau ringkas + teks: *"Untuk cetak resmi 3 rangkap, buka di komputer Admin."* Tombol unduh PDF tetap tersedia untuk Pemilik.
   * `@media print`: kertas A4, latar `#FFFFFF`, sembunyikan seluruh *sidebar/nav/tombol*, teks `#000000`, `tabular-nums`.

---

## 6. Aksesibilitas, Performa & Uji Lapangan

1. **Performa Android Kelas Menengah:**
   * Target ukuran *bundle* JavaScript awal: **`<= 250KB` (gzip)**.
   * **DILARANG** *lazy-loading* ikon kritis atau menyertakan pustaka grafik besar (*Chart.js/ECharts*) pada v1.1.
2. **Kontras Luar Ruangan:**
   * Wajib lolos uji visual langsung di area pompa pada kecerahan layar Android `70%` dan `100%` di bawah cahaya matahari siang.
3. **Label Form & ARIA:**
   * **DILARANG** memakai *placeholder* sebagai pengganti `<label>`. Setiap input wajib memiliki `<label for="...">` permanen di atas *field* dan `aria-describedby` yang mengarah ke ID pesan error/bantu.
4. **Fokus Keyboard (Desktop):**
   * *Focus ring* wajib: `outline: 3px solid #0F62FE; outline-offset: 2px;`. Urutan `Tab` mengikuti alur input (`Meter Awal` → `Meter Akhir` → `Simpan`).
5. **Semantik Tabel:**
   * Wajib memakai `<table>`, `<thead>`, `<th scope="col">`, `<tbody>`, dan `<caption>` agar kompatibel dengan pembaca layar dan salin-tempel langsung ke Excel.
6. **Timeout & Lockout (NFR-03):**
   * Saat *auto-logout* terjadi (`30–60 menit`), draf input Operator wajib tetap tersimpan di lokal.
   * Layar *Login* menampilkan hitung mundur sisa waktu jika akun terkunci sementara (`10–15 menit` setelah `5x` gagal *login*).

---

## 7. Pemetaan Modul PRD → Layar & Daftar Keputusan Terbuka

### 7.1 Pemetaan Modul PRD v1.1 ke Layar

| Modul PRD | Layar / Halaman Utama | Peran Terkait |
| :--- | :--- | :--- |
| **Modul 1:** Autentikasi, Kata Sandi & Hak Akses | `L-01` Login, `L-02` Ganti Kata Sandi Awal, `L-03` Lupa Kata Sandi (Pemilik) | Semua Peran |
| **Modul 2:** Fitur Branch Manager & Data Master | `L-04` Branch Manager (Ringkasan & Tangki), `L-05` Manajemen Staf (Akun/Reset/Soft Disable), `L-06` Master BBM, Tangki, Kalibrasi, Supplier & Toleransi | Pemilik SPBU, Admin |
| **Modul 3:** Permintaan Pembelian (PP) & Notif Stok Min | `L-07` Daftar & Form PP, `L-08` Detail & Persetujuan/Penolakan PP | Pengawas, Pemilik SPBU |
| **Modul 4:** Pesanan Pembelian (PO) | `L-09` Daftar, Penerbitan & Void PO, `L-10` Pratinjau Cetak PO (3 Rangkap) | Admin, Pengawas (lihat) |
| **Modul 5:** Penerimaan BBM (BPB) & Hutang Awal | `L-11` Form Ukur Bongkar & BPB, `L-12` Pencocokan PO–BPB–Faktur | Pengawas, Admin |
| **Modul 6:** Mutasi Stok Harian | `L-13` Input Meter Pompa & Ukur Tangki Harian (Dipstick/Liter) | Operator, Pengawas |
| **Modul 7:** Penanganan Selisih & Penyesuaian Stok | `L-14` Daftar Selisih & Form BA, `L-15` Detail & Persetujuan/Penolakan BA | Pengawas, Pemilik SPBU |
| **Modul 8:** Manajemen Hutang Supplier | `L-16` Daftar Hutang & Pembayaran (Penuh/Cicilan), `L-17` Pratinjau Cetak BKK | Admin |
| **Modul 9:** Pelaporan & Kartu Stok Digital | `L-18` Kartu Stok Digital & Pusat Laporan (Ekspor PDF/Excel/CSV) | Pemilik SPBU, Admin |

### 7.2 Daftar Keputusan Terbuka (Wajib Dikonfirmasi Sebelum *Coding*)
1. **Aturan Pembulatan Volume Liter:** Apakah menggunakan **0 desimal (bilangan bulat)** atau **2 angka di belakang koma**?
2. **Durasi Auto-Logout Komputer Bersama:** Ditetapkan **`30 menit`** atau **`60 menit`**?
3. **Konflik Input Offline Ganda:** Jika dua Operator mengirim input meter pompa yang sama saat *offline*, sistem menerapkan **`last-write-wins` dengan jejak audit** atau **tolak kiriman kedua**?
4. **Ambang Batas "Mendekati Minimum":** Berapa persen di atas stok minimum yang memicu status kuning sebelum menjadi `Kritis` (merah) — **`+10%`** atau **`+20%`**?