# CATATAN_ANALISIS.md — Perbaikan Prototipe UI SIM-BBM SPBU v1.1

Tanggal: 28 Desember 2026
Berkas diubah: `index.html`, `styles.css`, `script.js`
Prinsip: HTML/CSS/JavaScript murni tanpa framework atau library baru; struktur, gaya visual, dan nama fungsi utama dipertahankan.

---

## 1. Catatan Perubahan per Kode Temuan (T-01 s/d T-24)

### Tahap P1 (T-01 s/d T-06)
- **T-01 — Setujui BA tidak mengubah stok (`script.js`)**
  - Menambahkan field `tankId`, `fuel`, `dateISO`, `beforeBalance`, `afterBalance`, `approvedBy`, `approvedAt`, `createdBy` pada `state.bas`.
  - Handler `data-approve-ba` kini membuat entri mutasi `PENYESUAIAN` pada `state.ledger` sebesar `ba.selisih`, memperbarui `tank.current`, menyimpan saldo sebelum dan sesudah, serta menampilkan toast yang sesuai perubahan aktual.
  - Handler `data-reject-ba` tidak mengubah stok maupun ledger; selisih tetap muncul di laporan FR-19.
  - Menambahkan tombol `+ Buat BA Penyesuaian` (`openBAModal`) bagi Pengawas agar alur persetujuan dan penolakan dapat diuji menyeluruh.
  - Menambahkan 1 baris ledger historis untuk `BA/2026/12/003` (`20 Des 2026`, `-190 L`, saldo `18310`).
  - *Catatan data awal:* Pada data demo bawaan, `T-02.current = 6400` sedangkan `BA/2026/12/004.teoritis = 6620`. Nilai awal tangki tidak diubah agar tidak mengarang angka; saat BA disetujui, penyesuaian dihitung dari `tank.current` aktual (`6400 + (-220) = 6180 L`).

- **T-02 — BPB punya status `DITAHAN` (KP-05) (`script.js`, `styles.css`)**
  - Menambahkan `receiveTolerance` per tangki di `state.tanks` (ditandai `ASM`).
  - Menambahkan input `Volume DO (L)` (`#bpb-do-qty`) dan pratinjau langsung selisih penerimaan `(ukur sesudah - ukur sebelum) - volume DO`.
  - Jika `|selisihPenerimaan| > tank.receiveTolerance`, BPB disimpan dengan status `DITAHAN`, `stockApplied: false`, stok tidak bertambah, entri ledger tidak dibuat, dan tombol `Input Faktur` disembunyikan sampai ada keputusan.
  - Menambahkan tombol `Lepas / Terima` (`data-release-bpb`), `Kembalikan` (`data-return-bpb`, membuat pembalikan dengan alasan wajib), dan `Tahan` (`data-hold-bpb`) khusus `Pemilik SPBU`.
  - Saat diterima, stok bertambah sebesar `ukur sesudah - ukur sebelum` (bukan Volume DO).
  - Menambahkan flag `stockApplied` agar penahanan setelah penerimaan dan pelepasan ulang tidak menggandakan penambahan stok.
  - Melengkapi handler `data-add-inv` (Input Faktur) yang sebelumnya belum punya implementasi.

- **T-03 — Revisi PP setelah ditolak (KP-01) (`script.js`)**
  - Menambahkan field `baseId`, `version`, `parentId`, `revisedToId`, `dateISO`, `createdBy` pada `state.pps`.
  - PP berstatus `DITOLAK` menampilkan alasan penolakan dan tombol `Revisi` khusus `Pengawas`.
  - Revisi menandai versi lama sebagai `DIREVISI` (tetap tampil di riwayat, tidak bisa diubah/dihapus) dan membuat versi baru bernomor `<baseId> v2` (dst.) dengan status `DIAJUKAN`.
  - Notifikasi dikirim ke `Pemilik SPBU`.

- **T-04 — Tombol "+ Buat PP Baru" (`script.js`)**
  - Menghubungkan `#btn-new-pp` ke `openPPModal(null)` dengan field tanggal, BBM/tangki, volume, supplier aktif, dan catatan.
  - Validasi: volume `> 0` dan tidak boleh melebihi sisa kapasitas tangki (`capacity - current`).
  - Aksi utama menyimpan sebagai `DIAJUKAN` (disediakan pula aksi sekunder `Simpan Draf` untuk `DRAFT`).

- **T-05 — Void PO wajib alasan (KP-03) (`script.js`)**
  - Tombol `Void` hanya tampil untuk `Admin` saat status PO `TERBIT` dan belum ada BPB untuk PO tersebut (`!hasAnyBPBForPO(po.id)`).
  - Dialog wajib mengisi `voidReason`; alasan kosong ditolak.
  - `voidReason`, `voidedBy`, dan `voidedAt` ditampilkan di tabel riwayat PO.

- **T-06 — Pembalikan BPB, rekap, dan hasil ukur (KP-04) (`script.js`, `styles.css`)**
  - Menambahkan koleksi `state.salesRecaps`, `state.tankMeasurements`, dan `state.reversals`.
  - Tidak ada tombol edit maupun hapus pada dokumen transaksi tersimpan.
  - Tombol `Buat Pembalikan` (`openReversalModal`) disediakan bagi `Pengawas` untuk `BPB`, `REKAP`, dan `UKUR` berstatus `TERSIMPAN`.
  - Pembalikan wajib memuat alasan, pengguna, dan timestamp.
  - Pembalikan BPB mengurangi stok (bila `stockApplied === true`), mencatat mutasi `PEMBALIKAN` di ledger, membatalkan faktur terkait (`status = 'DIBATALKAN'`), dan menghitung ulang status PO.
  - Pada data demo awal, `INV/2026/12/088` dihubungkan ke `BPB/2026/12/008` lewat `bpbId`. Jika faktur yang dibatalkan sudah memiliki pembayaran (`paid > 0`), catatan pembayaran dipertahankan dan diberi peringatan rekonsiliasi manual.
  - Catatan asli tetap tampil dengan gaya visual tercoret halus (`.row-reversed`) dan teks `Dibalik oleh REV/...`.
  - Setiap pembalikan memicu toast serta entri notifikasi untuk `Pemilik SPBU`.

### Tahap P2 (T-07 s/d T-11)
- **T-07 — Penjualan melebihi stok (`script.js`)**
  - Menghapus `Math.max(0, tank.current - sold)`.
  - Jika `sold > tank.current`, sistem menampilkan modal peringatan dan meminta konfirmasi pengguna.
  - Jika dikonfirmasi, saldo tercatat negatif dengan jejak di ledger, entri temuan dicatat di `state.findings` (tampil di FR-19 untuk diperiksa di BA), dan notifikasi dikirim ke `Pemilik SPBU`.

- **T-08 — Penerimaan melebihi kapasitas (`script.js`)**
  - Menghapus `Math.min(tank.capacity, tank.current + qty)`.
  - Validasi sebelum simpan di form BPB maupun saat Pemilik menekan `Lepas / Terima`: menolak jika volume masuk `> (capacity - current)` disertai pesan yang menyebut sisa kapasitas tangki.

- **T-09 — Total penjualan hari ini dinamis (`script.js`)**
  - Mengganti angka tetap `1.030 L` pada `renderDashboard()` dengan `getTodaySalesFromLedger(getTodayISO())`, yang menghitung selisih bersih dari `state.ledger` untuk jenis `PENJUALAN` (dan `PEMBALIKAN` yang membalik `PENJUALAN`) pada tanggal hari ini.

- **T-10 — Volume default BPB terhubung ke stok tangki (`script.js`)**
  - `#bpb-before` diisi otomatis dari `tank.current` tangki terpilih (bukan angka tetap `4100`).
  - `#bpb-do-qty` diisi dari sisa PO (`getRemainingPOQty`).
  - `#bpb-after` dihitung otomatis dari `before + doQty` dan tetap dapat diubah manual oleh pengguna (flag `state.bpbDraft.afterManual`).

- **T-11 — Harga per tanggal berlaku (`script.js`)**
  - Mengganti properti tunggal `unitPrice` pada `state.tanks` menjadi array `priceHistory: [{ effectiveDate, price, note }]`.
  - Menambahkan helper `getActivePriceRecord(tank, onDateISO)`.
  - PO menyimpan snapshot `unitPrice` dan `priceEffectiveDate` saat diterbitkan.
  - Faktur menyimpan `unitPrice` yang diisi pada form faktur (tidak memaksa memakai harga master terbaru).
  - Halaman `Data Master → BBM & Tangki` menampilkan harga berlaku saat ini dan modal `Riwayat & Tambah Harga` (append-only, menolak duplikasi tanggal berlaku).

### Tahap P3 (T-22, T-23 & Mesin Status)
- **T-22 — Label status & mesin status (Tahap 2c) (`script.js`)**
  - Menerapkan `STATUS_LABELS` sesuai tabel pemetaan prompt:
    `DRAFT` (Draf), `DIAJUKAN` (Menunggu Persetujuan), `DISETUJUI` (Disetujui), `DITOLAK` (Ditolak), `DIREVISI` (Direvisi), `DIBATALKAN` (Dibatalkan), `TERBIT` (Menunggu Pengiriman), `TERIMA_SEBAGIAN` (Terima Sebagian), `SELESAI` (Selesai), `TERSIMPAN` (Tersimpan), `DITAHAN` (Ditahan), `DIBALIKKAN` (Dibalik), `TERCATAT` (Belum Lunas), `SEBAGIAN_DIBAYAR` (Sebagian Dibayar), `LUNAS` (Lunas), `DITUTUP` (Ditutup).
  - Status tambahan yang dicatat di luar tabel dasar Tahap 2c:
    - `TERBUKA` ("Terbuka") — status aktif periode bulanan sebelum ditutup (T-15).
    - `TERKIRIM` ("Terkirim") dan `GAGAL` ("Gagal") — status pengiriman notifikasi (T-16).
    - Penggunaan `DIBATALKAN` ("Dibatalkan") diperluas ke Faktur ketika BPB dibalik (T-06).
    - Status akun/master non-transaksi tetap `Aktif` / `Nonaktif`.
  - Menerapkan `STATE_TRANSITIONS` dan helper `canTransition()` agar tombol aksi hanya muncul dan berjalan jika transisi diizinkan (misalnya PO yang sudah punya BPB atau `TERIMA_SEBAGIAN` tidak bisa ke `DIBATALKAN`).

- **T-23 — "Jatuh Tempo" sebagai penanda turunan (`script.js`)**
  - Menghapus `Jatuh Tempo` dari status tersimpan faktur (`INV/2026/12/088` diubah dari `Jatuh Tempo` menjadi `SEBAGIAN_DIBAYAR`).
  - Menambahkan `isInvoiceOverdue(inv)` (`remaining > 0 && inv.due < getTodayISO() && status !== 'DIBATALKAN'`) dan menampilkannya lewat badge terpisah di samping status faktur (`invoiceBadges`).

### Tahap P4 (T-12 s/d T-17)
- **T-12 — Kalibrasi & pemetaan pompa dapat diubah (`script.js`)**
  - Modal `Kelola Tabel Kalibrasi Dipstick` mendukung tambah, ubah, dan hapus baris per tangki dengan validasi urutan naik ketat (`cm` unik dan naik, `liter` naik seiring `cm`).
  - Tab baru `Data Master → Pemetaan Pompa` mengelola `state.pump_tank_map` (tambah, ubah, aktif/nonaktif; kode pompa unik sehingga 1 pompa tepat memetakan ke 1 tangki, jenis BBM mengikuti tangki tujuan).

- **T-13 — Input meter harian (`script.js`)**
  - Menambahkan pilihan pompa (`#meter-pump` dari `pump_tank_map` aktif) dan tanggal (`#meter-date`, default hari ini, menolak tanggal masa depan dan menolak tanggal dalam periode tertutup).
  - Input dengan tanggal `< hari ini` otomatis diberi penanda `Input susulan` di pratinjau form, tabel `salesRecaps`, dan catatan ledger.
  - Penjualan dicatat per pompa dan diagregasi per tangki melalui kartu ringkasan harian.
  - Menambahkan tombol `Simpan Hasil Ukur` (interpolasi linear dari tabel kalibrasi tangki) dan tabel `Riwayat Hasil Ukur Fisik Tangki`.

- **T-14 — Laporan FR-17 s/d FR-19 & filter bulan (`script.js`, `styles.css`)**
  - Menambahkan tab `Persediaan & Mutasi (FR-17)`, `Penerimaan, Pembelian & Hutang (FR-18)`, dan `Selisih & Susut (FR-19)` di samping `Kartu Stok Digital (FR-16)`.
  - Menambahkan kontrol `<input type="month" id="rep-month">` yang terhubung ke `state.reportFilter.bulan`.
  - Tombol `Ekspor CSV` mengekspor data sesuai tab aktif dan filter (UTF-8 BOM, escaping tanda kutip).
  - FR-19 tetap menampilkan selisih dari BA berstatus `DITOLAK`, ukur tangki, selisih penerimaan BPB, dan temuan penjualan melebihi stok.

- **T-15 — Penutupan periode (`script.js`)**
  - Menambahkan `state.periods` (`2026-11` dan `2026-12` awal `TERBUKA`) serta kontrol `Tutup Periode` / `Buka Kembali Periode` khusus `Pemilik SPBU` di halaman Laporan.
  - Periode `DITUTUP` memblokir semua mutasi transaksi (`guardPeriodOpen`) untuk tanggal dalam bulan tersebut (PP, PO, BPB, BA, Meter, Ukur, Faktur, Pembayaran BKK, Pembalikan) dan menampilkan banner peringatan read-only.
  - Membuka kembali periode mewajibkan alasan dan mencatat riwayat di `period.logs`.

- **T-16 — Halaman notifikasi (`script.js`, `styles.css`)**
  - Menambahkan menu `Notifikasi` di sidebar beserta badge jumlah belum dibaca (`getUnreadNotifCount()`; bergaya ember jika ada notifikasi `GAGAL`).
  - Menyediakan filter `Semua`, `Belum Dibaca`, `Terkirim`, `Gagal`, tombol `Tandai Dibaca` / `Tandai Semua Dibaca`.
  - Notifikasi `GAGAL` punya tombol `Kirim Ulang` hingga maksimal 3 kali (`MAX_NOTIF_RETRIES = 3`, sesuai OP-09).

- **T-17 — Cetak BPB (`script.js`, `styles.css`)**
  - Tombol `Cetak BPB` menampilkan pratinjau `.print-sheet` **2 lembar** (`.print-page-break` untuk cetak terpisah) lengkap dengan kolom `Volume DO (L)`, `Ukur Sebelum (L)`, `Ukur Sesudah (L)`, `Ukur Masuk (L)`, `Selisih Penerimaan (L)`, dan `Toleransi (L)`.

### Tahap P5 (T-18 s/d T-21)
- **T-18 — Pencarian ⌘K (`index.html`, `script.js`, `styles.css`)**
  - Label tetap `Cari menu / dokumen...`, dan fungsi `openSearchPalette()` diperluas untuk mencari **Menu** sekaligus nomor **Dokumen** (`PP`, `BA`, `PO`, `BPB`, `Faktur`) sesuai hak akses peran aktif. Memilih dokumen membuka halaman/tab terkait dan menyorot barisnya (`.row-highlight`).

- **T-19 — Pergantian peran di topbar (`index.html`, `script.js`)**
  - Menambahkan `const DEMO_MODE = true;` di bagian atas `script.js` beserta komentar peringatan agar dihapus sebelum produksi.
  - `#role-switcher` (default `hidden`) hanya ditampilkan saat `DEMO_MODE === true && state.loggedIn === true`, dan handler `onchange` memeriksa guard yang sama.
  - Panel chip login cepat (`#login-demo-panel`) dan tombol mode demo UI (`#demo-state-wrapper`) ikut disembunyikan jika `DEMO_MODE === false`.

- **T-20 — Kunci login per akun (`script.js`, `index.html`)**
  - Mengganti `failedLogins` / `lockedUntil` global dengan map per username `state.loginLockouts[usernameLower]`.
  - Setelah 5 kali gagal, hanya akun tersebut yang terkunci selama 15 menit dengan hitungan mundur sisa waktu di alert login.
  - Akun `Nonaktif` tetap menampilkan pesan `"Akun Anda berstatus Nonaktif. Hubungi Pemilik SPBU."`.

- **T-21 — Sesi kedaluwarsa (`script.js`)**
  - Pemantauan aktivitas idle selama 8 jam (`SESSION_TIMEOUT_MS`) dengan modal peringatan 1 menit sebelumnya (`SESSION_WARNING_BEFORE_MS`). Setelah 8 jam tanpa aktivitas, otomatis logout ke layar login.
  - Diberi komentar jelas bahwa ini simulasi sisi klien untuk prototipe UI (produksi harus dikelola server).

### Temuan Terbuka (T-24)
- **T-24 — Batas "Kritis" di dashboard (`script.js`)**
  - Status: **`[DATA KURANG]`**. Logika `t.current <= t.min * 0.75` dipertahankan sebagai `ASM` dengan label transparan di kartu dashboard.

---

## 2. Daftar Asumsi (`ASM`)

| Kode | Item | Nilai Default ASM | Alasan |
|---|---|---|---|
| T-02 | `receiveTolerance` per tangki | T-01: 150 L, T-02: 100 L, T-03: 120 L | Belum ditetapkan di laporan; disamakan sementara dengan toleransi susut tangki agar KP-05 bisa berjalan. |
| T-11 | `effectiveDate` awal `priceHistory` | `2026-12-01` | Prototipe lama hanya menyimpan 1 angka `unitPrice` tanpa tanggal berlaku. |
| T-12 | Data awal `pump_tank_map` | P-01 & P-02 → T-01, P-03 → T-02, P-04 → T-03 | Prototipe lama belum memiliki pemetaan pompa. |
| T-13 | `meterStart` / `meterEnd` awal `salesRecaps` | P-01: 124450→125000 (550 L), P-03: 88200→88680 (480 L) | Ledger awal hanya mencatat selisih `-550` dan `-480` tanpa angka meter kumulatif. |
| T-16 | Kanal & simulasi error notifikasi | Timeout gateway simulasi; retry berhasil pada prototipe | Detail integrasi WA/Email OP-09 di luar cakupan prototipe HTML/JS statis. |
| T-17 | Judul 2 lembar cetak BPB | Lembar 1: Arsip Pengawas / Operasional; Lembar 2: Lampiran Admin / Keuangan | Teks Bagian 3 laporan tidak terlampir; menunggu konfirmasi. |
| T-24 | Ambang batas status "Kritis" | `<= 75%` dari stok minimum | Dipertahankan dari prototipe lama karena belum ada dasar di laporan (`[DATA KURANG]`). |

---

## 3. Perbedaan Prototipe Lama / PRD v1.1 vs Laporan & KP

| Area | Prototipe Lama / PRD v1.1 | Keputusan Diterapkan (Prompt / KP) |
|---|---|---|
| Status `Jatuh Tempo` | Disimpan sebagai status faktur di prototipe & PRD v1.1 | Dihapus dari status tersimpan; dihitung sebagai penanda turunan dari tanggal jatuh tempo dan sisa tagihan (T-23). |
| Edit / Hapus Transaksi | PRD v1.1 membuka opsi koreksi/batal sebelum persetujuan | Transaksi tersimpan tidak boleh diedit atau dihapus; koreksi lewat dokumen pembalikan (KP-04, Aturan Kerja #5, T-06). |
| Timeout Sesi | PRD v1.1 mencontohkan 30–60 menit | 8 jam tanpa aktivitas dengan peringatan 1 menit sebelumnya (T-21). |
| Penerimaan BBM | Langsung menambah stok & memakai `Math.min` | Ditolak jika melebihi kapasitas (T-08); ditahan sebagai `DITAHAN` jika melewati toleransi penerimaan (KP-05, T-02). |
| Penjualan > Stok | Dipotong diam-diam dengan `Math.max` | Wajib peringatan & konfirmasi; stok minus dicatat dengan jejak dan masuk temuan BA (T-07). |
| Cakupan KP-02, KP-06, KP-07, KP-08 | Rincian tertulis tidak tersedia dalam berkas yang terlampir | Ditandai `[DATA KURANG]` — perlu verifikasi terhadap teks laporan asli. |

---

## 4. Hasil Pemeriksaan P6 (S-01 s/d S-13)

> Lingkungan eksekusi tidak menyediakan browser headless, Playwright, Selenium, maupun Node.js. Seluruh skenario di bawah wajib dijalankan langsung di browser lokal untuk mengubah status menjadi `lulus`/`gagal`.

| Kode | Hasil diharapkan | Hasil aktual | Status (lulus/gagal) | Temuan baru (jika ada) |
|---|---|---|---|---|
| S-01 | Login Pengawas → buat PP & ajukan (`DIAJUKAN`). Pemilik tolak dgn alasan (`DITOLAK`). Pengawas revisi (`v2` `DIAJUKAN`, `v1` tetap `DIREVISI`). Pemilik setujui `v2` (`DISETUJUI`). | Belum dieksekusi di browser (tidak ada runtime browser di lingkungan ini). Alur handler `#btn-new-pp`, `data-reject-pp`, `data-revise-pp`, dan `data-approve-pp` sudah diimplementasikan. | Belum diuji di browser | — |
| S-02 | Admin terbitkan PO dari PP disetujui. Void alasan kosong ditolak. Void dengan alasan berhasil (`DIBATALKAN`, alasan tampil). | Belum dieksekusi di browser. Guard `!reason` dan `!hasAnyBPBForPO` sudah ada di `data-void-po`. | Belum diuji di browser | — |
| S-03 | Pengawas catat BPB selisih melewati toleransi → stok tetap, status `DITAHAN`. Pemilik pilih `Lepas / Terima` → stok bertambah sebesar `after - before`. | Belum dieksekusi di browser. Toleransi memakai `ASM` (`T-02`). | Belum diuji di browser | `[DATA KURANG]` nilai toleransi penerimaan definitif. |
| S-04 | Pengawas catat BPB melebihi kapasitas tangki → ditolak dengan pesan sisa kapasitas. | Belum dieksekusi di browser. Guard `qty > sisaKapasitas` sudah menggantikan `Math.min`. | Belum diuji di browser | — |
| S-05 | Operator input meter hari ini → tersimpan. Input kemarin → penanda `Input susulan`. Penjualan > stok → modal peringatan. | Belum dieksekusi di browser. Pastikan juga menguji dengan peran Operator dan tanggal kemarin. | Belum diuji di browser | — |
| S-06 | BA disetujui Pemilik → stok berubah, ledger catat `PENYESUAIAN`, tampil sebelum/sesudah. BA lain ditolak → stok tetap, selisih tetap muncul di FR-19. | Belum dieksekusi di browser. `BA/2026/12/004` tersedia; BA kedua bisa dibuat lewat `+ Buat BA Penyesuaian`. | Belum diuji di browser | Periksa selisih seed `T-02.current (6400)` vs `BA/2026/12/004.teoritis (6620)`. |
| S-07 | Buat pembalikan BPB → stok berkurang, faktur terkait `DIBATALKAN`, catatan asli tetap tampil dgn `Dibalik oleh ...`. | Belum dieksekusi di browser. `INV/2026/12/088` sudah ditautkan ke `BPB/2026/12/008`. | Belum diuji di browser | Rekonsiliasi manual jika faktur yang dibatalkan sudah terbayar sebagian. |
| S-08 | Admin bayar faktur sebagian (`SEBAGIAN_DIBAYAR`) lalu lunas (`LUNAS`). Penanda `Jatuh Tempo` muncul dari tanggal, bukan status tersimpan. | Belum dieksekusi di browser. Uji pada `INV/2026/12/088` (`due: 2026-12-27`, `paid: 30jt/80jt`). | Belum diuji di browser | — |
| S-09 | Pemilik tutup periode → input pada tanggal periode itu ditolak. Buka kembali wajib alasan dan tercatat. | Belum dieksekusi di browser. Uji juga aksi pembalikan/BPB/PP di bulan yang ditutup. | Belum diuji di browser | — |
| S-10 | Notifikasi `GAGAL` (`NTF-003`) dikirim ulang (`1/3`, status `TERKIRIM`). Hitungan belum dibaca di sidebar benar. | Belum dieksekusi di browser. | Belum diuji di browser | — |
| S-11 | Gagal login 5x akun A → terkunci 15 menit dengan sisa waktu. Akun B tetap bisa login. | Belum dieksekusi di browser. | Belum diuji di browser | — |
| S-12 | Set `DEMO_MODE = false` di `script.js` → dropdown ganti peran topbar tidak tampil. | Belum dieksekusi di browser. Perlu pengujian toggle manual `DEMO_MODE = false`. | Belum diuji di browser | — |
| S-13 | Filter bulan `#rep-month` berfungsi & FR-17, FR-18, FR-19 bisa diekspor CSV. | Belum dieksekusi di browser. | Belum diuji di browser | — |