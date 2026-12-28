/* ============================================================================
 * SIM-BBM SPBU v1.1 — Prototipe UI (HTML/CSS/JS murni, tanpa framework)
 * Kode temuan: T-01 s/d T-24 (lihat CATATAN_ANALISIS.md untuk rincian & ASM)
 * ============================================================================ */

// [T-19] Flag konfigurasi mode demo. Pergantian peran di topbar (#role-switcher)
// hanya tersedia jika DEMO_MODE === true dan pengguna sudah login.
// PERINGATAN: Fitur DEMO_MODE dan pergantian peran WAJIB DIHAPUS sebelum produksi!
const DEMO_MODE = true;

// [T-20] Konfigurasi lockout login per akun
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 menit

// [T-21] Konfigurasi kedaluwarsa sesi.
// CATATAN: Ini adalah SIMULASI sisi klien untuk prototipe UI.
// Pada produksi, validasi idle timeout & pencabutan sesi wajib dilakukan di server.
const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000; // 8 jam tanpa aktivitas
const SESSION_WARNING_BEFORE_MS = 60 * 1000;   // Peringatan 1 menit sebelum berakhir

// [T-16] Maksimal percobaan kirim ulang notifikasi gagal sesuai OP-09
const MAX_NOTIF_RETRIES = 3;

// [T-22] Pemetaan kode status sesuai mesin status (Tahap 2c)
// [T-23] 'Jatuh Tempo' BUKAN status tersimpan — dihitung terpisah via isInvoiceOverdue().
const STATUS_LABELS = {
  // PP
  DRAFT: 'Draf',
  DIAJUKAN: 'Menunggu Persetujuan',
  DISETUJUI: 'Disetujui',
  DITOLAK: 'Ditolak',
  DIREVISI: 'Direvisi',
  DIBATALKAN: 'Dibatalkan',
  // PO
  TERBIT: 'Menunggu Pengiriman',
  TERIMA_SEBAGIAN: 'Terima Sebagian',
  SELESAI: 'Selesai',
  // BPB, rekap, hasil ukur
  TERSIMPAN: 'Tersimpan',
  DITAHAN: 'Ditahan',
  DIBALIKKAN: 'Dibalik',
  // Faktur
  TERCATAT: 'Belum Lunas',
  SEBAGIAN_DIBAYAR: 'Sebagian Dibayar',
  LUNAS: 'Lunas',
  // Periode
  DITUTUP: 'Ditutup',
  TERBUKA: 'Terbuka', // Tambahan status aktif periode di luar tabel Tahap 2c (dicatat di CATATAN_ANALISIS.md)
  // Akun & master (non-transaksi)
  Aktif: 'Aktif',
  Nonaktif: 'Nonaktif',
  // Notifikasi [T-16] (status pengiriman pesan, dicatat di CATATAN_ANALISIS.md)
  TERKIRIM: 'Terkirim',
  GAGAL: 'Gagal'
};

const STATUS_BADGE_MAP = {
  DISETUJUI: 'badge-solid',
  SELESAI: 'badge-solid',
  LUNAS: 'badge-solid',
  TERSIMPAN: 'badge-solid',
  TERBUKA: 'badge-solid',
  TERKIRIM: 'badge-solid',
  Aktif: 'badge-solid',
  DIAJUKAN: 'badge-soft',
  TERBIT: 'badge-soft',
  TERIMA_SEBAGIAN: 'badge-soft',
  SEBAGIAN_DIBAYAR: 'badge-soft',
  DIREVISI: 'badge-soft',
  DRAFT: 'badge-outline',
  TERCATAT: 'badge-outline',
  DITUTUP: 'badge-outline',
  Nonaktif: 'badge-outline',
  DITOLAK: 'badge-danger',
  DIBATALKAN: 'badge-danger',
  DITAHAN: 'badge-danger',
  DIBALIKKAN: 'badge-danger',
  GAGAL: 'badge-danger'
};

// [T-22] Mesin status: daftar transisi yang diizinkan per jenis dokumen
const STATE_TRANSITIONS = {
  PP: {
    DRAFT: ['DIAJUKAN', 'DIBATALKAN'],
    DIAJUKAN: ['DISETUJUI', 'DITOLAK', 'DIBATALKAN'],
    DITOLAK: ['DIREVISI'], // [T-03] versi lama -> DIREVISI saat versi baru dibuat
    DISETUJUI: [],
    DIREVISI: [],
    DIBATALKAN: []
  },
  BA: {
    DIAJUKAN: ['DISETUJUI', 'DITOLAK'],
    DISETUJUI: [],
    DITOLAK: []
  },
  PO: {
    TERBIT: ['TERIMA_SEBAGIAN', 'SELESAI', 'DIBATALKAN'],
    TERIMA_SEBAGIAN: ['SELESAI'], // Tidak boleh ke DIBATALKAN jika sudah ada BPB
    SELESAI: [],
    DIBATALKAN: []
  },
  BPB: {
    DITAHAN: ['TERSIMPAN', 'DIBALIKKAN'],
    TERSIMPAN: ['DITAHAN', 'DIBALIKKAN'],
    DIBALIKKAN: []
  },
  REKAP: {
    TERSIMPAN: ['DIBALIKKAN'],
    DIBALIKKAN: []
  },
  UKUR: {
    TERSIMPAN: ['DIBALIKKAN'],
    DIBALIKKAN: []
  },
  FAKTUR: {
    TERCATAT: ['SEBAGIAN_DIBAYAR', 'LUNAS', 'DIBATALKAN'],
    SEBAGIAN_DIBAYAR: ['SEBAGIAN_DIBAYAR', 'LUNAS', 'DIBATALKAN'],
    LUNAS: [],
    DIBATALKAN: []
  },
  PERIODE: {
    TERBUKA: ['DITUTUP'],
    DITUTUP: ['TERBUKA']
  }
};

/* ---------- State Awal Prototipe ---------- */
const state = {
  loggedIn: false,
  currentUser: null,
  role: 'Pemilik SPBU',
  page: 'dashboard',
  uiMode: 'normal', // normal | loading | empty
  // [T-20] Pelacakan kegagalan & kunci login PER USERNAME (bukan global)
  loginLockouts: {}, // { [usernameLower]: { failedAttempts: number, lockedUntil: number|null } }
  // [T-21] Pelacakan sesi idle
  lastActivityAt: null,
  sessionWarned: false,
  sessionTimerId: null,
  lockoutTimerId: null,

  pendingUser: null,
  masterTab: 'bbm',       // bbm | pompa | supplier | param
  bpbTab: 'bpb',          // bpb | faktur
  reportTab: 'kartu',     // kartu | fr17 | fr18 | fr19
  approvalTab: 'pp',      // pp | ba
  poFilter: 'Semua',
  payableFilter: 'Semua',
  notifFilter: 'Semua',
  reportFilter: { bulan: '2026-12', bbm: 'Semua', tangki: 'Semua' },
  highlightDocId: null,   // [T-18] highlight baris hasil pencarian ⌘K
  bpbDraft: { poId: null, tankId: null, doQty: '', afterManual: false },

  accounts: [
    { id: 'U-01', name: 'I Gede Raditya', username: 'pemilik@spbu.id', password: 'spbu2026', role: 'Pemilik SPBU', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 08:15' },
    { id: 'U-02', name: 'I Ngurah Rai Krisna', username: 'pengawas@spbu.id', password: 'spbu2026', role: 'Pengawas', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 07:40' },
    { id: 'U-03', name: 'Kadek Satya Giri', username: 'admin@spbu.id', password: 'spbu2026', role: 'Admin', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 08:02' },
    { id: 'U-04', name: 'I Made Bagus Abiyoga', username: 'operator@spbu.id', password: 'spbu2026', role: 'Operator', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 06:00' },
    { id: 'U-05', name: 'Wayan Surya', username: 'baru@spbu.id', password: 'spbu2026', role: 'Operator', status: 'Aktif', mustChange: true, lastLogin: 'Belum pernah' },
    { id: 'U-06', name: 'Made Dika', username: 'nonaktif@spbu.id', password: 'spbu2026', role: 'Operator', status: 'Nonaktif', mustChange: false, lastLogin: '12 Nov 2026, 15:22' }
  ],

  tanks: [
    {
      id: 'T-01', fuel: 'Pertalite', capacity: 30000, current: 21450, min: 8000,
      tolerance: 150,
      // [T-02] ASM: toleransi penerimaan (DO vs ukur) belum ditetapkan laporan; default disamakan sementara dgn toleransi susut tangki.
      receiveTolerance: 150,
      rounding: '2 Desimal',
      // [T-11] Riwayat harga per tanggal berlaku (menggantikan unitPrice tunggal).
      // ASM: tanggal berlaku awal '2026-12-01' adalah asumsi karena prototipe lama tidak menyimpan tanggal berlaku.
      priceHistory: [{ effectiveDate: '2026-12-01', price: 10000, note: 'ASM: harga awal prototipe' }]
    },
    {
      id: 'T-02', fuel: 'Pertamax', capacity: 20000, current: 6400, min: 7000,
      tolerance: 100,
      receiveTolerance: 100, // [T-02] ASM
      rounding: '2 Desimal',
      priceHistory: [{ effectiveDate: '2026-12-01', price: 12950, note: 'ASM: harga awal prototipe' }]
    },
    {
      id: 'T-03', fuel: 'Bio Solar', capacity: 25000, current: 4100, min: 6000,
      tolerance: 120,
      receiveTolerance: 120, // [T-02] ASM
      rounding: 'Bilangan Bulat',
      priceHistory: [{ effectiveDate: '2026-12-01', price: 6800, note: 'ASM: harga awal prototipe' }]
    }
  ],

  calibration: [
    { tankId: 'T-01', cm: 50, liter: 4500 },
    { tankId: 'T-01', cm: 100, liter: 10800 },
    { tankId: 'T-01', cm: 150, liter: 17500 },
    { tankId: 'T-01', cm: 185, liter: 21450 },
    { tankId: 'T-02', cm: 40, liter: 3200 },
    { tankId: 'T-02', cm: 80, liter: 6400 },
    { tankId: 'T-02', cm: 130, liter: 12500 },
    { tankId: 'T-03', cm: 35, liter: 4100 },
    { tankId: 'T-03', cm: 90, liter: 10400 }
  ],

  // [T-12] Pemetaan pompa ke tangki (1 pompa -> tepat 1 tangki).
  // ASM: daftar pompa awal simulasi karena prototipe lama belum menyediakannya.
  pump_tank_map: [
    { id: 'P-01', name: 'Pompa 1 (Nozzle A)', tankId: 'T-01', fuel: 'Pertalite', status: 'Aktif' },
    { id: 'P-02', name: 'Pompa 2 (Nozzle B)', tankId: 'T-01', fuel: 'Pertalite', status: 'Aktif' },
    { id: 'P-03', name: 'Pompa 3 (Nozzle A)', tankId: 'T-02', fuel: 'Pertamax', status: 'Aktif' },
    { id: 'P-04', name: 'Pompa 4 (Nozzle A)', tankId: 'T-03', fuel: 'Bio Solar', status: 'Aktif' }
  ],

  // [T-03, T-22] PP memakai kode status mesin status & versioning
  pps: [
    { id: 'PP/2026/12/014', baseId: 'PP/2026/12/014', version: 1, parentId: null, revisedToId: null, dateISO: '2026-12-28', date: '28 Des 2026', fuel: 'Pertamax', tankId: 'T-02', qty: 8000, supplier: 'PT Pertamina Patra Niaga', status: 'DIAJUKAN', note: 'Stok mendekati batas minimum (6.400 L / min 7.000 L).', rejectReason: '', createdBy: 'I Ngurah Rai Krisna' },
    { id: 'PP/2026/12/013', baseId: 'PP/2026/12/013', version: 1, parentId: null, revisedToId: null, dateISO: '2026-12-27', date: '27 Des 2026', fuel: 'Bio Solar', tankId: 'T-03', qty: 10000, supplier: 'PT Pertamina Patra Niaga', status: 'DISETUJUI', note: 'Kritis di bawah stok minimum 6.000 L.', rejectReason: '', createdBy: 'I Ngurah Rai Krisna' },
    { id: 'PP/2026/12/012', baseId: 'PP/2026/12/012', version: 1, parentId: null, revisedToId: null, dateISO: '2026-12-25', date: '25 Des 2026', fuel: 'Pertalite', tankId: 'T-01', qty: 12000, supplier: 'PT Energi Nusantara Bali', status: 'DITOLAK', note: 'Pengisian awal akhir tahun.', rejectReason: 'Volume terlalu besar, sesuaikan menjadi 8.000 L.', createdBy: 'I Ngurah Rai Krisna' }
  ],

  suppliers: [
    { id: 'SUP-01', name: 'PT Pertamina Patra Niaga', pic: 'Budi Santoso', phone: '0361-445512', term: '14 Hari', status: 'Aktif' },
    { id: 'SUP-02', name: 'PT Energi Nusantara Bali', pic: 'Dewi Lestari', phone: '0361-778901', term: '7 Hari', status: 'Aktif' }
  ],

  // [T-01, T-22] BA menyimpan tankId, beforeBalance, afterBalance, ledgerRef
  bas: [
    { id: 'BA/2026/12/004', dateISO: '2026-12-28', date: '28 Des 2026', tankId: 'T-02', fuel: 'Pertamax', tank: 'T-02 (Pertamax)', teoritis: 6620, fisik: 6400, selisih: -220, tolerance: 100, status: 'DIAJUKAN', reason: 'Indikasi susut penguapan dan selisih nozzle 3.', rejectReason: '', beforeBalance: null, afterBalance: null, approvedBy: null, approvedAt: null, createdBy: 'I Ngurah Rai Krisna' },
    { id: 'BA/2026/12/003', dateISO: '2026-12-20', date: '20 Des 2026', tankId: 'T-01', fuel: 'Pertalite', tank: 'T-01 (Pertalite)', teoritis: 18500, fisik: 18310, selisih: -190, tolerance: 150, status: 'DISETUJUI', reason: 'Terkonfirmasi setelah tera ulang.', rejectReason: '', beforeBalance: 18500, afterBalance: 18310, approvedBy: 'I Gede Raditya', approvedAt: '20 Des 2026, 16:00', createdBy: 'I Ngurah Rai Krisna' }
  ],

  // [T-05, T-11, T-22] PO snapshot harga berlaku saat diterbitkan
  pos: [
    { id: 'PO/2026/12/009', ppId: 'PP/2026/12/013', dateISO: '2026-12-27', date: '27 Des 2026', fuel: 'Bio Solar', qty: 10000, unitPrice: 6800, priceEffectiveDate: '2026-12-01', supplier: 'PT Pertamina Patra Niaga', status: 'TERBIT', voidReason: '', voidedBy: null, voidedAt: null },
    { id: 'PO/2026/12/008', ppId: 'PP/2026/12/010', dateISO: '2026-12-23', date: '23 Des 2026', fuel: 'Pertalite', qty: 8000, unitPrice: 10000, priceEffectiveDate: '2026-12-01', supplier: 'PT Pertamina Patra Niaga', status: 'SELESAI', voidReason: '', voidedBy: null, voidedAt: null }
  ],

  // [T-02, T-06, T-22] BPB dengan doQty, selisihPenerimaan, stockApplied, reversedById
  bpbs: [
    { id: 'BPB/2026/12/008', poId: 'PO/2026/12/008', doNo: 'DO-88291', dateISO: '2026-12-24', date: '24 Des 2026', tank: 'T-01', fuel: 'Pertalite', doQty: 8000, before: 14000, after: 22000, qty: 8000, selisihPenerimaan: 0, tolerance: 150, status: 'TERSIMPAN', stockApplied: true, invoiced: true, note: 'Sesuai surat jalan.', holdReason: '', decidedBy: null, decidedAt: null, decisionNote: '', reversedById: null, createdBy: 'I Ngurah Rai Krisna' }
  ],

  // [T-11, T-22, T-23] Faktur tanpa status 'Jatuh Tempo' tersimpan (INV/2026/12/088 -> SEBAGIAN_DIBAYAR)
  payables: [
    { id: 'INV/2026/12/088', poId: 'PO/2026/12/008', bpbId: 'BPB/2026/12/008', supplier: 'PT Pertamina Patra Niaga', dateISO: '2026-12-24', date: '24 Des 2026', due: '2026-12-27', qty: 8000, unitPrice: 10000, total: 80000000, paid: 30000000, status: 'SEBAGIAN_DIBAYAR', cancelReason: '', payments: [{ dateISO: '2026-12-25', date: '25 Des 2026', amount: 30000000, user: 'Kadek Satya Giri', bkkNo: 'BKK/2026/12/001' }] },
    { id: 'INV/2026/12/091', poId: 'PO/2026/12/009', bpbId: null, supplier: 'PT Pertamina Patra Niaga', dateISO: '2026-12-27', date: '27 Des 2026', due: '2027-01-10', qty: 10000, unitPrice: 6800, total: 68000000, paid: 0, status: 'TERCATAT', cancelReason: '', payments: [] },
    { id: 'INV/2026/12/072', poId: 'PO/2026/12/005', bpbId: null, supplier: 'PT Energi Nusantara Bali', dateISO: '2026-12-10', date: '10 Des 2026', due: '2026-12-17', qty: 4000, unitPrice: 12950, total: 51800000, paid: 51800000, status: 'LUNAS', cancelReason: '', payments: [{ dateISO: '2026-12-15', date: '15 Des 2026', amount: 51800000, user: 'Kadek Satya Giri', bkkNo: 'BKK/2026/12/000' }] }
  ],

  // [T-06, T-13] Rekap penjualan meter pompa harian (ASM angka meter awal/akhir simulasi sesuai delta ledger)
  salesRecaps: [
    { id: 'REKAP/2026/12/002', dateISO: '2026-12-28', date: '28 Des 2026', pumpId: 'P-03', tankId: 'T-02', fuel: 'Pertamax', meterStart: 88200, meterEnd: 88680, qty: 480, isLate: false, overStockFlag: false, overStockDiff: 0, status: 'TERSIMPAN', reversedById: null, createdBy: 'I Made Bagus Abiyoga', createdAt: '28 Des 2026, 07:10' },
    { id: 'REKAP/2026/12/001', dateISO: '2026-12-28', date: '28 Des 2026', pumpId: 'P-01', tankId: 'T-01', fuel: 'Pertalite', meterStart: 124450, meterEnd: 125000, qty: 550, isLate: false, overStockFlag: false, overStockDiff: 0, status: 'TERSIMPAN', reversedById: null, createdBy: 'I Made Bagus Abiyoga', createdAt: '28 Des 2026, 07:05' }
  ],

  // [T-06, T-13, T-14] Hasil ukur fisik tangki
  tankMeasurements: [
    { id: 'UKUR/2026/12/001', dateISO: '2026-12-28', date: '28 Des 2026', tankId: 'T-02', fuel: 'Pertamax', dipCm: 80, physicalLiter: 6400, theoreticalLiter: 6620, variance: -220, tolerance: 100, isLate: false, status: 'TERSIMPAN', reversedById: null, createdBy: 'I Ngurah Rai Krisna', createdAt: '28 Des 2026, 07:15' }
  ],

  // [T-06] Log dokumen pembalikan (KP-04)
  reversals: [],

  // [T-07] Temuan penjualan melebihi stok untuk diperiksa di BA
  findings: [],

  // [T-15] Status periode bulanan (TERBUKA / DITUTUP)
  periods: [
    { month: '2026-11', status: 'TERBUKA', closedBy: null, closedAt: null, logs: [] },
    { month: '2026-12', status: 'TERBUKA', closedBy: null, closedAt: null, logs: [] }
  ],

  // [T-16] Notifikasi operasional & antrean kirim ulang (OP-09 maksimal 3x)
  notifications: [
    { id: 'NTF-001', dateISO: '2026-12-28', timestamp: '28 Des 2026, 07:15', recipient: 'Pemilik SPBU', channel: 'Sistem / Email (Simulasi)', type: 'STOK_MINIMUM', title: 'Stok T-02 (Pertamax) di bawah minimum', message: 'Saldo 6.400 L ≤ minimum 7.000 L.', status: 'TERKIRIM', read: false, retryCount: 0, maxRetries: MAX_NOTIF_RETRIES, lastError: '' },
    { id: 'NTF-002', dateISO: '2026-12-28', timestamp: '28 Des 2026, 07:20', recipient: 'Pemilik SPBU', channel: 'Sistem / Email (Simulasi)', type: 'SELISIH_BA', title: 'Selisih T-02 melewati toleransi (BA/2026/12/004)', message: 'Selisih -220 L > toleransi 100 L. Menunggu persetujuan BA.', status: 'TERKIRIM', read: false, retryCount: 0, maxRetries: MAX_NOTIF_RETRIES, lastError: '' },
    { id: 'NTF-003', dateISO: '2026-12-28', timestamp: '28 Des 2026, 07:22', recipient: 'Pemilik SPBU', channel: 'WhatsApp Gateway (Simulasi)', type: 'STOK_KRITIS', title: 'Stok T-03 (Bio Solar) di bawah minimum', message: 'Saldo 4.100 L ≤ minimum 6.000 L.', status: 'GAGAL', read: false, retryCount: 0, maxRetries: MAX_NOTIF_RETRIES, lastError: 'Timeout gateway (simulasi)' }
  ],

  // [T-01, T-09] Ledger mutasi stok lengkap dengan dateISO & tipe standar
  ledger: [
    { dateISO: '2026-12-28', date: '28 Des 2026, 07:10', ref: 'REKAP/2026/12/002', tank: 'T-02', fuel: 'Pertamax', type: 'PENJUALAN', delta: -480, balance: 6400, user: 'I Made Bagus Abiyoga', note: 'Input meter pompa P-03' },
    { dateISO: '2026-12-28', date: '28 Des 2026, 07:05', ref: 'REKAP/2026/12/001', tank: 'T-01', fuel: 'Pertalite', type: 'PENJUALAN', delta: -550, balance: 21450, user: 'I Made Bagus Abiyoga', note: 'Input meter pompa P-01' },
    { dateISO: '2026-12-24', date: '24 Des 2026, 11:20', ref: 'BPB/2026/12/008', tank: 'T-01', fuel: 'Pertalite', type: 'PENERIMAAN', delta: 8000, balance: 22000, user: 'I Ngurah Rai Krisna', note: 'Bongkar DO-88291' },
    { dateISO: '2026-12-20', date: '20 Des 2026, 16:00', ref: 'BA/2026/12/003', tank: 'T-01', fuel: 'Pertalite', type: 'PENYESUAIAN', delta: -190, balance: 18310, user: 'I Gede Raditya', note: 'Penyesuaian disetujui dari BA/2026/12/003' }
  ]
};

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Panel Pemilik SPBU', roles: ['Pemilik SPBU', 'Pengawas', 'Admin'] },
  { id: 'notifications', label: 'Notifikasi', roles: ['Pemilik SPBU', 'Pengawas', 'Admin', 'Operator'] }, // [T-16]
  { id: 'staff', label: 'Kelola Akun Staf', roles: ['Pemilik SPBU'] },
  { id: 'master', label: 'Data Master', roles: ['Admin', 'Pemilik SPBU'] },
  { id: 'approvals', label: 'PP & BA Penyesuaian', roles: ['Pemilik SPBU', 'Pengawas'] },
  { id: 'po', label: 'Daftar & Cetak PO', roles: ['Admin', 'Pengawas', 'Pemilik SPBU'] },
  { id: 'bpb', label: 'Penerimaan (BPB) & Faktur', roles: ['Pengawas', 'Admin', 'Pemilik SPBU'] },
  { id: 'meter', label: 'Input Meter & Tangki', roles: ['Operator', 'Pengawas'] },
  { id: 'payables', label: 'Hutang & Pembayaran BKK', roles: ['Admin', 'Pemilik SPBU'] },
  { id: 'reports', label: 'Kartu Stok & Laporan', roles: ['Pemilik SPBU', 'Admin', 'Pengawas'] }
];

/* ---------- Helpers ---------- */
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const fmtNum = (n) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(n) || 0);
const fmtRp = (n) => 'Rp ' + fmtNum(Math.round(Number(n) || 0));
const el = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateID(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '-';
  const [y, m, d] = iso.split('-');
  return `${parseInt(d, 10)} ${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`;
}

function nowTimestamp(isoOverride = null) {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatDateID(isoOverride || getTodayISO())}, ${hh}:${mm}`;
}

function formatMonthID(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '-';
  const [y, m] = ym.split('-');
  return `${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`;
}

function roundByTank(val, tank) {
  if (tank && tank.rounding === 'Bilangan Bulat') return Math.round(val);
  return Math.round(val * 100) / 100;
}

// [T-22] Helper cek mesin status
function canTransition(docType, fromStatus, toStatus) {
  const allowed = STATE_TRANSITIONS[docType]?.[fromStatus] || [];
  return allowed.includes(toStatus);
}

// [T-22] Label UI dari kode status
function statusLabel(code) {
  return STATUS_LABELS[code] || code;
}

function docBadge(code) {
  const label = statusLabel(code);
  const cls = STATUS_BADGE_MAP[code] || 'badge-soft';
  return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
}

// [T-23] Penanda turunan Jatuh Tempo (BUKAN status faktur tersimpan)
function isInvoiceOverdue(inv) {
  if (!inv || inv.status === 'DIBATALKAN') return false;
  const remaining = Math.max(0, (inv.total || 0) - (inv.paid || 0));
  return remaining > 0 && inv.due < getTodayISO();
}

function invoiceBadges(inv) {
  const overdue = isInvoiceOverdue(inv)
    ? `<span class="badge badge-danger" title="Penanda turunan: melewati ${escapeHtml(inv.due)} dan sisa tagihan > 0">Jatuh Tempo</span>`
    : '';
  return `<span class="badge-row">${docBadge(inv.status)}${overdue}</span>`;
}

// [T-11] Ambil harga berlaku pada tanggal tertentu dari riwayat harga
function getActivePriceRecord(tank, onDateISO = getTodayISO()) {
  if (!tank || !Array.isArray(tank.priceHistory) || tank.priceHistory.length === 0) {
    return { effectiveDate: '-', price: 0, note: '' };
  }
  const sorted = [...tank.priceHistory].sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));
  const eligible = sorted.filter(p => p.effectiveDate <= onDateISO);
  return eligible.length > 0 ? eligible[eligible.length - 1] : sorted[0];
}

function getActivePrice(tank, onDateISO = getTodayISO()) {
  return getActivePriceRecord(tank, onDateISO).price;
}

// [T-15] Helper periode bulanan
function getPeriod(month) {
  let p = state.periods.find(x => x.month === month);
  if (!p) {
    p = { month, status: 'TERBUKA', closedBy: null, closedAt: null, logs: [] };
    state.periods.push(p);
  }
  return p;
}

function isPeriodClosed(dateISO) {
  if (!dateISO) return false;
  const month = dateISO.slice(0, 7);
  const p = state.periods.find(x => x.month === month);
  return !!p && p.status === 'DITUTUP';
}

function guardPeriodOpen(dateISO, actionLabel = 'transaksi ini') {
  if (isPeriodClosed(dateISO)) {
    const ym = dateISO.slice(0, 7);
    showToast(`Ditolak: periode ${formatMonthID(ym)} (${ym}) berstatus DITUTUP. ${actionLabel} bersifat read-only sampai dibuka kembali oleh Pemilik.`, true);
    return false;
  }
  return true;
}

// [T-16] Tambah notifikasi
function pushNotification({ recipient = 'Pemilik SPBU', channel = 'Sistem (Simulasi)', type = 'INFO', title, message, status = 'TERKIRIM', lastError = '' }) {
  const id = `NTF-${String(state.notifications.length + 1).padStart(3, '0')}`;
  state.notifications.unshift({
    id,
    dateISO: getTodayISO(),
    timestamp: nowTimestamp(),
    recipient,
    channel,
    type,
    title,
    message,
    status,
    read: false,
    retryCount: 0,
    maxRetries: MAX_NOTIF_RETRIES,
    lastError
  });
}

function getUnreadNotifCount() {
  return state.notifications.filter(n => !n.read && (state.role === 'Pemilik SPBU' || n.recipient === state.role || n.recipient === 'Semua')).length;
}

// [T-02, T-05] Hitung status PO & keberadaan BPB
function hasAnyBPBForPO(poId) {
  return state.bpbs.some(b => b.poId === poId);
}

function recalculatePOStatus(poId) {
  const po = state.pos.find(p => p.id === poId);
  if (!po || po.status === 'DIBATALKAN') return;
  const acceptedQty = state.bpbs
    .filter(b => b.poId === poId && b.status === 'TERSIMPAN')
    .reduce((sum, b) => sum + (Number(b.doQty) || 0), 0);
  if (acceptedQty >= po.qty) po.status = 'SELESAI';
  else if (acceptedQty > 0) po.status = 'TERIMA_SEBAGIAN';
  else po.status = 'TERBIT';
}

function getRemainingPOQty(poId) {
  const po = state.pos.find(p => p.id === poId);
  if (!po) return 0;
  const activeReceived = state.bpbs
    .filter(b => b.poId === poId && b.status !== 'DIBALIKKAN')
    .reduce((sum, b) => sum + (Number(b.doQty) || 0), 0);
  return Math.max(0, po.qty - activeReceived);
}

// [T-09] Hitung penjualan hari ini langsung dari ledger
function getTodaySalesFromLedger(dateISO = getTodayISO()) {
  return state.ledger
    .filter(r => r.dateISO === dateISO && (
      r.type === 'PENJUALAN' || (r.type === 'PEMBALIKAN' && r.reversesType === 'PENJUALAN')
    ))
    .reduce((sum, r) => sum + (-Number(r.delta) || 0), 0);
}

// [T-24] ASM / [DATA KURANG]: batas "Kritis" (0.75 * min) belum memiliki dasar di laporan.
// Nilai existing dipertahankan tanpa menebak angka baru dan ditandai ASM untuk dikonfirmasi Pemilik.
function tankStatus(t) {
  if (t.current <= t.min * 0.75) {
    return { label: 'Kritis', cls: 'badge-danger', bar: 'tank-bar-fill--critical', isAsmCritical: true };
  }
  if (t.current <= t.min) {
    return { label: 'Mendekati Minimum', cls: 'badge-soft', bar: 'tank-bar-fill--low', isAsmCritical: false };
  }
  return { label: 'Aman', cls: 'badge-solid', bar: '', isAsmCritical: false };
}

// [T-12, T-13] Interpolasi kalibrasi dipstick (cm -> Liter)
function interpolateDipstick(tankId, cm) {
  const pts = state.calibration.filter(c => c.tankId === tankId).sort((a, b) => a.cm - b.cm);
  if (!pts.length) return null;
  const tank = state.tanks.find(t => t.id === tankId);
  const exact = pts.find(p => p.cm === cm);
  if (exact) return { liter: roundByTank(exact.liter, tank), method: `Titik tepat (${exact.cm} cm)` };
  for (let i = 0; i < pts.length - 1; i++) {
    if (cm > pts[i].cm && cm < pts[i + 1].cm) {
      const ratio = (cm - pts[i].cm) / (pts[i + 1].cm - pts[i].cm);
      const val = pts[i].liter + ratio * (pts[i + 1].liter - pts[i].liter);
      return { liter: roundByTank(val, tank), method: `Interpolasi antara ${pts[i].cm}–${pts[i + 1].cm} cm` };
    }
  }
  const nearest = [...pts].sort((a, b) => Math.abs(a.cm - cm) - Math.abs(b.cm - cm))[0];
  return { liter: roundByTank(nearest.liter, tank), method: `Di luar rentang kalibrasi; titik terdekat ${nearest.cm} cm` };
}

// [T-14] Helper ekspor CSV umum
function csvCell(val) {
  return `"${String(val ?? '').replace(/"/g, '""')}"`;
}

function downloadCsv(filename, headers, rows) {
  const content = '\uFEFF' + [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))].join('\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(`File ${filename} berhasil diunduh.`);
}

// Pembuat nomor dokumen berurutan
function nextSeqId(prefix, existingIds) {
  const ym = getTodayISO().slice(0, 7).replace('-', '/');
  const fullPrefix = `${prefix}/${ym}/`;
  let max = 0;
  existingIds.forEach(id => {
    const base = String(id).split(' ')[0];
    if (base.startsWith(fullPrefix)) {
      const num = parseInt(base.slice(fullPrefix.length), 10);
      if (!Number.isNaN(num) && num > max) max = num;
    }
  });
  return `${fullPrefix}${String(max + 1).padStart(3, '0')}`;
}

function showToast(msg, isError = false) {
  const root = el('toast-root');
  root.innerHTML = `<div class="toast ${isError ? 'toast--error' : ''}">${escapeHtml(msg)}</div>`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { root.innerHTML = ''; }, 3600);
}

function closeModal() {
  el('modal-root').innerHTML = '';
}

function openModal(title, bodyHtml, footerHtml = '', wide = false) {
  el('modal-root').innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card ${wide ? 'modal-card--wide' : ''}">
        <div class="modal-header">
          <h3 class="card-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="modal-close-btn">Tutup</button>
        </div>
        <div>${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;
  el('modal-close-btn').onclick = closeModal;
  el('modal-backdrop').onclick = (e) => { if (e.target.id === 'modal-backdrop') closeModal(); };
}

/* ---------- [T-20] Lockout Per Akun ---------- */
function getLockoutRecord(username) {
  const key = String(username || '').trim().toLowerCase();
  if (!state.loginLockouts[key]) {
    state.loginLockouts[key] = { failedAttempts: 0, lockedUntil: null };
  }
  return state.loginLockouts[key];
}

function formatRemainingLock(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m} menit ${String(s).padStart(2, '0')} detik`;
}

function startLockoutCountdown(username) {
  clearInterval(state.lockoutTimerId);
  state.lockoutTimerId = setInterval(() => {
    if (state.loggedIn) { clearInterval(state.lockoutTimerId); return; }
    const rec = getLockoutRecord(username);
    if (!rec.lockedUntil || Date.now() >= rec.lockedUntil) {
      rec.lockedUntil = null;
      rec.failedAttempts = 0;
      clearInterval(state.lockoutTimerId);
      setLoginAlert('');
      return;
    }
    setLoginAlert(`Akun "${username}" terkunci sementara. Sisa waktu kunci: ${formatRemainingLock(rec.lockedUntil - Date.now())}.`);
  }, 1000);
}

/* ---------- [T-21] Manajemen Kedaluwarsa Sesi (SIMULASI Prototipe) ---------- */
function stopSessionMonitor() {
  clearInterval(state.sessionTimerId);
  state.sessionTimerId = null;
  state.sessionWarned = false;
}

function touchActivity() {
  if (!state.loggedIn) return;
  state.lastActivityAt = Date.now();
  if (state.sessionWarned) {
    state.sessionWarned = false;
    closeModal();
  }
}

function startSessionMonitor() {
  stopSessionMonitor();
  state.lastActivityAt = Date.now();
  state.sessionWarned = false;
  state.sessionTimerId = setInterval(() => {
    if (!state.loggedIn || !state.lastActivityAt) return;
    const idleMs = Date.now() - state.lastActivityAt;
    if (idleMs >= SESSION_TIMEOUT_MS) {
      performLogout('Sesi berakhir karena tidak ada aktivitas selama 8 jam. Silakan masuk kembali.');
      return;
    }
    if (idleMs >= SESSION_TIMEOUT_MS - SESSION_WARNING_BEFORE_MS && !state.sessionWarned) {
      state.sessionWarned = true;
      openModal(
        'Peringatan Sesi Hampir Berakhir',
        `<p>Sesi Anda akan berakhir dalam <strong>1 menit</strong> karena tidak ada aktivitas selama 8 jam.</p>
         <p class="form-hint mt-12">Catatan: mekanisme ini adalah simulasi sisi klien untuk prototipe UI.</p>`,
        `<button type="button" class="btn btn-outline" id="btn-session-logout">Keluar Sekarang</button>
         <button type="button" class="btn btn-primary" id="btn-session-stay">Tetap Masuk</button>`
      );
      el('btn-session-stay').onclick = () => { touchActivity(); showToast('Sesi diperpanjang.'); };
      el('btn-session-logout').onclick = () => performLogout('Anda telah keluar dari sesi.');
    }
  }, 1000);
}

function performLogout(message = '') {
  stopSessionMonitor();
  state.loggedIn = false;
  state.currentUser = null;
  closeModal();
  el('app-view').classList.add('hidden');
  el('login-view').classList.remove('hidden');
  el('role-switcher').classList.add('hidden'); // [T-19] sembunyikan saat tidak login
  switchLoginForm('login');
  if (message) setLoginAlert(message, true);
}

/* ---------- Auth / Login (Layar 1) ---------- */
function setLoginAlert(msg, isInfo = false) {
  const box = el('login-alert');
  if (!msg) { box.classList.add('hidden'); return; }
  box.textContent = msg;
  box.className = isInfo ? 'login-alert login-alert--info' : 'login-alert';
}

function switchLoginForm(mode) {
  el('form-login').classList.toggle('hidden', mode !== 'login');
  el('form-first-password').classList.toggle('hidden', mode !== 'first');
  el('form-forgot').classList.toggle('hidden', mode !== 'forgot');
  setLoginAlert('');
  if (mode === 'login') {
    el('login-heading').textContent = 'Masuk ke SIM-BBM SPBU';
    el('login-sub').textContent = 'Sistem Manajemen Stok & Penerimaan BBM v1.1';
  } else if (mode === 'first') {
    el('login-heading').textContent = 'Ganti Kata Sandi Awal';
    el('login-sub').textContent = 'Keamanan akun wajib diperbarui saat login pertama';
  } else {
    el('login-heading').textContent = 'Pemulihan Akun Utama';
    el('login-sub').textContent = 'Khusus untuk akun Pemilik SPBU';
  }
}

function applyDemoModeVisibility() {
  // [T-19] Pergantian peran di topbar & chip demo hanya aktif saat DEMO_MODE === true
  const roleSwitcher = el('role-switcher');
  const loginDemo = el('login-demo-panel');
  const demoStateWrap = el('demo-state-wrapper');
  if (roleSwitcher) roleSwitcher.classList.toggle('hidden', !(DEMO_MODE && state.loggedIn));
  if (loginDemo) loginDemo.classList.toggle('hidden', !DEMO_MODE);
  if (demoStateWrap) demoStateWrap.classList.toggle('hidden', !DEMO_MODE);
  if (!DEMO_MODE) state.uiMode = 'normal';
}

function enterApp(account) {
  clearInterval(state.lockoutTimerId);
  state.loggedIn = true;
  state.currentUser = account;
  state.role = account.role;
  const rec = getLockoutRecord(account.username);
  rec.failedAttempts = 0;
  rec.lockedUntil = null;
  account.lastLogin = nowTimestamp();
  el('role-switcher').value = account.role;
  state.page = account.role === 'Operator' ? 'meter' : 'dashboard';
  el('login-view').classList.add('hidden');
  el('app-view').classList.remove('hidden');
  applyDemoModeVisibility();
  startSessionMonitor();
  render();
  showToast(`Selamat datang, ${account.name} (${account.role})`);
}

/* ---------- Sidebar & Routing ---------- */
function renderSidebar() {
  const allowed = NAV_ITEMS.filter(item => item.roles.includes(state.role));
  if (!allowed.some(i => i.id === state.page)) {
    state.page = allowed[0].id;
  }
  const pendingCount = state.pps.filter(p => p.status === 'DIAJUKAN').length +
                       state.bas.filter(b => b.status === 'DIAJUKAN').length +
                       (state.role === 'Pemilik SPBU' ? state.bpbs.filter(b => b.status === 'DITAHAN').length : 0);
  const unreadNotif = getUnreadNotifCount(); // [T-16]
  const hasFailedNotif = state.notifications.some(n => n.status === 'GAGAL');

  el('sidebar-nav').innerHTML = allowed.map(item => {
    const label = (item.id === 'dashboard' && state.role !== 'Pemilik SPBU')
      ? 'Ringkasan Operasional' : item.label;
    let badge = '';
    if (item.id === 'approvals' && pendingCount > 0) {
      badge = `<span class="nav-badge">${pendingCount}</span>`;
    } else if (item.id === 'notifications' && unreadNotif > 0) {
      badge = `<span class="nav-badge ${hasFailedNotif ? 'nav-badge--ember' : ''}">${unreadNotif}</span>`;
    }
    return `
      <button type="button" class="nav-item ${state.page === item.id ? 'active' : ''}" data-nav="${item.id}">
        <span class="nav-item-left">${escapeHtml(label)}</span>
        ${badge}
      </button>
    `;
  }).join('');

  el('sidebar-nav').querySelectorAll('[data-nav]').forEach(btn => {
    btn.onclick = () => {
      state.page = btn.dataset.nav;
      state.highlightDocId = null;
      el('sidebar').classList.remove('open');
      render();
    };
  });

  const activeItem = allowed.find(i => i.id === state.page);
  el('breadcrumb-current').textContent = (activeItem?.id === 'dashboard' && state.role !== 'Pemilik SPBU')
    ? 'Ringkasan Operasional' : (activeItem?.label || '');
  const infoEl = el('session-user-info');
  if (infoEl && state.currentUser) {
    infoEl.textContent = `${state.currentUser.name} · ${state.role}`;
  }
}

function renderDemoStatePlaceholder() {
  if (!DEMO_MODE) return null;
  if (state.uiMode === 'loading') {
    return `
      <div class="skeleton-grid mb-20">
        <div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>
      </div>
      <div class="skeleton" style="height:260px;"></div>
    `;
  }
  if (state.uiMode === 'empty') {
    return `
      <div class="card empty-state">
        <strong>Belum ada data untuk ditampilkan</strong>
        <p>Mode Demo Empty State sedang aktif. Ubah ke mode <b>Normal</b> di bagian bawah sidebar untuk melihat data simulasi.</p>
      </div>
    `;
  }
  return null;
}

/* ---------- Screen Renderers ---------- */
function renderDashboard() {
  const isOwner = state.role === 'Pemilik SPBU';
  const pendingPP = state.pps.filter(p => p.status === 'DIAJUKAN').length;
  const pendingBA = state.bas.filter(b => b.status === 'DIAJUKAN').length;
  const heldBPB = state.bpbs.filter(b => b.status === 'DITAHAN').length;
  // [T-23] Hitung jatuh tempo dari penanda turunan tanggal, bukan status tersimpan
  const dueCount = state.payables.filter(isInvoiceOverdue).length;
  const activeStaff = state.accounts.filter(a => a.status === 'Aktif' && a.role !== 'Pemilik SPBU').length;
  // [T-09] Total penjualan hari ini dihitung dinamis dari ledger
  const todaySales = getTodaySalesFromLedger(getTodayISO());
  const curMonthClosed = isPeriodClosed(getTodayISO());

  return `
    <div class="page-header">
      <div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <h1 class="page-title">${isOwner ? 'Panel Pemilik SPBU' : 'Ringkasan Operasional'}</h1>
          ${isOwner ? '<span class="badge badge-outline">Akses Khusus Pemilik</span>' : ''}
          ${curMonthClosed ? '<span class="badge badge-danger">Periode Bulan Ini Ditutup</span>' : ''}
        </div>
        <p class="page-subtitle">Ringkasan stok tangki, penjualan, hutang, dan persetujuan aktif.</p>
      </div>
      <div class="page-header-actions">
        ${isOwner ? `<button type="button" class="btn btn-primary" data-go="approvals">Tinjau Antrean (${pendingPP + pendingBA})</button>` : ''}
        ${isOwner && heldBPB > 0 ? `<button type="button" class="btn btn-destructive" data-go="bpb">BPB Ditahan (${heldBPB})</button>` : ''}
        <button type="button" class="btn btn-secondary" data-go="reports">Kartu Stok &amp; Laporan</button>
      </div>
    </div>

    <div class="grid-4 mb-20">
      <div class="card">
        <div class="caption-label">Total Penjualan Hari Ini</div>
        <div class="stat-value stat-value--sm mt-12">${fmtNum(todaySales)} L</div>
        <p class="form-hint">Dihitung dari ledger (${escapeHtml(formatDateID(getTodayISO()))})</p>
      </div>
      <div class="card">
        <div class="caption-label">Menunggu Persetujuan</div>
        <div class="stat-value stat-value--sm mt-12">${pendingPP + pendingBA}</div>
        <p class="form-hint">${pendingPP} PP · ${pendingBA} BA · ${heldBPB} BPB Ditahan</p>
      </div>
      <div class="card">
        <div class="caption-label">Hutang Jatuh Tempo</div>
        <div class="stat-value stat-value--sm mt-12 ${dueCount > 0 ? 'stat-value--ember' : ''}">${dueCount}</div>
        <p class="form-hint">Penanda turunan (lewat tanggal &amp; sisa &gt; 0)</p>
      </div>
      <div class="card">
        <div class="caption-label">Staf Operasional Aktif</div>
        <div class="stat-value stat-value--sm mt-12">${activeStaff}</div>
        <p class="form-hint">Operator, Pengawas, Admin</p>
      </div>
    </div>

    <div class="grid-3 mb-20">
      ${state.tanks.map(t => {
        const pct = Math.max(0, Math.min(100, Math.round((t.current / t.capacity) * 100)));
        const st = tankStatus(t);
        return `
          <div class="card">
            <div class="card-header" style="margin-bottom:4px;">
              <strong>${escapeHtml(t.id)} · ${escapeHtml(t.fuel)}</strong>
              <span class="badge ${st.cls}">${escapeHtml(st.label)}</span>
            </div>
            <div class="stat-value stat-value--sm mt-12 ${t.current < 0 ? 'stat-value--ember' : ''}">${fmtNum(t.current)} <span style="font-size:15px;font-weight:500;color:#737373;">L</span></div>
            <div class="tank-bar"><div class="tank-bar-fill ${st.bar}" style="width:${pct}%"></div></div>
            <div class="card-desc tabular">Kapasitas ${fmtNum(t.capacity)} L · Min ${fmtNum(t.min)} L (${pct}%)</div>
            ${st.isAsmCritical ? '<p class="form-hint">Batas Kritis (ASM): ≤75% stok min — [DATA KURANG]</p>' : ''}
          </div>
        `;
      }).join('')}
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Antrean Persetujuan Terbaru</div>
          <div class="card-desc">Permintaan Pembelian (PP) dan Berita Acara (BA) yang memerlukan tindakan Pemilik.</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-go="approvals">Lihat Semua</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. Dokumen</th><th>Jenis</th><th>Ringkasan</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.pps.filter(p => p.status === 'DIAJUKAN').map(p => `
              <tr>
                <td class="tabular"><strong>${escapeHtml(p.id)}</strong></td>
                <td>PP Pembelian</td>
                <td>${escapeHtml(p.fuel)} — ${fmtNum(p.qty)} L</td>
                <td>${docBadge(p.status)}</td>
                <td>${isOwner && canTransition('PP', p.status, 'DISETUJUI') ? `<button type="button" class="btn btn-primary btn-sm" data-approve-pp="${escapeHtml(p.id)}">Setujui</button>` : '<span class="text-muted">Menunggu Pemilik</span>'}</td>
              </tr>
            `).join('')}
            ${state.bas.filter(b => b.status === 'DIAJUKAN').map(b => `
              <tr>
                <td class="tabular"><strong>${escapeHtml(b.id)}</strong></td>
                <td>BA Penyesuaian</td>
                <td>${escapeHtml(b.tank)} — Selisih <span class="${b.selisih < 0 ? 'text-ember' : ''} tabular">${b.selisih > 0 ? '+' : ''}${fmtNum(b.selisih)} L</span></td>
                <td>${docBadge(b.status)}</td>
                <td>${isOwner && canTransition('BA', b.status, 'DISETUJUI') ? `<button type="button" class="btn btn-primary btn-sm" data-approve-ba="${escapeHtml(b.id)}">Setujui</button>` : '<span class="text-muted">Menunggu Pemilik</span>'}</td>
              </tr>
            `).join('')}
            ${pendingPP + pendingBA === 0 ? '<tr><td colspan="5" class="text-muted" style="text-align:center;">Tidak ada antrean persetujuan aktif.</td></tr>' : ''}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// [T-16] Halaman Notifikasi & Retry OP-09
function renderNotifications() {
  const visibleNotifs = state.notifications.filter(n => state.role === 'Pemilik SPBU' || n.recipient === state.role || n.recipient === 'Semua');
  const filtered = visibleNotifs.filter(n => {
    if (state.notifFilter === 'unread') return !n.read;
    if (state.notifFilter === 'TERKIRIM') return n.status === 'TERKIRIM';
    if (state.notifFilter === 'GAGAL') return n.status === 'GAGAL';
    return true;
  });
  const unreadCount = visibleNotifs.filter(n => !n.read).length;
  const sentCount = visibleNotifs.filter(n => n.status === 'TERKIRIM').length;
  const failedCount = visibleNotifs.filter(n => n.status === 'GAGAL').length;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Notifikasi Operasional</h1>
        <p class="page-subtitle">Pantau peringatan stok, persetujuan, pembalikan, serta kirim ulang notifikasi gagal (maks. 3x sesuai OP-09).</p>
      </div>
      <div class="page-header-actions">
        ${unreadCount > 0 ? '<button type="button" class="btn btn-outline" id="btn-read-all-notif">Tandai Semua Dibaca</button>' : ''}
      </div>
    </div>

    <div class="grid-4 mb-20">
      <div class="card"><div class="caption-label">Total Notifikasi</div><div class="stat-value stat-value--sm mt-12">${visibleNotifs.length}</div></div>
      <div class="card"><div class="caption-label">Belum Dibaca</div><div class="stat-value stat-value--sm mt-12">${unreadCount}</div></div>
      <div class="card"><div class="caption-label">Terkirim</div><div class="stat-value stat-value--sm mt-12">${sentCount}</div></div>
      <div class="card"><div class="caption-label">Gagal</div><div class="stat-value stat-value--sm mt-12 ${failedCount > 0 ? 'stat-value--ember' : ''}">${failedCount}</div></div>
    </div>

    <div class="tabs">
      <button type="button" class="tab-btn ${state.notifFilter === 'Semua' ? 'active' : ''}" data-notif-filter="Semua">Semua</button>
      <button type="button" class="tab-btn ${state.notifFilter === 'unread' ? 'active' : ''}" data-notif-filter="unread">Belum Dibaca (${unreadCount})</button>
      <button type="button" class="tab-btn ${state.notifFilter === 'TERKIRIM' ? 'active' : ''}" data-notif-filter="TERKIRIM">Terkirim</button>
      <button type="button" class="tab-btn ${state.notifFilter === 'GAGAL' ? 'active' : ''}" data-notif-filter="GAGAL">Gagal (${failedCount})</button>
    </div>

    <div class="card">
      ${filtered.length === 0 ? '<div class="empty-state"><strong>Tidak ada notifikasi</strong><p>Belum ada pesan untuk filter ini.</p></div>' : `
        <div class="notif-list">
          ${filtered.map(n => `
            <div class="notif-item ${!n.read ? 'notif-item--unread' : ''} ${n.status === 'GAGAL' ? 'notif-item--failed' : ''}">
              <div style="flex:1;min-width:240px;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                  <strong>${escapeHtml(n.title)}</strong>
                  ${docBadge(n.status)}
                  ${!n.read ? '<span class="badge badge-outline">Belum dibaca</span>' : '<span class="text-muted" style="font-size:12px;">Dibaca</span>'}
                </div>
                <p>${escapeHtml(n.message)}</p>
                <div class="notif-meta">
                  ${escapeHtml(n.id)} · ${escapeHtml(n.timestamp)} · Tujuan: ${escapeHtml(n.recipient)} · Kanal: ${escapeHtml(n.channel)}
                  ${n.status === 'GAGAL' || n.retryCount > 0 ? ` · Percobaan kirim ulang: ${n.retryCount}/${n.maxRetries}` : ''}
                  ${n.lastError ? ` · <span class="text-ember">Error: ${escapeHtml(n.lastError)}</span>` : ''}
                </div>
              </div>
              <div class="action-row">
                ${n.status === 'GAGAL' && n.retryCount < n.maxRetries ? `<button type="button" class="btn btn-primary btn-sm" data-retry-notif="${escapeHtml(n.id)}">Kirim Ulang (${n.retryCount}/${n.maxRetries})</button>` : ''}
                ${n.status === 'GAGAL' && n.retryCount >= n.maxRetries ? '<span class="badge badge-danger">Batas 3x Tercapai</span>' : ''}
                ${!n.read ? `<button type="button" class="btn btn-outline btn-sm" data-read-notif="${escapeHtml(n.id)}">Tandai Dibaca</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

function renderStaff() {
  const activeCount = state.accounts.filter(a => a.status === 'Aktif' && a.role !== 'Pemilik SPBU').length;
  return `
    <div class="page-header">
      <div>
        <div style="display:flex;align-items:center;gap:10px;">
          <h1 class="page-title">Kelola Akun Staf</h1>
          <span class="badge badge-outline">Akses Khusus Pemilik</span>
        </div>
        <p class="page-subtitle">Manajemen akun staf operasional (soft disable tanpa menghapus riwayat audit).</p>
      </div>
      <button type="button" class="btn btn-primary" id="btn-add-staff">+ Tambah Akun Staf</button>
    </div>

    <div class="grid-3 mb-20">
      <div class="card"><div class="caption-label">Staf Aktif</div><div class="stat-value stat-value--sm mt-12">${activeCount}</div></div>
      <div class="card"><div class="caption-label">Staf Nonaktif</div><div class="stat-value stat-value--sm mt-12">${state.accounts.filter(a => a.status === 'Nonaktif').length}</div></div>
      <div class="card"><div class="caption-label">Wajib Ganti Sandi</div><div class="stat-value stat-value--sm mt-12">${state.accounts.filter(a => a.mustChange).length}</div></div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nama</th><th>Username / Email</th><th>Peran</th><th>Status</th><th>Login Terakhir</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.accounts.filter(a => a.role !== 'Pemilik SPBU').map(a => `
              <tr>
                <td><strong>${escapeHtml(a.name)}</strong></td>
                <td>${escapeHtml(a.username)}</td>
                <td><span class="badge badge-soft">${escapeHtml(a.role)}</span></td>
                <td>${docBadge(a.status)}</td>
                <td class="text-muted">${escapeHtml(a.lastLogin)}</td>
                <td>
                  <div class="action-row">
                    <button type="button" class="btn btn-outline btn-sm" data-reset-staff="${escapeHtml(a.id)}">Reset Sandi</button>
                    <button type="button" class="btn ${a.status === 'Aktif' ? 'btn-destructive' : 'btn-secondary'} btn-sm" data-toggle-staff="${escapeHtml(a.id)}">
                      ${a.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMaster() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Data Master</h1>
        <p class="page-subtitle">Kelola jenis BBM, riwayat harga per tanggal berlaku, kalibrasi dipstick, pemetaan pompa, supplier, dan toleransi.</p>
      </div>
    </div>

    <div class="tabs">
      <button type="button" class="tab-btn ${state.masterTab === 'bbm' ? 'active' : ''}" data-master-tab="bbm">BBM &amp; Tangki</button>
      <button type="button" class="tab-btn ${state.masterTab === 'pompa' ? 'active' : ''}" data-master-tab="pompa">Pemetaan Pompa</button>
      <button type="button" class="tab-btn ${state.masterTab === 'supplier' ? 'active' : ''}" data-master-tab="supplier">Data Supplier</button>
      <button type="button" class="tab-btn ${state.masterTab === 'param' ? 'active' : ''}" data-master-tab="param">Parameter &amp; Toleransi</button>
    </div>

    ${state.masterTab === 'bbm' ? `
      <div class="card mb-20">
        <div class="card-header">
          <div class="card-title">Daftar Tangki Pendam, BBM &amp; Harga Berlaku</div>
          <button type="button" class="btn btn-outline btn-sm" id="btn-open-calibration">Kelola Kalibrasi Dipstick</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tangki</th><th>Jenis BBM</th><th>Kapasitas (L)</th><th>Harga Berlaku Saat Ini</th><th>Pembulatan</th><th>Riwayat Harga</th></tr></thead>
            <tbody>
              ${state.tanks.map(t => {
                const activePrice = getActivePriceRecord(t, getTodayISO());
                return `
                  <tr>
                    <td><strong>${escapeHtml(t.id)}</strong></td>
                    <td>${escapeHtml(t.fuel)}</td>
                    <td class="tabular">${fmtNum(t.capacity)} L</td>
                    <td class="tabular">
                      <strong>${fmtRp(activePrice.price)}</strong>
                      <div class="form-hint">Berlaku sejak ${escapeHtml(formatDateID(activePrice.effectiveDate))}</div>
                    </td>
                    <td><span class="badge badge-soft">${escapeHtml(t.rounding)}</span></td>
                    <td><button type="button" class="btn btn-outline btn-sm" data-manage-price="${escapeHtml(t.id)}">Riwayat &amp; Tambah (${t.priceHistory.length})</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${state.masterTab === 'pompa' ? `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Pemetaan Pompa ke Tangki (pump_tank_map)</div>
            <div class="card-desc">Satu pompa hanya memetakan ke tepat satu tangki tujuan.</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-pump">+ Tambah Pompa</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode Pompa</th><th>Nama Pompa / Nozzle</th><th>Tangki Tujuan</th><th>Jenis BBM</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${state.pump_tank_map.map(pm => `
                <tr>
                  <td class="tabular"><strong>${escapeHtml(pm.id)}</strong></td>
                  <td>${escapeHtml(pm.name)}</td>
                  <td class="tabular">${escapeHtml(pm.tankId)}</td>
                  <td>${escapeHtml(pm.fuel)}</td>
                  <td>${docBadge(pm.status)}</td>
                  <td>
                    <div class="action-row">
                      <button type="button" class="btn btn-outline btn-sm" data-edit-pump="${escapeHtml(pm.id)}">Ubah</button>
                      <button type="button" class="btn ${pm.status === 'Aktif' ? 'btn-destructive' : 'btn-secondary'} btn-sm" data-toggle-pump="${escapeHtml(pm.id)}">
                        ${pm.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${state.masterTab === 'supplier' ? `
      <div class="card">
        <div class="card-header"><div class="card-title">Daftar Supplier BBM</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode</th><th>Nama Supplier</th><th>PIC</th><th>Telepon</th><th>Termin</th><th>Status</th></tr></thead>
            <tbody>
              ${state.suppliers.map(s => `
                <tr>
                  <td><strong>${escapeHtml(s.id)}</strong></td>
                  <td>${escapeHtml(s.name)}</td>
                  <td>${escapeHtml(s.pic)}</td>
                  <td class="tabular">${escapeHtml(s.phone)}</td>
                  <td>${escapeHtml(s.term)}</td>
                  <td>${docBadge(s.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${state.masterTab === 'param' ? `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Ambang Batas Stok Minimum &amp; Toleransi</div>
            <div class="card-desc">Nilai toleransi penerimaan (DO vs ukur) bertanda ASM menunggu penetapan resmi di laporan.</div>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tangki / BBM</th><th>Stok Minimum (L)</th><th>Toleransi Susut Harian (L)</th><th>Toleransi Penerimaan DO (L) [ASM]</th><th>Aksi</th></tr></thead>
            <tbody>
              ${state.tanks.map(t => `
                <tr>
                  <td><strong>${escapeHtml(t.id)} · ${escapeHtml(t.fuel)}</strong></td>
                  <td><input class="input tabular" style="max-width:130px;" type="number" min="0" value="${t.min}" data-min-input="${escapeHtml(t.id)}" /></td>
                  <td><input class="input tabular" style="max-width:130px;" type="number" min="0" value="${t.tolerance}" data-tol-input="${escapeHtml(t.id)}" /></td>
                  <td><input class="input tabular" style="max-width:130px;" type="number" min="0" value="${t.receiveTolerance}" data-rtol-input="${escapeHtml(t.id)}" /></td>
                  <td><button type="button" class="btn btn-primary btn-sm" data-save-param="${escapeHtml(t.id)}">Simpan</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;
}

function renderApprovals() {
  const isOwner = state.role === 'Pemilik SPBU';
  const isSupervisor = state.role === 'Pengawas';
  const curMonthClosed = isPeriodClosed(getTodayISO());

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">PP &amp; BA Penyesuaian</h1>
        <p class="page-subtitle">Alur persetujuan, penolakan beralasan, revisi berversi (KP-01), dan penyesuaian saldo stok.</p>
      </div>
      <div class="page-header-actions">
        ${isSupervisor && state.approvalTab === 'pp' ? '<button type="button" class="btn btn-primary" id="btn-new-pp">+ Buat PP Baru</button>' : ''}
        ${isSupervisor && state.approvalTab === 'ba' ? '<button type="button" class="btn btn-primary" id="btn-new-ba">+ Buat BA Penyesuaian</button>' : ''}
      </div>
    </div>

    ${curMonthClosed ? `<div class="inline-alert inline-alert--danger">Periode ${escapeHtml(formatMonthID(getTodayISO().slice(0, 7)))} berstatus <strong>DITUTUP</strong>. Transaksi pada periode tersebut bersifat read-only.</div>` : ''}

    <div class="tabs">
      <button type="button" class="tab-btn ${state.approvalTab === 'pp' ? 'active' : ''}" data-approval-tab="pp">Permintaan Pembelian (PP)</button>
      <button type="button" class="tab-btn ${state.approvalTab === 'ba' ? 'active' : ''}" data-approval-tab="ba">Berita Acara (BA) Penyesuaian</button>
    </div>

    ${state.approvalTab === 'pp' ? `
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>No. PP (Versi)</th><th>Tanggal</th><th>BBM &amp; Volume</th><th>Supplier</th><th>Status</th><th>Catatan / Alasan</th><th>Aksi</th></tr></thead>
            <tbody>
              ${state.pps.map(p => {
                const rowCls = `${p.status === 'DIREVISI' ? 'row-reversed' : ''} ${state.highlightDocId === p.id ? 'row-highlight' : ''}`;
                const canApprove = isOwner && canTransition('PP', p.status, 'DISETUJUI');
                const canReject = isOwner && canTransition('PP', p.status, 'DITOLAK');
                const canSubmitDraft = isSupervisor && canTransition('PP', p.status, 'DIAJUKAN');
                const canRevise = isSupervisor && canTransition('PP', p.status, 'DIREVISI');
                return `
                  <tr class="${rowCls}" id="doc-row-${escapeHtml(p.id)}">
                    <td class="tabular">
                      <strong>${escapeHtml(p.id)}</strong>
                      ${p.parentId ? `<div class="form-hint">Revisi dari ${escapeHtml(p.parentId)}</div>` : ''}
                      ${p.revisedToId ? `<div class="form-hint">Direvisi ke ${escapeHtml(p.revisedToId)}</div>` : ''}
                    </td>
                    <td>${escapeHtml(p.date)}</td>
                    <td class="tabular">${escapeHtml(p.fuel)} · ${fmtNum(p.qty)} L</td>
                    <td>${escapeHtml(p.supplier)}</td>
                    <td>${docBadge(p.status)}</td>
                    <td class="text-muted">
                      ${p.rejectReason ? `<div class="text-ember">Alasan tolak: ${escapeHtml(p.rejectReason)}</div>` : ''}
                      <div>${escapeHtml(p.note || '')}</div>
                    </td>
                    <td>
                      <div class="action-row">
                        ${canApprove ? `<button type="button" class="btn btn-primary btn-sm" data-approve-pp="${escapeHtml(p.id)}">Setujui</button>` : ''}
                        ${canReject ? `<button type="button" class="btn btn-destructive btn-sm" data-reject-pp="${escapeHtml(p.id)}">Tolak</button>` : ''}
                        ${canSubmitDraft ? `<button type="button" class="btn btn-primary btn-sm" data-submit-pp="${escapeHtml(p.id)}">Ajukan</button>` : ''}
                        ${canRevise ? `<button type="button" class="btn btn-secondary btn-sm" data-revise-pp="${escapeHtml(p.id)}">Revisi</button>` : ''}
                        ${!canApprove && !canReject && !canSubmitDraft && !canRevise ? '<span class="text-muted">—</span>' : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>No. BA</th><th>Tanggal</th><th>Tangki</th><th>Teoritis / Fisik</th><th>Selisih</th><th>Saldo Sebelum → Sesudah</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${state.bas.map(b => {
                const rowCls = state.highlightDocId === b.id ? 'row-highlight' : '';
                const canApprove = isOwner && canTransition('BA', b.status, 'DISETUJUI');
                const canReject = isOwner && canTransition('BA', b.status, 'DITOLAK');
                return `
                  <tr class="${rowCls}" id="doc-row-${escapeHtml(b.id)}">
                    <td class="tabular">
                      <strong>${escapeHtml(b.id)}</strong>
                      ${b.rejectReason ? `<div class="form-hint text-ember">Ditolak: ${escapeHtml(b.rejectReason)}</div>` : ''}
                      ${b.reason ? `<div class="form-hint">${escapeHtml(b.reason)}</div>` : ''}
                    </td>
                    <td>${escapeHtml(b.date)}</td>
                    <td>${escapeHtml(b.tank)}</td>
                    <td class="tabular">${fmtNum(b.teoritis)} / ${fmtNum(b.fisik)} L</td>
                    <td class="tabular ${b.selisih < 0 ? 'text-ember' : ''}"><strong>${b.selisih > 0 ? '+' : ''}${fmtNum(b.selisih)} L</strong></td>
                    <td class="tabular">
                      ${b.beforeBalance !== null && b.afterBalance !== null
                        ? `${fmtNum(b.beforeBalance)} L → <strong>${fmtNum(b.afterBalance)} L</strong>`
                        : '<span class="text-muted">—</span>'}
                    </td>
                    <td>${docBadge(b.status)}</td>
                    <td>
                      <div class="action-row">
                        ${canApprove ? `<button type="button" class="btn btn-primary btn-sm" data-approve-ba="${escapeHtml(b.id)}">Setujui</button>` : ''}
                        ${canReject ? `<button type="button" class="btn btn-destructive btn-sm" data-reject-ba="${escapeHtml(b.id)}">Tolak</button>` : ''}
                        ${!canApprove && !canReject ? '<span class="text-muted">—</span>' : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `}
  `;
}

function renderPurchaseOrders() {
  // PP disetujui yang belum memiliki PO aktif (selain PO yang sudah dibatalkan/void)
  const readyPPs = state.pps.filter(p => p.status === 'DISETUJUI' && !state.pos.some(po => po.ppId === p.id && po.status !== 'DIBATALKAN'));
  const filteredPOs = state.pos.filter(po => state.poFilter === 'Semua' || po.status === state.poFilter);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Daftar &amp; Cetak PO</h1>
        <p class="page-subtitle">Terbitkan PO dengan snapshot harga berlaku, cetak 3 rangkap, dan batalkan (Void) beralasan sebelum ada BPB (KP-03).</p>
      </div>
    </div>

    ${readyPPs.length > 0 ? `
      <div class="card mb-20">
        <div class="card-header"><div class="card-title">PP Disetujui — Siap Terbit PO</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>No. PP</th><th>BBM</th><th>Volume</th><th>Harga Berlaku</th><th>Supplier</th><th>Aksi</th></tr></thead>
            <tbody>
              ${readyPPs.map(p => {
                const tank = state.tanks.find(t => t.fuel === p.fuel);
                const pr = getActivePriceRecord(tank, getTodayISO());
                return `
                  <tr>
                    <td class="tabular"><strong>${escapeHtml(p.id)}</strong></td>
                    <td>${escapeHtml(p.fuel)}</td>
                    <td class="tabular">${fmtNum(p.qty)} L</td>
                    <td class="tabular">${fmtRp(pr.price)}/L <div class="form-hint">Sejak ${escapeHtml(formatDateID(pr.effectiveDate))}</div></td>
                    <td>${escapeHtml(p.supplier)}</td>
                    <td>${state.role === 'Admin' ? `<button type="button" class="btn btn-primary btn-sm" data-issue-po="${escapeHtml(p.id)}">Terbitkan PO</button>` : '<span class="text-muted">Khusus Admin</span>'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    <div class="card">
      <div class="toolbar">
        <div class="card-title">Riwayat Purchase Order (PO)</div>
        <select class="select" style="width:auto;" id="po-status-filter">
          <option value="Semua" ${state.poFilter === 'Semua' ? 'selected' : ''}>Semua Status</option>
          <option value="TERBIT" ${state.poFilter === 'TERBIT' ? 'selected' : ''}>Menunggu Pengiriman</option>
          <option value="TERIMA_SEBAGIAN" ${state.poFilter === 'TERIMA_SEBAGIAN' ? 'selected' : ''}>Terima Sebagian</option>
          <option value="SELESAI" ${state.poFilter === 'SELESAI' ? 'selected' : ''}>Selesai</option>
          <option value="DIBATALKAN" ${state.poFilter === 'DIBATALKAN' ? 'selected' : ''}>Dibatalkan</option>
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. PO</th><th>Ref. PP</th><th>Tanggal</th><th>BBM &amp; Volume</th><th>Harga / L</th><th>Status</th><th>Alasan Void / Keterangan</th><th>Aksi</th></tr></thead>
          <tbody>
            ${filteredPOs.map(po => {
              const hasBpb = hasAnyBPBForPO(po.id);
              const canVoid = state.role === 'Admin' && canTransition('PO', po.status, 'DIBATALKAN') && !hasBpb;
              const rowCls = state.highlightDocId === po.id ? 'row-highlight' : '';
              return `
                <tr class="${rowCls}" id="doc-row-${escapeHtml(po.id)}">
                  <td class="tabular"><strong>${escapeHtml(po.id)}</strong></td>
                  <td class="tabular">${escapeHtml(po.ppId)}</td>
                  <td>${escapeHtml(po.date)}</td>
                  <td class="tabular">${escapeHtml(po.fuel)} · ${fmtNum(po.qty)} L</td>
                  <td class="tabular">${fmtRp(po.unitPrice)} <div class="form-hint">${fmtRp(po.qty * po.unitPrice)}</div></td>
                  <td>${docBadge(po.status)}</td>
                  <td>${po.voidReason ? `<span class="text-ember">Void: ${escapeHtml(po.voidReason)}</span>${po.voidedAt ? `<div class="form-hint">${escapeHtml(po.voidedBy || '')} · ${escapeHtml(po.voidedAt)}</div>` : ''}` : (hasBpb ? '<span class="text-muted">Sudah memiliki BPB</span>' : '<span class="text-muted">—</span>')}</td>
                  <td>
                    <div class="action-row">
                      <button type="button" class="btn btn-outline btn-sm" data-print-po="${escapeHtml(po.id)}">Cetak 3 Rangkap</button>
                      ${canVoid ? `<button type="button" class="btn btn-destructive btn-sm" data-void-po="${escapeHtml(po.id)}">Void</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderBPB() {
  const openPOs = state.pos.filter(p => p.status === 'TERBIT' || p.status === 'TERIMA_SEBAGIAN');
  const selectedPO = openPOs.find(p => p.id === state.bpbDraft.poId) || openPOs[0] || null;
  const matchedTank = selectedPO
    ? (state.tanks.find(t => t.id === state.bpbDraft.tankId) || state.tanks.find(t => t.fuel === selectedPO.fuel) || state.tanks[0])
    : (state.tanks.find(t => t.id === state.bpbDraft.tankId) || state.tanks[0]);
  const defaultBefore = matchedTank ? matchedTank.current : 0;
  const defaultDoQty = selectedPO ? (getRemainingPOQty(selectedPO.id) || selectedPO.qty) : 0;
  const defaultAfter = defaultBefore + defaultDoQty;
  const canCreateBpb = state.role === 'Pengawas';
  const curMonthClosed = isPeriodClosed(getTodayISO());

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Penerimaan BBM (BPB) &amp; Input Faktur</h1>
        <p class="page-subtitle">Validasi kapasitas tangki (T-08), selisih DO vs ukur / status DITAHAN (KP-05), pembalikan (KP-04), cetak 2 lembar, dan faktur supplier.</p>
      </div>
    </div>

    ${curMonthClosed ? `<div class="inline-alert inline-alert--danger">Periode ${escapeHtml(formatMonthID(getTodayISO().slice(0, 7)))} berstatus <strong>DITUTUP</strong>. Transaksi pada periode tersebut bersifat read-only.</div>` : ''}

    <div class="tabs">
      <button type="button" class="tab-btn ${state.bpbTab === 'bpb' ? 'active' : ''}" data-bpb-tab="bpb">Form &amp; Riwayat BPB</button>
      <button type="button" class="tab-btn ${state.bpbTab === 'faktur' ? 'active' : ''}" data-bpb-tab="faktur">Pencocokan &amp; Faktur</button>
    </div>

    ${state.bpbTab === 'bpb' && canCreateBpb ? `
      <div class="card mb-20">
        <div class="card-header">
          <div>
            <div class="card-title">Catat Penerimaan BBM Baru (BPB)</div>
            <div class="card-desc">Jika |Volume Ukur Masuk − Volume DO| melewati toleransi penerimaan tangki, BPB disimpan sebagai <strong>Ditahan</strong> (stok tidak bertambah).</div>
          </div>
        </div>
        ${openPOs.length === 0 ? '<div class="inline-alert">Tidak ada PO berstatus Menunggu Pengiriman atau Terima Sebagian.</div>' : `
          <form id="form-bpb" class="grid-3">
            <div class="form-group">
              <label class="form-label" for="bpb-po">Nomor PO</label>
              <select class="select" id="bpb-po">
                ${openPOs.map(p => `<option value="${escapeHtml(p.id)}" ${selectedPO && p.id === selectedPO.id ? 'selected' : ''}>${escapeHtml(p.id)} (${escapeHtml(p.fuel)} · sisa ${fmtNum(getRemainingPOQty(p.id))} L)</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="bpb-do">Nomor Surat Jalan (DO)</label>
              <input class="input" id="bpb-do" placeholder="DO-99120" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpb-date">Tanggal Penerimaan</label>
              <input class="input" id="bpb-date" type="date" value="${getTodayISO()}" max="${getTodayISO()}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpb-tank">Tangki Tujuan</label>
              <select class="select" id="bpb-tank">
                ${state.tanks.map(t => `<option value="${escapeHtml(t.id)}" ${matchedTank && t.id === matchedTank.id ? 'selected' : ''}>${escapeHtml(t.id)} — ${escapeHtml(t.fuel)} (Stok: ${fmtNum(t.current)} / Kap: ${fmtNum(t.capacity)} L)</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="bpb-do-qty">Volume DO (L)</label>
              <input class="input tabular" id="bpb-do-qty" type="number" min="1" step="0.01" value="${defaultDoQty}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="bpb-before">Ukur Sebelum Bongkar (L)</label>
              <input class="input tabular" id="bpb-before" type="number" min="0" step="0.01" value="${defaultBefore}" required />
              <div class="form-hint" id="bpb-before-hint">Otomatis dari stok sistem tangki terpilih.</div>
            </div>
            <div class="form-group">
              <label class="form-label" for="bpb-after">Ukur Sesudah Bongkar (L)</label>
              <input class="input tabular" id="bpb-after" type="number" min="0" step="0.01" value="${defaultAfter}" required />
              <div class="form-hint">Otomatis dari sebelum + DO (dapat diubah manual).</div>
            </div>
            <div class="form-group">
              <label class="form-label" for="bpb-note">Catatan</label>
              <input class="input" id="bpb-note" placeholder="Kondisi segel / catatan bongkar" />
            </div>
            <div class="form-group" style="display:flex;align-items:flex-end;">
              <button type="submit" class="btn btn-primary btn-block">Simpan BPB</button>
            </div>
            <div id="bpb-live-preview" class="inline-alert form-span-full" style="margin-bottom:0;"></div>
          </form>
        `}
      </div>
    ` : ''}

    <div class="card">
      <div class="card-header"><div class="card-title">Riwayat BPB ${state.bpbTab === 'faktur' ? '&amp; Status Pencocokan Faktur' : ''}</div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. BPB</th><th>PO / DO / Tgl</th><th>Tangki</th><th>DO vs Ukur</th><th>Selisih</th><th>Status BPB</th><th>Faktur</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.bpbs.map(b => {
              const rowCls = `${b.status === 'DIBALIKKAN' ? 'row-reversed' : ''} ${state.highlightDocId === b.id ? 'row-highlight' : ''}`;
              const isOverTol = Math.abs(b.selisihPenerimaan || 0) > (b.tolerance || 0);
              const canRelease = state.role === 'Pemilik SPBU' && b.status === 'DITAHAN' && canTransition('BPB', b.status, 'TERSIMPAN');
              const canReturn = state.role === 'Pemilik SPBU' && b.status === 'DITAHAN' && canTransition('BPB', b.status, 'DIBALIKKAN');
              const canHold = state.role === 'Pemilik SPBU' && b.status === 'TERSIMPAN' && canTransition('BPB', b.status, 'DITAHAN');
              const canReverse = state.role === 'Pengawas' && b.status === 'TERSIMPAN' && canTransition('BPB', b.status, 'DIBALIKKAN');
              const canAddInv = state.role === 'Admin' && b.status === 'TERSIMPAN' && !b.invoiced;
              return `
                <tr class="${rowCls}" id="doc-row-${escapeHtml(b.id)}">
                  <td class="tabular">
                    <strong>${escapeHtml(b.id)}</strong>
                    ${b.reversedById ? `<div class="form-hint text-ember">Dibalik oleh ${escapeHtml(b.reversedById)}</div>` : ''}
                    ${b.holdReason && b.status === 'DITAHAN' ? `<div class="form-hint text-ember">${escapeHtml(b.holdReason)}</div>` : ''}
                    ${b.decisionNote ? `<div class="form-hint">Keputusan: ${escapeHtml(b.decisionNote)}</div>` : ''}
                  </td>
                  <td class="tabular">${escapeHtml(b.poId)} · ${escapeHtml(b.doNo)}<div class="form-hint">${escapeHtml(b.date)}</div></td>
                  <td>${escapeHtml(b.tank)} (${escapeHtml(b.fuel)})</td>
                  <td class="tabular">DO ${fmtNum(b.doQty)} L<div class="form-hint">Ukur +${fmtNum(b.qty)} L (${fmtNum(b.before)}→${fmtNum(b.after)})</div></td>
                  <td class="tabular ${isOverTol ? 'text-ember' : ''}"><strong>${b.selisihPenerimaan > 0 ? '+' : ''}${fmtNum(b.selisihPenerimaan || 0)} L</strong><div class="form-hint">Tol ±${fmtNum(b.tolerance || 0)} L</div></td>
                  <td>${docBadge(b.status)}<div class="form-hint">${b.stockApplied ? 'Stok masuk' : 'Stok belum masuk'}</div></td>
                  <td>${b.status === 'DIBALIKKAN' ? '<span class="text-muted">Dibatalkan</span>' : (b.invoiced ? '<span class="badge badge-solid">Sudah difaktur</span>' : (b.status === 'DITAHAN' ? '<span class="text-muted">Menunggu keputusan</span>' : '<span class="badge badge-outline">Belum difaktur</span>'))}</td>
                  <td>
                    <div class="action-row">
                      <button type="button" class="btn btn-outline btn-sm" data-print-bpb="${escapeHtml(b.id)}">Cetak BPB</button>
                      ${canRelease ? `<button type="button" class="btn btn-primary btn-sm" data-release-bpb="${escapeHtml(b.id)}">Lepas / Terima</button>` : ''}
                      ${canReturn ? `<button type="button" class="btn btn-destructive btn-sm" data-return-bpb="${escapeHtml(b.id)}">Kembalikan</button>` : ''}
                      ${canHold ? `<button type="button" class="btn btn-destructive btn-sm" data-hold-bpb="${escapeHtml(b.id)}">Tahan</button>` : ''}
                      ${canAddInv ? `<button type="button" class="btn btn-primary btn-sm" data-add-inv="${escapeHtml(b.id)}">Input Faktur</button>` : ''}
                      ${canReverse ? `<button type="button" class="btn btn-destructive btn-sm" data-reverse-bpb="${escapeHtml(b.id)}">Buat Pembalikan</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMeter() {
  const activePumps = state.pump_tank_map.filter(p => p.status === 'Aktif');
  const firstPump = activePumps[0];
  const lastRecap = firstPump
    ? state.salesRecaps.find(r => r.pumpId === firstPump.id && r.status === 'TERSIMPAN')
    : null;
  const defaultStart = lastRecap ? lastRecap.meterEnd : 0;
  const today = getTodayISO();

  // Agregasi penjualan hari ini per tangki dari salesRecaps (hanya yang TERSIMPAN)
  const aggByTank = state.tanks.map(t => {
    const qty = state.salesRecaps
      .filter(r => r.tankId === t.id && r.dateISO === today && r.status === 'TERSIMPAN')
      .reduce((sum, r) => sum + r.qty, 0);
    return { ...t, soldToday: qty };
  });

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Input Meter Pompa &amp; Ukur Tangki</h1>
        <p class="page-subtitle">Pilih pompa &amp; tanggal (input susulan ditandai), agregasi per tangki, konversi dipstick, dan pembalikan (KP-04).</p>
      </div>
    </div>

    <div class="grid-3 mb-20">
      ${aggByTank.map(t => `
        <div class="card">
          <div class="caption-label">Penjualan Hari Ini · ${escapeHtml(t.id)} (${escapeHtml(t.fuel)})</div>
          <div class="stat-value stat-value--sm mt-12">${fmtNum(t.soldToday)} L</div>
          <p class="form-hint">Stok sistem: <strong class="${t.current < 0 ? 'text-ember' : ''} tabular">${fmtNum(t.current)} L</strong></p>
        </div>
      `).join('')}
    </div>

    <div class="grid-2 mb-20">
      <div class="card">
        <div class="card-header"><div class="card-title">Catat Meter Pompa Harian</div></div>
        <div id="meter-date-status" class="inline-alert hidden"></div>
        <form id="form-meter">
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="meter-date">Tanggal Penjualan</label>
              <input class="input" id="meter-date" type="date" value="${today}" max="${today}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="meter-pump">Pompa / Nozzle</label>
              <select class="select" id="meter-pump" required>
                ${activePumps.map(p => {
                  const t = state.tanks.find(x => x.id === p.tankId);
                  return `<option value="${escapeHtml(p.id)}">${escapeHtml(p.id)} — ${escapeHtml(p.name)} → ${escapeHtml(p.tankId)} (${escapeHtml(p.fuel)}, stok ${fmtNum(t ? t.current : 0)} L)</option>`;
                }).join('')}
              </select>
            </div>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="meter-start">Meter Awal</label>
              <input class="input tabular" id="meter-start" type="number" min="0" step="0.01" value="${defaultStart}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="meter-end">Meter Akhir</label>
              <input class="input tabular" id="meter-end" type="number" min="0" step="0.01" value="${defaultStart}" required />
            </div>
          </div>
          <div id="meter-preview" class="form-hint mb-16"></div>
          <button type="submit" class="btn btn-primary btn-block" id="btn-submit-meter">Simpan Penjualan Harian</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Konversi Dipstick &amp; Simpan Hasil Ukur Tangki</div></div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label" for="dip-date">Tanggal Ukur</label>
            <input class="input" id="dip-date" type="date" value="${today}" max="${today}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="dip-tank">Tangki</label>
            <select class="select" id="dip-tank">
              ${state.tanks.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.id)} — ${escapeHtml(t.fuel)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="dip-cm">Tinggi Ukur (cm)</label>
          <input class="input tabular" id="dip-cm" type="number" min="0" step="0.1" value="100" />
        </div>
        <div class="action-row">
          <button type="button" class="btn btn-secondary" id="btn-calc-dip" style="flex:1;">Konversi ke Liter</button>
          <button type="button" class="btn btn-primary" id="btn-save-dip" style="flex:1;">Simpan Hasil Ukur</button>
        </div>
        <p id="dip-result" class="form-hint mt-12">Masukkan tinggi ukur untuk melihat estimasi volume berdasarkan tabel kalibrasi.</p>
      </div>
    </div>

    <div class="card mb-20">
      <div class="card-header"><div class="card-title">Riwayat Rekap Meter Pompa (Tersimpan — Koreksi Hanya Lewat Pembalikan)</div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID Rekap</th><th>Tanggal</th><th>Pompa → Tangki</th><th>Meter Awal / Akhir</th><th>Volume</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.salesRecaps.map(r => {
              const rowCls = r.status === 'DIBALIKKAN' ? 'row-reversed' : '';
              const canRev = state.role === 'Pengawas' && canTransition('REKAP', r.status, 'DIBALIKKAN');
              return `
                <tr class="${rowCls}">
                  <td class="tabular">
                    <strong>${escapeHtml(r.id)}</strong>
                    ${r.reversedById ? `<div class="form-hint text-ember">Dibalik oleh ${escapeHtml(r.reversedById)}</div>` : ''}
                  </td>
                  <td>
                    ${escapeHtml(r.date)}
                    ${r.isLate ? '<div><span class="badge badge-soft">Input susulan</span></div>' : ''}
                  </td>
                  <td>${escapeHtml(r.pumpId)} → ${escapeHtml(r.tankId)} (${escapeHtml(r.fuel)})</td>
                  <td class="tabular">${fmtNum(r.meterStart)} → ${fmtNum(r.meterEnd)}</td>
                  <td class="tabular"><strong>${fmtNum(r.qty)} L</strong>${r.overStockFlag ? `<div class="form-hint text-ember">Melebihi stok (${fmtNum(r.overStockDiff)} L)</div>` : ''}</td>
                  <td>${docBadge(r.status)}</td>
                  <td>${canRev ? `<button type="button" class="btn btn-destructive btn-sm" data-reverse-rekap="${escapeHtml(r.id)}">Buat Pembalikan</button>` : '<span class="text-muted">—</span>'}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><div class="card-title">Riwayat Hasil Ukur Fisik Tangki</div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID Ukur</th><th>Tanggal</th><th>Tangki</th><th>Tinggi / Fisik</th><th>Teoritis / Selisih</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.tankMeasurements.map(m => {
              const rowCls = m.status === 'DIBALIKKAN' ? 'row-reversed' : '';
              const canRev = state.role === 'Pengawas' && canTransition('UKUR', m.status, 'DIBALIKKAN');
              const over = Math.abs(m.variance) > m.tolerance;
              return `
                <tr class="${rowCls}">
                  <td class="tabular">
                    <strong>${escapeHtml(m.id)}</strong>
                    ${m.reversedById ? `<div class="form-hint text-ember">Dibalik oleh ${escapeHtml(m.reversedById)}</div>` : ''}
                  </td>
                  <td>
                    ${escapeHtml(m.date)}
                    ${m.isLate ? '<div><span class="badge badge-soft">Input susulan</span></div>' : ''}
                  </td>
                  <td>${escapeHtml(m.tankId)} (${escapeHtml(m.fuel)})</td>
                  <td class="tabular">${fmtNum(m.dipCm)} cm · ${fmtNum(m.physicalLiter)} L</td>
                  <td class="tabular">${fmtNum(m.theoreticalLiter)} L / <strong class="${over ? 'text-ember' : ''}">${m.variance > 0 ? '+' : ''}${fmtNum(m.variance)} L</strong></td>
                  <td>${docBadge(m.status)}</td>
                  <td>${canRev ? `<button type="button" class="btn btn-destructive btn-sm" data-reverse-ukur="${escapeHtml(m.id)}">Buat Pembalikan</button>` : '<span class="text-muted">—</span>'}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderPayables() {
  const activePayables = state.payables.filter(p => p.status !== 'DIBATALKAN');
  const totalHutang = activePayables.reduce((acc, p) => acc + Math.max(0, p.total - p.paid), 0);
  // [T-23] Dihitung dari tanggal & sisa tagihan, bukan status tersimpan
  const jatuhTempo = activePayables.filter(isInvoiceOverdue).reduce((acc, p) => acc + (p.total - p.paid), 0);
  const terbayar = activePayables.reduce((acc, p) => acc + p.paid, 0);

  const filtered = state.payables.filter(p => {
    if (state.payableFilter === 'Semua') return true;
    if (state.payableFilter === 'OVERDUE') return isInvoiceOverdue(p);
    return p.status === state.payableFilter;
  });

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Hutang &amp; Pembayaran BKK</h1>
        <p class="page-subtitle">Status faktur sesuai mesin status (Belum Lunas / Sebagian Dibayar / Lunas / Dibatalkan); penanda <strong>Jatuh Tempo</strong> dihitung terpisah dari tanggal.</p>
      </div>
    </div>

    <div class="grid-3 mb-20">
      <div class="card"><div class="caption-label">Total Sisa Hutang Aktif</div><div class="stat-value stat-value--sm mt-12">${fmtRp(totalHutang)}</div></div>
      <div class="card"><div class="caption-label">Melewati Jatuh Tempo</div><div class="stat-value stat-value--sm stat-value--ember mt-12">${fmtRp(jatuhTempo)}</div></div>
      <div class="card"><div class="caption-label">Total Sudah Dibayar</div><div class="stat-value stat-value--sm mt-12">${fmtRp(terbayar)}</div></div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="card-title">Daftar Faktur Supplier</div>
        <select class="select" style="width:auto;" id="payable-filter-select">
          <option value="Semua" ${state.payableFilter === 'Semua' ? 'selected' : ''}>Semua Faktur</option>
          <option value="OVERDUE" ${state.payableFilter === 'OVERDUE' ? 'selected' : ''}>Penanda: Jatuh Tempo</option>
          <option value="TERCATAT" ${state.payableFilter === 'TERCATAT' ? 'selected' : ''}>Belum Lunas</option>
          <option value="SEBAGIAN_DIBAYAR" ${state.payableFilter === 'SEBAGIAN_DIBAYAR' ? 'selected' : ''}>Sebagian Dibayar</option>
          <option value="LUNAS" ${state.payableFilter === 'LUNAS' ? 'selected' : ''}>Lunas</option>
          <option value="DIBATALKAN" ${state.payableFilter === 'DIBATALKAN' ? 'selected' : ''}>Dibatalkan</option>
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. Faktur</th><th>Supplier / PO</th><th>Jatuh Tempo</th><th>Sisa Tagihan</th><th>Status &amp; Penanda</th><th>Aksi</th></tr></thead>
          <tbody>
            ${filtered.map(p => {
              const sisa = p.status === 'DIBATALKAN' ? 0 : Math.max(0, p.total - p.paid);
              const canPay = state.role === 'Admin' && sisa > 0 && canTransition('FAKTUR', p.status, 'LUNAS');
              const rowCls = `${p.status === 'DIBATALKAN' ? 'row-reversed' : ''} ${state.highlightDocId === p.id ? 'row-highlight' : ''}`;
              return `
                <tr class="${rowCls}" id="doc-row-${escapeHtml(p.id)}">
                  <td class="tabular">
                    <strong>${escapeHtml(p.id)}</strong>
                    ${p.bpbId ? `<div class="form-hint">BPB: ${escapeHtml(p.bpbId)}</div>` : ''}
                    ${p.cancelReason ? `<div class="form-hint text-ember">${escapeHtml(p.cancelReason)}</div>` : ''}
                  </td>
                  <td>${escapeHtml(p.supplier)}<div class="form-hint tabular">${escapeHtml(p.poId)} · @${fmtRp(p.unitPrice)}/L</div></td>
                  <td class="tabular">${escapeHtml(formatDateID(p.due))}</td>
                  <td class="tabular"><strong>${fmtRp(sisa)}</strong><div class="form-hint">Total ${fmtRp(p.total)} · Dibayar ${fmtRp(p.paid)}</div></td>
                  <td>${invoiceBadges(p)}</td>
                  <td>
                    <div class="action-row">
                      ${canPay ? `<button type="button" class="btn btn-primary btn-sm" data-pay-inv="${escapeHtml(p.id)}">Bayar</button>` : ''}
                      <button type="button" class="btn btn-outline btn-sm" data-print-bkk="${escapeHtml(p.id)}">Cetak BKK</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// [T-14] Helper perhitungan baris laporan FR-17, FR-18, FR-19
function buildReportData() {
  const { bulan, bbm, tangki } = state.reportFilter;
  const matchFuelTank = (fuel, tankId) =>
    (bbm === 'Semua' || fuel === bbm) && (tangki === 'Semua' || tankId === tangki);
  const matchMonth = (iso) => !bulan || String(iso || '').startsWith(bulan);

  const kartuRows = state.ledger.filter(r => matchMonth(r.dateISO) && matchFuelTank(r.fuel, r.tank));

  // FR-17: Persediaan & Mutasi per tangki pada bulan terpilih
  const fr17Rows = state.tanks.filter(t => matchFuelTank(t.fuel, t.id)).map(t => {
    const inMonth = state.ledger.filter(r => r.tank === t.id && matchMonth(r.dateISO));
    const afterMonthDelta = state.ledger
      .filter(r => r.tank === t.id && bulan && r.dateISO > `${bulan}-31`)
      .reduce((s, r) => s + Number(r.delta || 0), 0);
    const endBalance = t.current - afterMonthDelta;
    const netMonthDelta = inMonth.reduce((s, r) => s + Number(r.delta || 0), 0);
    const startBalance = endBalance - netMonthDelta;
    const penerimaan = inMonth.filter(r => r.type === 'PENERIMAAN').reduce((s, r) => s + r.delta, 0);
    const penjualan = inMonth.filter(r => r.type === 'PENJUALAN').reduce((s, r) => s + (-r.delta), 0);
    const penyesuaian = inMonth.filter(r => r.type === 'PENYESUAIAN').reduce((s, r) => s + r.delta, 0);
    const pembalikan = inMonth.filter(r => r.type === 'PEMBALIKAN').reduce((s, r) => s + r.delta, 0);
    return { tank: t.id, fuel: t.fuel, startBalance, penerimaan, penjualan, penyesuaian, pembalikan, endBalance, capacity: t.capacity };
  });

  // FR-18: Penerimaan, Pembelian & Hutang
  const fr18PO = state.pos.filter(p => matchMonth(p.dateISO) && (bbm === 'Semua' || p.fuel === bbm));
  const fr18BPB = state.bpbs.filter(b => matchMonth(b.dateISO) && matchFuelTank(b.fuel, b.tank));
  const fr18Inv = state.payables.filter(inv => {
    if (!matchMonth(inv.dateISO)) return false;
    if (bbm === 'Semua' && tangki === 'Semua') return true;
    const linkedPo = state.pos.find(p => p.id === inv.poId);
    const linkedBpb = inv.bpbId ? state.bpbs.find(b => b.id === inv.bpbId) : null;
    if (linkedBpb) return matchFuelTank(linkedBpb.fuel, linkedBpb.tank);
    return linkedPo ? (bbm === 'Semua' || linkedPo.fuel === bbm) : true;
  });

  // FR-19: Selisih & Susut (ukur tangki + selisih penerimaan BPB + semua BA termasuk DITOLAK + temuan stok minus)
  const fr19Rows = [];
  state.tankMeasurements.filter(m => matchMonth(m.dateISO) && matchFuelTank(m.fuel, m.tankId)).forEach(m => {
    fr19Rows.push({
      dateISO: m.dateISO, date: m.date, source: 'Ukur Tangki', ref: m.id, tank: m.tankId, fuel: m.fuel,
      expected: m.theoreticalLiter, actual: m.physicalLiter, diff: m.variance, tolerance: m.tolerance,
      status: statusLabel(m.status), note: m.isLate ? 'Input susulan' : (Math.abs(m.variance) > m.tolerance ? 'Melewati toleransi' : 'Dalam toleransi')
    });
  });
  state.bpbs.filter(b => matchMonth(b.dateISO) && matchFuelTank(b.fuel, b.tank)).forEach(b => {
    fr19Rows.push({
      dateISO: b.dateISO, date: b.date, source: 'Penerimaan BPB', ref: b.id, tank: b.tank, fuel: b.fuel,
      expected: b.doQty, actual: b.qty, diff: b.selisihPenerimaan || 0, tolerance: b.tolerance || 0,
      status: statusLabel(b.status), note: Math.abs(b.selisihPenerimaan || 0) > (b.tolerance || 0) ? 'Melewati toleransi' : 'Dalam toleransi'
    });
  });
  state.bas.filter(b => matchMonth(b.dateISO) && matchFuelTank(b.fuel, b.tankId)).forEach(b => {
    fr19Rows.push({
      dateISO: b.dateISO, date: b.date, source: 'BA Penyesuaian', ref: b.id, tank: b.tankId, fuel: b.fuel,
      expected: b.teoritis, actual: b.fisik, diff: b.selisih, tolerance: b.tolerance,
      status: statusLabel(b.status), note: b.status === 'DITOLAK' ? `Ditolak (tetap dalam pantauan): ${b.rejectReason}` : b.reason
    });
  });
  state.findings.filter(f => matchMonth(f.dateISO) && matchFuelTank(f.fuel, f.tankId)).forEach(f => {
    fr19Rows.push({
      dateISO: f.dateISO, date: f.date, source: 'Temuan Penjualan > Stok', ref: f.id, tank: f.tankId, fuel: f.fuel,
      expected: f.stockBefore, actual: f.stockAfter, diff: f.diff, tolerance: 0,
      status: 'Perlu BA', note: f.note
    });
  });
  fr19Rows.sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  return { kartuRows, fr17Rows, fr18PO, fr18BPB, fr18Inv, fr19Rows };
}

function renderReports() {
  const { bulan, bbm, tangki } = state.reportFilter;
  const period = getPeriod(bulan || getTodayISO().slice(0, 7));
  const isOwner = state.role === 'Pemilik SPBU';
  const data = buildReportData();

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Kartu Stok Digital &amp; Pusat Laporan</h1>
        <p class="page-subtitle">FR-16 s/d FR-19, filter bulan, ekspor CSV per tab, serta penutupan periode bulanan (T-15).</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-outline" id="btn-export-csv">Ekspor CSV (${state.reportTab.toUpperCase()})</button>
        <button type="button" class="btn btn-primary" id="btn-print-report">Cetak / PDF</button>
      </div>
    </div>

    <!-- [T-15] Kontrol Penutupan Periode Bulanan -->
    <div class="card mb-20">
      <div class="card-header" style="margin-bottom:6px;">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="card-title">Status Periode ${escapeHtml(formatMonthID(period.month))} (${escapeHtml(period.month)})</span>
            ${docBadge(period.status)}
          </div>
          <div class="card-desc">
            ${period.status === 'DITUTUP'
              ? `Ditutup oleh ${escapeHtml(period.closedBy || '-')} pada ${escapeHtml(period.closedAt || '-')}. Semua transaksi dalam periode ini read-only.`
              : 'Periode masih terbuka untuk pencatatan transaksi dan pembalikan.'}
          </div>
        </div>
        <div class="action-row">
          ${isOwner && canTransition('PERIODE', period.status, 'DITUTUP')
            ? `<button type="button" class="btn btn-destructive btn-sm" id="btn-close-period">Tutup Periode</button>` : ''}
          ${isOwner && canTransition('PERIODE', period.status, 'TERBUKA')
            ? `<button type="button" class="btn btn-primary btn-sm" id="btn-reopen-period">Buka Kembali Periode</button>` : ''}
          ${!isOwner ? '<span class="text-muted" style="font-size:12px;">Kontrol khusus Pemilik</span>' : ''}
        </div>
      </div>
      ${period.logs.length > 0 ? `
        <div class="form-hint mt-12">
          Riwayat terakhir: ${period.logs.map(l => `[${escapeHtml(l.timestamp)}] ${escapeHtml(l.action)} oleh ${escapeHtml(l.user)}${l.reason ? ` — "${escapeHtml(l.reason)}"` : ''}`).join(' | ')}
        </div>
      ` : ''}
    </div>

    <div class="tabs">
      <button type="button" class="tab-btn ${state.reportTab === 'kartu' ? 'active' : ''}" data-report-tab="kartu">Kartu Stok Digital (FR-16)</button>
      <button type="button" class="tab-btn ${state.reportTab === 'fr17' ? 'active' : ''}" data-report-tab="fr17">Persediaan &amp; Mutasi (FR-17)</button>
      <button type="button" class="tab-btn ${state.reportTab === 'fr18' ? 'active' : ''}" data-report-tab="fr18">Penerimaan, Pembelian &amp; Hutang (FR-18)</button>
      <button type="button" class="tab-btn ${state.reportTab === 'fr19' ? 'active' : ''}" data-report-tab="fr19">Selisih &amp; Susut (FR-19)</button>
    </div>

    <div class="card mb-20">
      <div class="toolbar">
        <div class="toolbar-group">
          <input type="month" class="input" style="width:auto;" id="rep-month" value="${escapeHtml(bulan)}" />
          <select class="select" style="width:auto;" id="rep-bbm">
            <option value="Semua">Semua BBM</option>
            <option value="Pertalite" ${bbm === 'Pertalite' ? 'selected' : ''}>Pertalite</option>
            <option value="Pertamax" ${bbm === 'Pertamax' ? 'selected' : ''}>Pertamax</option>
            <option value="Bio Solar" ${bbm === 'Bio Solar' ? 'selected' : ''}>Bio Solar</option>
          </select>
          <select class="select" style="width:auto;" id="rep-tank">
            <option value="Semua">Semua Tangki</option>
            ${state.tanks.map(t => `<option value="${escapeHtml(t.id)}" ${tangki === t.id ? 'selected' : ''}>${escapeHtml(t.id)}</option>`).join('')}
          </select>
        </div>
        <span class="badge badge-soft">Bulan: ${escapeHtml(formatMonthID(bulan))}</span>
      </div>

      ${state.reportTab === 'kartu' ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Waktu</th><th>Ref</th><th>Tangki / BBM</th><th>Tipe</th><th>Mutasi (L)</th><th>Saldo (L)</th><th>Pengguna</th><th>Catatan</th></tr></thead>
            <tbody>
              ${data.kartuRows.map(r => `
                <tr>
                  <td class="text-muted">${escapeHtml(r.date)}</td>
                  <td class="tabular"><strong>${escapeHtml(r.ref)}</strong></td>
                  <td>${escapeHtml(r.tank)} · ${escapeHtml(r.fuel)}</td>
                  <td><span class="badge badge-soft">${escapeHtml(r.type)}</span></td>
                  <td class="tabular ${r.delta < 0 ? 'text-ember' : ''}"><strong>${r.delta > 0 ? '+' : ''}${fmtNum(r.delta)}</strong></td>
                  <td class="tabular">${fmtNum(r.balance)}</td>
                  <td>${escapeHtml(r.user)}</td>
                  <td class="text-muted">${escapeHtml(r.note || '')}</td>
                </tr>
              `).join('') || '<tr><td colspan="8" class="text-muted" style="text-align:center;">Tidak ada mutasi pada filter ini.</td></tr>'}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${state.reportTab === 'fr17' ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tangki / BBM</th><th>Stok Awal (L)</th><th>Penerimaan (+)</th><th>Penjualan (-)</th><th>Penyesuaian BA</th><th>Pembalikan</th><th>Stok Akhir (L)</th><th>Kapasitas (L)</th></tr></thead>
            <tbody>
              ${data.fr17Rows.map(r => `
                <tr>
                  <td><strong>${escapeHtml(r.tank)} · ${escapeHtml(r.fuel)}</strong></td>
                  <td class="tabular">${fmtNum(r.startBalance)}</td>
                  <td class="tabular">+${fmtNum(r.penerimaan)}</td>
                  <td class="tabular text-ember">-${fmtNum(r.penjualan)}</td>
                  <td class="tabular">${r.penyesuaian > 0 ? '+' : ''}${fmtNum(r.penyesuaian)}</td>
                  <td class="tabular">${r.pembalikan > 0 ? '+' : ''}${fmtNum(r.pembalikan)}</td>
                  <td class="tabular ${r.endBalance < 0 ? 'text-ember' : ''}"><strong>${fmtNum(r.endBalance)}</strong></td>
                  <td class="tabular">${fmtNum(r.capacity)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${state.reportTab === 'fr18' ? `
        <div class="report-section-title">Purchase Order (PO)</div>
        <div class="table-wrap mb-16">
          <table>
            <thead><tr><th>No. PO</th><th>Tgl</th><th>BBM / Volume</th><th>Harga / L</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              ${data.fr18PO.map(p => `
                <tr>
                  <td class="tabular"><strong>${escapeHtml(p.id)}</strong></td>
                  <td>${escapeHtml(p.date)}</td>
                  <td class="tabular">${escapeHtml(p.fuel)} · ${fmtNum(p.qty)} L</td>
                  <td class="tabular">${fmtRp(p.unitPrice)}</td>
                  <td class="tabular">${fmtRp(p.qty * p.unitPrice)}</td>
                  <td>${docBadge(p.status)}</td>
                </tr>
              `).join('') || '<tr><td colspan="6" class="text-muted" style="text-align:center;">Tidak ada PO pada bulan ini.</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="report-section-title">Bukti Penerimaan Barang (BPB)</div>
        <div class="table-wrap mb-16">
          <table>
            <thead><tr><th>No. BPB</th><th>Tgl</th><th>Tangki</th><th>DO (L)</th><th>Ukur Masuk (L)</th><th>Selisih (L)</th><th>Status</th></tr></thead>
            <tbody>
              ${data.fr18BPB.map(b => `
                <tr>
                  <td class="tabular"><strong>${escapeHtml(b.id)}</strong></td>
                  <td>${escapeHtml(b.date)}</td>
                  <td>${escapeHtml(b.tank)} · ${escapeHtml(b.fuel)}</td>
                  <td class="tabular">${fmtNum(b.doQty)}</td>
                  <td class="tabular">${fmtNum(b.qty)}</td>
                  <td class="tabular ${Math.abs(b.selisihPenerimaan || 0) > (b.tolerance || 0) ? 'text-ember' : ''}">${b.selisihPenerimaan > 0 ? '+' : ''}${fmtNum(b.selisihPenerimaan || 0)}</td>
                  <td>${docBadge(b.status)}</td>
                </tr>
              `).join('') || '<tr><td colspan="7" class="text-muted" style="text-align:center;">Tidak ada BPB pada bulan ini.</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="report-section-title">Faktur &amp; Hutang Supplier</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>No. Faktur</th><th>Supplier</th><th>Jatuh Tempo</th><th>Total</th><th>Terbayar</th><th>Sisa</th><th>Status</th></tr></thead>
            <tbody>
              ${data.fr18Inv.map(inv => `
                <tr>
                  <td class="tabular"><strong>${escapeHtml(inv.id)}</strong></td>
                  <td>${escapeHtml(inv.supplier)}</td>
                  <td class="tabular">${escapeHtml(formatDateID(inv.due))}</td>
                  <td class="tabular">${fmtRp(inv.total)}</td>
                  <td class="tabular">${fmtRp(inv.paid)}</td>
                  <td class="tabular">${inv.status === 'DIBATALKAN' ? 'Rp 0' : fmtRp(Math.max(0, inv.total - inv.paid))}</td>
                  <td>${invoiceBadges(inv)}</td>
                </tr>
              `).join('') || '<tr><td colspan="7" class="text-muted" style="text-align:center;">Tidak ada faktur pada bulan ini.</td></tr>'}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${state.reportTab === 'fr19' ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tanggal</th><th>Sumber</th><th>Ref</th><th>Tangki / BBM</th><th>Teoritis / DO</th><th>Fisik / Ukur</th><th>Selisih (L)</th><th>Toleransi</th><th>Status</th><th>Keterangan</th></tr></thead>
            <tbody>
              ${data.fr19Rows.map(r => `
                <tr>
                  <td>${escapeHtml(r.date)}</td>
                  <td>${escapeHtml(r.source)}</td>
                  <td class="tabular"><strong>${escapeHtml(r.ref)}</strong></td>
                  <td>${escapeHtml(r.tank)} · ${escapeHtml(r.fuel)}</td>
                  <td class="tabular">${fmtNum(r.expected)}</td>
                  <td class="tabular">${fmtNum(r.actual)}</td>
                  <td class="tabular ${Math.abs(r.diff) > r.tolerance ? 'text-ember' : ''}"><strong>${r.diff > 0 ? '+' : ''}${fmtNum(r.diff)}</strong></td>
                  <td class="tabular">±${fmtNum(r.tolerance)}</td>
                  <td>${escapeHtml(r.status)}</td>
                  <td class="text-muted">${escapeHtml(r.note)}</td>
                </tr>
              `).join('') || '<tr><td colspan="10" class="text-muted" style="text-align:center;">Tidak ada catatan selisih/susut pada filter ini.</td></tr>'}
            </tbody>
          </table>
        </div>
      ` : ''}
    </div>
  `;
}

/* ---------- Modal Helpers untuk Transaksi (T-01 s/d T-17) ---------- */
function openPPModal(reviseTarget = null) {
  const isRevise = !!reviseTarget;
  const defaultTank = isRevise
    ? (state.tanks.find(t => t.fuel === reviseTarget.fuel) || state.tanks[0])
    : state.tanks[0];
  const activeSuppliers = state.suppliers.filter(s => s.status === 'Aktif');
  const title = isRevise ? `Revisi ${reviseTarget.id} (Buat Versi Baru)` : 'Buat Permintaan Pembelian (PP) Baru';

  openModal(title, `
    ${isRevise ? `<div class="inline-alert inline-alert--danger">Alasan penolakan ${escapeHtml(reviseTarget.id)}: <strong>${escapeHtml(reviseTarget.rejectReason)}</strong></div>` : ''}
    <div class="form-group">
      <label class="form-label" for="pp-date">Tanggal PP</label>
      <input id="pp-date" class="input" type="date" value="${getTodayISO()}" max="${getTodayISO()}" required />
    </div>
    <div class="form-group">
      <label class="form-label" for="pp-tank">Jenis BBM / Tangki</label>
      <select id="pp-tank" class="select">
        ${state.tanks.map(t => `<option value="${escapeHtml(t.id)}" ${defaultTank.id === t.id ? 'selected' : ''}>${escapeHtml(t.id)} — ${escapeHtml(t.fuel)} (Stok ${fmtNum(t.current)} / Kap ${fmtNum(t.capacity)} L · Sisa ${fmtNum(Math.max(0, t.capacity - t.current))} L)</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label class="form-label" for="pp-qty">Volume Permintaan (Liter)</label>
      <input id="pp-qty" class="input tabular" type="number" min="1" step="0.01" value="${isRevise ? Math.min(reviseTarget.qty, Math.max(0, defaultTank.capacity - defaultTank.current)) : ''}" placeholder="mis. 8000" required />
      <p class="form-hint" id="pp-cap-hint"></p>
    </div>
    <div class="form-group">
      <label class="form-label" for="pp-supplier">Supplier</label>
      <select id="pp-supplier" class="select">
        ${activeSuppliers.map(s => `<option value="${escapeHtml(s.name)}" ${isRevise && reviseTarget.supplier === s.name ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label class="form-label" for="pp-note">Catatan</label>
      <textarea id="pp-note" class="textarea" placeholder="Kebutuhan pengisian tangki...">${isRevise ? escapeHtml(reviseTarget.note || '') : ''}</textarea>
    </div>
  `, `
    ${!isRevise ? '<button type="button" class="btn btn-outline" id="btn-pp-save-draft">Simpan Draf</button>' : ''}
    <button type="button" class="btn btn-primary" id="btn-pp-submit">${isRevise ? 'Kirim Revisi (DIAJUKAN)' : 'Ajukan PP (DIAJUKAN)'}</button>
  `);

  const updateCapHint = () => {
    const t = state.tanks.find(x => x.id === el('pp-tank').value);
    if (!t) return;
    const sisa = t.capacity - t.current;
    el('pp-cap-hint').textContent = `Sisa kapasitas tangki ${t.id} (${t.fuel}): ${fmtNum(sisa)} L.`;
  };
  el('pp-tank').onchange = updateCapHint;
  updateCapHint();

  const submitPP = (targetStatus) => {
    const dateISO = el('pp-date').value;
    if (!guardPeriodOpen(dateISO, 'Pembuatan PP')) return;
    const t = state.tanks.find(x => x.id === el('pp-tank').value);
    const qty = Number(el('pp-qty').value);
    const supplier = el('pp-supplier').value;
    const note = el('pp-note').value.trim();
    const sisa = t.capacity - t.current;
    if (!qty || qty <= 0) return showToast('Volume permintaan wajib lebih dari 0 L.', true);
    if (qty > sisa) return showToast(`Ditolak: volume (${fmtNum(qty)} L) melebihi sisa kapasitas ${t.id} (${fmtNum(sisa)} L).`, true);

    if (isRevise) {
      // [T-03] Versi lama -> DIREVISI (tidak diubah isinya), versi baru -> DIAJUKAN
      const baseId = reviseTarget.baseId || reviseTarget.id.split(' ')[0];
      const maxVer = Math.max(...state.pps.filter(x => (x.baseId || x.id.split(' ')[0]) === baseId).map(x => x.version || 1));
      const nextVer = maxVer + 1;
      const newId = `${baseId} v${nextVer}`;
      reviseTarget.status = 'DIREVISI';
      reviseTarget.revisedToId = newId;
      state.pps.unshift({
        id: newId, baseId, version: nextVer, parentId: reviseTarget.id, revisedToId: null,
        dateISO, date: formatDateID(dateISO), fuel: t.fuel, tankId: t.id, qty, supplier,
        status: 'DIAJUKAN', note, rejectReason: '', createdBy: state.currentUser?.name || state.role
      });
      pushNotification({
        recipient: 'Pemilik SPBU', type: 'PP_REVISI',
        title: `Revisi PP diajukan: ${newId}`,
        message: `${t.fuel} ${fmtNum(qty)} L diajukan ulang oleh ${state.currentUser?.name || state.role}.`
      });
      closeModal();
      showToast(`${newId} dibuat dan berstatus Menunggu Persetujuan. Versi lama (${reviseTarget.id}) tetap tersimpan sebagai Direvisi.`);
    } else {
      const newId = nextSeqId('PP', state.pps.map(p => p.id));
      state.pps.unshift({
        id: newId, baseId: newId, version: 1, parentId: null, revisedToId: null,
        dateISO, date: formatDateID(dateISO), fuel: t.fuel, tankId: t.id, qty, supplier,
        status: targetStatus, note, rejectReason: '', createdBy: state.currentUser?.name || state.role
      });
      if (targetStatus === 'DIAJUKAN') {
        pushNotification({
          recipient: 'Pemilik SPBU', type: 'PP_BARU',
          title: `PP baru menunggu persetujuan: ${newId}`,
          message: `${t.fuel} ${fmtNum(qty)} L kepada ${supplier}.`
        });
      }
      closeModal();
      showToast(`${newId} tersimpan dengan status ${statusLabel(targetStatus)}.`);
    }
    render();
  };

  el('btn-pp-submit').onclick = () => submitPP('DIAJUKAN');
  const draftBtn = el('btn-pp-save-draft');
  if (draftBtn) draftBtn.onclick = () => submitPP('DRAFT');
}

function openBAModal() {
  openModal('Buat Berita Acara (BA) Penyesuaian Stok', `
    <div class="form-group">
      <label class="form-label" for="ba-date">Tanggal BA</label>
      <input id="ba-date" class="input" type="date" value="${getTodayISO()}" max="${getTodayISO()}" required />
    </div>
    <div class="form-group">
      <label class="form-label" for="ba-tank">Tangki</label>
      <select id="ba-tank" class="select">
        ${state.tanks.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.id)} — ${escapeHtml(t.fuel)} (Stok sistem: ${fmtNum(t.current)} L)</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label class="form-label" for="ba-fisik">Volume Fisik Hasil Ukur (L)</label>
      <input id="ba-fisik" class="input tabular" type="number" step="0.01" placeholder="mis. 6250" required />
      <p class="form-hint" id="ba-preview"></p>
    </div>
    <div class="form-group">
      <label class="form-label" for="ba-reason">Alasan / Temuan Penyesuaian (Wajib)</label>
      <textarea id="ba-reason" class="textarea" placeholder="Jelaskan penyebab selisih..."></textarea>
    </div>
  `, `<button type="button" class="btn btn-primary" id="btn-ba-submit">Ajukan BA</button>`);

  const updatePreview = () => {
    const t = state.tanks.find(x => x.id === el('ba-tank').value);
    const fisik = Number(el('ba-fisik').value);
    if (!t || Number.isNaN(fisik)) return;
    const diff = roundByTank(fisik - t.current, t);
    el('ba-preview').innerHTML = `Stok teoritis: ${fmtNum(t.current)} L · Selisih: <strong class="${Math.abs(diff) > t.tolerance ? 'text-ember' : ''}">${diff > 0 ? '+' : ''}${fmtNum(diff)} L</strong> (toleransi ±${fmtNum(t.tolerance)} L).`;
  };
  el('ba-tank').onchange = updatePreview;
  el('ba-fisik').oninput = updatePreview;
  updatePreview();

  el('btn-ba-submit').onclick = () => {
    const dateISO = el('ba-date').value;
    if (!guardPeriodOpen(dateISO, 'Pembuatan BA')) return;
    const t = state.tanks.find(x => x.id === el('ba-tank').value);
    const fisikVal = el('ba-fisik').value;
    const reason = el('ba-reason').value.trim();
    if (fisikVal === '' || Number(fisikVal) < 0) return showToast('Volume fisik wajib diisi dan tidak boleh negatif.', true);
    if (!reason) return showToast('Alasan/temuan wajib diisi.', true);
    const fisik = Number(fisikVal);
    const teoritis = t.current;
    const selisih = roundByTank(fisik - teoritis, t);
    const newId = nextSeqId('BA', state.bas.map(b => b.id));
    state.bas.unshift({
      id: newId, dateISO, date: formatDateID(dateISO), tankId: t.id, fuel: t.fuel, tank: `${t.id} (${t.fuel})`,
      teoritis, fisik, selisih, tolerance: t.tolerance, status: 'DIAJUKAN', reason, rejectReason: '',
      beforeBalance: null, afterBalance: null, approvedBy: null, approvedAt: null,
      createdBy: state.currentUser?.name || state.role
    });
    pushNotification({
      recipient: 'Pemilik SPBU', type: 'BA_BARU',
      title: `BA Penyesuaian baru diajukan: ${newId}`,
      message: `${t.id} (${t.fuel}) selisih ${selisih > 0 ? '+' : ''}${fmtNum(selisih)} L.`
    });
    closeModal();
    showToast(`${newId} diajukan dan menunggu persetujuan Pemilik.`);
    render();
  };
}

// [T-06] Fungsi pembalikan terpusat untuk BPB, REKAP, dan UKUR (KP-04)
function openReversalModal(refType, refId, customTitle = null, onAfter = null) {
  let doc = null;
  if (refType === 'BPB') doc = state.bpbs.find(b => b.id === refId);
  if (refType === 'REKAP') doc = state.salesRecaps.find(r => r.id === refId);
  if (refType === 'UKUR') doc = state.tankMeasurements.find(m => m.id === refId);
  if (!doc) return;
  if (!guardPeriodOpen(doc.dateISO, `Pembalikan ${refId}`)) return;

  let impactDesc = '';
  if (refType === 'BPB') {
    impactDesc = doc.stockApplied
      ? `Mengurangi stok ${doc.tank} sebesar <strong>${fmtNum(doc.qty)} L</strong> dan membatalkan faktur/hutang terkait.`
      : 'BPB belum menambah stok; stok tidak berubah.';
  } else if (refType === 'REKAP') {
    impactDesc = `Mengembalikan stok ${doc.tankId} sebesar <strong>+${fmtNum(doc.qty)} L</strong>.`;
  } else {
    impactDesc = 'Hasil ukur ditandai Dibalik (tidak mengubah saldo buku tangki).';
  }

  openModal(customTitle || `Buat Pembalikan — ${refId}`, `
    <div class="inline-alert inline-alert--danger">${impactDesc}</div>
    <p class="form-hint mb-16">Sesuai KP-04, catatan asli tidak dihapus dan akan tetap tampil dengan tanda <strong>"Dibalik oleh ..."</strong>.</p>
    <div class="form-group">
      <label class="form-label" for="rev-reason">Alasan Pembalikan (Wajib)</label>
      <textarea id="rev-reason" class="textarea" placeholder="Jelaskan alasan koreksi/pembalikan..."></textarea>
    </div>
  `, `<button type="button" class="btn btn-destructive" id="btn-confirm-rev">Simpan Pembalikan</button>`);

  el('btn-confirm-rev').onclick = () => {
    const reason = el('rev-reason').value.trim();
    if (!reason) return showToast('Alasan pembalikan wajib diisi.', true);
    const revId = nextSeqId('REV', state.reversals.map(r => r.id));
    const user = state.currentUser?.name || state.role;
    const timestamp = nowTimestamp();
    let deltaStock = 0;

    if (refType === 'BPB') {
      const tank = state.tanks.find(t => t.id === doc.tank);
      if (doc.stockApplied && tank) {
        deltaStock = -doc.qty;
        tank.current = roundByTank(tank.current + deltaStock, tank);
        state.ledger.unshift({
          dateISO: getTodayISO(), date: timestamp, ref: revId, tank: tank.id, fuel: tank.fuel,
          type: 'PEMBALIKAN', reversesType: 'PENERIMAAN', delta: deltaStock, balance: tank.current,
          user, note: `Pembalikan ${doc.id}: ${reason}`
        });
      }
      doc.status = 'DIBALIKKAN';
      doc.reversedById = revId;
      // Batalkan faktur/hutang terkait BPB ini
      state.payables.forEach(inv => {
        if (inv.bpbId === doc.id && inv.status !== 'DIBATALKAN') {
          inv.status = 'DIBATALKAN';
          inv.cancelReason = inv.paid > 0
            ? `Dibatalkan oleh ${revId} (pembalikan ${doc.id}). Riwayat pembayaran ${fmtRp(inv.paid)} perlu rekonsiliasi manual.`
            : `Dibatalkan otomatis oleh ${revId} (pembalikan ${doc.id}).`;
        }
      });
      recalculatePOStatus(doc.poId);
    } else if (refType === 'REKAP') {
      const tank = state.tanks.find(t => t.id === doc.tankId);
      if (tank) {
        deltaStock = doc.qty;
        tank.current = roundByTank(tank.current + deltaStock, tank);
        state.ledger.unshift({
          dateISO: getTodayISO(), date: timestamp, ref: revId, tank: tank.id, fuel: tank.fuel,
          type: 'PEMBALIKAN', reversesType: 'PENJUALAN', delta: deltaStock, balance: tank.current,
          user, note: `Pembalikan ${doc.id}: ${reason}`
        });
      }
      doc.status = 'DIBALIKKAN';
      doc.reversedById = revId;
    } else if (refType === 'UKUR') {
      doc.status = 'DIBALIKKAN';
      doc.reversedById = revId;
    }

    state.reversals.unshift({ id: revId, refType, refId, reason, deltaStock, user, role: state.role, timestamp, dateISO: getTodayISO() });

    pushNotification({
      recipient: 'Pemilik SPBU', type: 'PEMBALIKAN',
      title: `Pembalikan dokumen ${refId} (${revId})`,
      message: `Dibuat oleh ${user} (${state.role}). Alasan: ${reason}. Dampak stok: ${deltaStock === 0 ? '0 L' : `${deltaStock > 0 ? '+' : ''}${fmtNum(deltaStock)} L`}.`
    });

    if (onAfter) onAfter(revId, reason);
    closeModal();
    showToast(`Pembalikan ${revId} tersimpan untuk ${refId}. Pemilik SPBU telah diberi notifikasi.`);
    render();
  };
}

// [T-17] Cetak BPB (2 lembar dengan kolom selisih)
function openPrintBPB(bpb) {
  const isOver = Math.abs(bpb.selisihPenerimaan || 0) > (bpb.tolerance || 0);
  const sheetHtml = (sheetLabel, extraClass = '') => `
    <div class="print-sheet ${extraClass}">
      <div class="print-header">
        <div>
          <strong>BUKTI PENERIMAAN BARANG (BPB)</strong>
          <div class="text-muted">SIM-BBM SPBU · ${escapeHtml(sheetLabel)}</div>
        </div>
        <div style="text-align:right;" class="tabular">
          <strong>${escapeHtml(bpb.id)}</strong>
          <div>${escapeHtml(bpb.date)}</div>
          <div>${docBadge(bpb.status)}</div>
        </div>
      </div>
      <div class="print-meta-grid">
        <div><strong>Ref. PO:</strong> <span class="tabular">${escapeHtml(bpb.poId)}</span></div>
        <div><strong>No. Surat Jalan (DO):</strong> <span class="tabular">${escapeHtml(bpb.doNo)}</span></div>
        <div><strong>Tangki / BBM:</strong> ${escapeHtml(bpb.tank)} · ${escapeHtml(bpb.fuel)}</div>
        <div><strong>Status Stok:</strong> ${bpb.stockApplied ? 'Sudah masuk stok sistem' : 'Belum masuk stok'}</div>
      </div>
      ${bpb.reversedById ? `<div class="inline-alert inline-alert--danger">Dokumen ini dibalik oleh <strong>${escapeHtml(bpb.reversedById)}</strong>.</div>` : ''}
      <table>
        <thead>
          <tr>
            <th>Volume DO (L)</th>
            <th>Ukur Sebelum (L)</th>
            <th>Ukur Sesudah (L)</th>
            <th>Ukur Masuk (L)</th>
            <th>Selisih Penerimaan (L)</th>
            <th>Toleransi (L)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="tabular">${fmtNum(bpb.doQty)}</td>
            <td class="tabular">${fmtNum(bpb.before)}</td>
            <td class="tabular">${fmtNum(bpb.after)}</td>
            <td class="tabular"><strong>${fmtNum(bpb.qty)}</strong></td>
            <td class="tabular ${isOver ? 'text-ember' : ''}"><strong>${bpb.selisihPenerimaan > 0 ? '+' : ''}${fmtNum(bpb.selisihPenerimaan || 0)}</strong></td>
            <td class="tabular">±${fmtNum(bpb.tolerance || 0)}</td>
          </tr>
        </tbody>
      </table>
      ${bpb.note ? `<p class="mt-12"><strong>Catatan:</strong> ${escapeHtml(bpb.note)}</p>` : ''}
      <div class="print-sign-grid">
        <div>Dibuat Oleh<div class="print-sign-line">Pengawas</div></div>
        <div>Diserahkan Oleh<div class="print-sign-line">Sopir / Supplier</div></div>
        <div>Diketahui Oleh<div class="print-sign-line">Admin / Pemilik</div></div>
      </div>
    </div>
  `;
  // ASM: penamaan 2 lembar mengikuti pola distribusi umum sementara sambil menunggu konfirmasi teks Bagian 3 laporan.
  openModal(`Pratinjau Cetak ${bpb.id} (2 Lembar)`,
    sheetHtml('Lembar 1 — Arsip Pengawas / Operasional') +
    sheetHtml('Lembar 2 — Lampiran Admin / Keuangan', 'print-page-break'),
    `<button type="button" class="btn btn-primary" onclick="window.print()">Cetak Sekarang</button>`,
    true
  );
}

// [T-11] Modal riwayat & tambah harga berlaku per tangki
function openPriceHistoryModal(tank) {
  const renderRows = () => [...tank.priceHistory]
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))
    .map(p => `<tr><td class="tabular">${escapeHtml(formatDateID(p.effectiveDate))} (${escapeHtml(p.effectiveDate)})</td><td class="tabular"><strong>${fmtRp(p.price)}</strong></td><td class="text-muted">${escapeHtml(p.note || '—')}</td></tr>`)
    .join('');

  openModal(`Riwayat Harga — ${tank.id} (${tank.fuel})`, `
    <div class="table-wrap mb-16">
      <table>
        <thead><tr><th>Tanggal Berlaku</th><th>Harga / Liter</th><th>Keterangan</th></tr></thead>
        <tbody id="price-hist-tbody">${renderRows()}</tbody>
      </table>
    </div>
    <div class="card-title mb-16">Tambah Harga Baru (Tidak Mengubah Riwayat Lama)</div>
    <div class="grid-2">
      <div class="form-group"><label class="form-label" for="new-price-date">Tanggal Berlaku</label><input id="new-price-date" class="input" type="date" value="${getTodayISO()}" /></div>
      <div class="form-group"><label class="form-label" for="new-price-val">Harga / Liter (Rp)</label><input id="new-price-val" class="input tabular" type="number" min="1" placeholder="mis. 13200" /></div>
    </div>
    <div class="form-group"><label class="form-label" for="new-price-note">Keterangan</label><input id="new-price-note" class="input" placeholder="mis. Penyesuaian SK harga BBM" /></div>
  `, `<button type="button" class="btn btn-primary" id="btn-add-price">Simpan Harga Baru</button>`);

  el('btn-add-price').onclick = () => {
    const eff = el('new-price-date').value;
    const price = Number(el('new-price-val').value);
    const note = el('new-price-note').value.trim();
    if (!eff || !price || price <= 0) return showToast('Tanggal berlaku dan harga > 0 wajib diisi.', true);
    if (tank.priceHistory.some(p => p.effectiveDate === eff)) {
      return showToast(`Harga untuk tanggal berlaku ${eff} sudah tercatat.`, true);
    }
    tank.priceHistory.push({ effectiveDate: eff, price, note });
    showToast(`Harga baru ${fmtRp(price)}/L berlaku sejak ${eff} tersimpan.`);
    closeModal();
    render();
  };
}

// [T-12] Modal CRUD Kalibrasi Dipstick dengan validasi urutan naik
function openCalibrationModal(selectedTankId = 'T-01') {
  const renderBody = (tid) => {
    const rows = state.calibration.filter(c => c.tankId === tid).sort((a, b) => a.cm - b.cm);
    return `
      <div class="toolbar">
        <select class="select" style="width:auto;" id="cal-tank-select">
          ${state.tanks.map(t => `<option value="${escapeHtml(t.id)}" ${t.id === tid ? 'selected' : ''}>${escapeHtml(t.id)} — ${escapeHtml(t.fuel)}</option>`).join('')}
        </select>
        <span class="form-hint">Tinggi (cm) dan Volume (L) harus naik berurutan.</span>
      </div>
      <div class="table-wrap mb-16">
        <table>
          <thead><tr><th>Tinggi (cm)</th><th>Volume (L)</th><th>Aksi</th></tr></thead>
          <tbody>
            ${rows.map(c => `
              <tr>
                <td><input class="input tabular" style="max-width:110px;" type="number" step="0.1" value="${c.cm}" data-cal-edit-cm="${c.cm}" /></td>
                <td><input class="input tabular" style="max-width:130px;" type="number" step="0.01" value="${c.liter}" data-cal-edit-liter="${c.cm}" /></td>
                <td>
                  <div class="action-row">
                    <button type="button" class="btn btn-outline btn-sm" data-cal-save="${c.cm}">Ubah</button>
                    <button type="button" class="btn btn-destructive btn-sm" data-cal-del="${c.cm}">Hapus</button>
                  </div>
                </td>
              </tr>
            `).join('') || '<tr><td colspan="3" class="text-muted">Belum ada baris kalibrasi.</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="card-title" style="margin-bottom:8px;">Tambah Baris Kalibrasi</div>
      <div class="grid-3">
        <input id="cal-new-cm" class="input tabular" type="number" min="0" step="0.1" placeholder="Tinggi (cm)" />
        <input id="cal-new-liter" class="input tabular" type="number" min="0" step="0.01" placeholder="Volume (L)" />
        <button type="button" class="btn btn-primary" id="btn-cal-add">+ Tambah Baris</button>
      </div>
    `;
  };

  const validateMonotonic = (rows) => {
    const sorted = [...rows].sort((a, b) => a.cm - b.cm);
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].cm < 0 || sorted[i].liter < 0) return 'Tinggi dan volume tidak boleh negatif.';
      if (i > 0) {
        if (sorted[i].cm === sorted[i - 1].cm) return `Duplikasi tinggi ${sorted[i].cm} cm tidak diizinkan.`;
        if (sorted[i].liter <= sorted[i - 1].liter) {
          return `Validasi gagal: volume pada ${sorted[i].cm} cm (${sorted[i].liter} L) harus lebih besar dari ${sorted[i - 1].cm} cm (${sorted[i - 1].liter} L).`;
        }
      }
    }
    return null;
  };

  const mount = (tid) => {
    openModal('Kelola Tabel Kalibrasi Dipstick (cm → Liter)', renderBody(tid), '', true);
    el('cal-tank-select').onchange = (e) => mount(e.target.value);

    el('btn-cal-add').onclick = () => {
      const cm = Number(el('cal-new-cm').value);
      const liter = Number(el('cal-new-liter').value);
      if (el('cal-new-cm').value === '' || el('cal-new-liter').value === '') return showToast('Isi tinggi dan volume.', true);
      const nextRows = [...state.calibration.filter(c => c.tankId === tid), { tankId: tid, cm, liter }];
      const err = validateMonotonic(nextRows);
      if (err) return showToast(err, true);
      state.calibration.push({ tankId: tid, cm, liter });
      showToast(`Baris kalibrasi ${cm} cm → ${fmtNum(liter)} L ditambahkan.`);
      mount(tid);
    };

    document.querySelectorAll('[data-cal-save]').forEach(btn => {
      btn.onclick = () => {
        const oldCm = Number(btn.dataset.calSave);
        const newCm = Number(document.querySelector(`[data-cal-edit-cm="${oldCm}"]`).value);
        const newLiter = Number(document.querySelector(`[data-cal-edit-liter="${oldCm}"]`).value);
        const others = state.calibration.filter(c => !(c.tankId === tid && c.cm === oldCm) && c.tankId === tid);
        const err = validateMonotonic([...others, { tankId: tid, cm: newCm, liter: newLiter }]);
        if (err) return showToast(err, true);
        const item = state.calibration.find(c => c.tankId === tid && c.cm === oldCm);
        if (item) { item.cm = newCm; item.liter = newLiter; }
        showToast('Baris kalibrasi berhasil diubah.');
        mount(tid);
      };
    });

    document.querySelectorAll('[data-cal-del]').forEach(btn => {
      btn.onclick = () => {
        const oldCm = Number(btn.dataset.calDel);
        state.calibration = state.calibration.filter(c => !(c.tankId === tid && c.cm === oldCm));
        showToast(`Baris ${oldCm} cm dihapus.`);
        mount(tid);
      };
    });
  };
  mount(selectedTankId);
}

// [T-12] Modal Tambah/Ubah Pompa
function openPumpModal(pump = null) {
  const isEdit = !!pump;
  openModal(isEdit ? `Ubah Pemetaan ${pump.id}` : 'Tambah Pompa Baru', `
    <div class="form-group">
      <label class="form-label" for="pm-id">Kode Pompa</label>
      <input id="pm-id" class="input" value="${isEdit ? escapeHtml(pump.id) : `P-0${state.pump_tank_map.length + 1}`}" ${isEdit ? 'disabled' : ''} />
    </div>
    <div class="form-group">
      <label class="form-label" for="pm-name">Nama Pompa / Nozzle</label>
      <input id="pm-name" class="input" value="${isEdit ? escapeHtml(pump.name) : ''}" placeholder="mis. Pompa 5 (Nozzle A)" />
    </div>
    <div class="form-group">
      <label class="form-label" for="pm-tank">Tangki Tujuan (1 pompa → 1 tangki)</label>
      <select id="pm-tank" class="select">
        ${state.tanks.map(t => `<option value="${escapeHtml(t.id)}" ${isEdit && pump.tankId === t.id ? 'selected' : ''}>${escapeHtml(t.id)} — ${escapeHtml(t.fuel)}</option>`).join('')}
      </select>
    </div>
  `, `<button type="button" class="btn btn-primary" id="btn-save-pump">Simpan</button>`);

  el('btn-save-pump').onclick = () => {
    const id = el('pm-id').value.trim();
    const name = el('pm-name').value.trim();
    const tank = state.tanks.find(t => t.id === el('pm-tank').value);
    if (!id || !name || !tank) return showToast('Lengkapi kode, nama pompa, dan tangki.', true);
    if (!isEdit && state.pump_tank_map.some(p => p.id.toLowerCase() === id.toLowerCase())) {
      return showToast(`Kode pompa ${id} sudah digunakan. Satu pompa hanya memetakan ke satu tangki.`, true);
    }
    if (isEdit) {
      pump.name = name;
      pump.tankId = tank.id;
      pump.fuel = tank.fuel;
      showToast(`Pemetaan ${pump.id} diperbarui ke ${tank.id} (${tank.fuel}).`);
    } else {
      state.pump_tank_map.push({ id, name, tankId: tank.id, fuel: tank.fuel, status: 'Aktif' });
      showToast(`Pompa ${id} ditambahkan dan dipetakan ke ${tank.id} (${tank.fuel}).`);
    }
    closeModal();
    render();
  };
}

/* ---------- Main Render & Event Binding ---------- */
function render() {
  applyDemoModeVisibility();
  renderSidebar();
  const placeholder = renderDemoStatePlaceholder();
  if (placeholder) {
    el('main-content').innerHTML = placeholder;
    return;
  }

  const views = {
    dashboard: renderDashboard,
    notifications: renderNotifications,
    staff: renderStaff,
    master: renderMaster,
    approvals: renderApprovals,
    po: renderPurchaseOrders,
    bpb: renderBPB,
    meter: renderMeter,
    payables: renderPayables,
    reports: renderReports
  };

  el('main-content').innerHTML = (views[state.page] || renderDashboard)();
  bindPageEvents();

  if (state.highlightDocId) {
    const targetRow = document.getElementById(`doc-row-${state.highlightDocId}`);
    if (targetRow) targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function bindPageEvents() {
  document.querySelectorAll('[data-go]').forEach(btn => {
    btn.onclick = () => { state.page = btn.dataset.go; render(); };
  });

  // [T-16] Notifications
  document.querySelectorAll('[data-notif-filter]').forEach(b => b.onclick = () => { state.notifFilter = b.dataset.notifFilter; render(); });
  document.querySelectorAll('[data-read-notif]').forEach(b => b.onclick = () => {
    const n = state.notifications.find(x => x.id === b.dataset.readNotif);
    if (n) { n.read = true; showToast('Notifikasi ditandai sudah dibaca.'); render(); }
  });
  const btnReadAll = el('btn-read-all-notif');
  if (btnReadAll) btnReadAll.onclick = () => {
    state.notifications.forEach(n => {
      if (state.role === 'Pemilik SPBU' || n.recipient === state.role || n.recipient === 'Semua') n.read = true;
    });
    showToast('Semua notifikasi ditandai dibaca.');
    render();
  };
  document.querySelectorAll('[data-retry-notif]').forEach(b => b.onclick = () => {
    const n = state.notifications.find(x => x.id === b.dataset.retryNotif);
    if (!n || n.retryCount >= n.maxRetries) return showToast('Batas maksimal 3x kirim ulang tercapai.', true);
    n.retryCount += 1;
    // Simulasi kirim ulang berhasil pada prototipe
    n.status = 'TERKIRIM';
    n.lastError = '';
    showToast(`Notifikasi ${n.id} berhasil dikirim ulang (percobaan ${n.retryCount}/${n.maxRetries}).`);
    render();
  });

  // Approvals (PP & BA)
  const btnNewPP = el('btn-new-pp');
  if (btnNewPP) btnNewPP.onclick = () => openPPModal(null);
  const btnNewBA = el('btn-new-ba');
  if (btnNewBA) btnNewBA.onclick = () => openBAModal();

  document.querySelectorAll('[data-revise-pp]').forEach(btn => {
    btn.onclick = () => {
      const pp = state.pps.find(p => p.id === btn.dataset.revisePp);
      if (pp && canTransition('PP', pp.status, 'DIREVISI')) openPPModal(pp);
    };
  });

  document.querySelectorAll('[data-submit-pp]').forEach(btn => {
    btn.onclick = () => {
      const pp = state.pps.find(p => p.id === btn.dataset.submitPp);
      if (!pp || !canTransition('PP', pp.status, 'DIAJUKAN')) return;
      if (!guardPeriodOpen(pp.dateISO, 'Pengajuan PP')) return;
      pp.status = 'DIAJUKAN';
      showToast(`${pp.id} diajukan ke Pemilik SPBU.`);
      render();
    };
  });

  document.querySelectorAll('[data-approve-pp]').forEach(btn => {
    btn.onclick = () => {
      const pp = state.pps.find(p => p.id === btn.dataset.approvePp);
      if (!pp || !canTransition('PP', pp.status, 'DISETUJUI')) return;
      if (!guardPeriodOpen(pp.dateISO, 'Persetujuan PP')) return;
      pp.status = 'DISETUJUI';
      showToast(`${pp.id} disetujui.`);
      render();
    };
  });

  document.querySelectorAll('[data-reject-pp]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.rejectPp;
      const pp = state.pps.find(p => p.id === id);
      if (!pp || !canTransition('PP', pp.status, 'DITOLAK')) return;
      if (!guardPeriodOpen(pp.dateISO, 'Penolakan PP')) return;
      openModal(`Tolak ${id}`, `
        <div class="form-group">
          <label class="form-label">Alasan Penolakan (Wajib)</label>
          <textarea id="reject-reason" class="textarea" placeholder="Jelaskan alasan penolakan..."></textarea>
        </div>
      `, `<button class="btn btn-destructive" id="confirm-reject">Tolak Dokumen</button>`);
      el('confirm-reject').onclick = () => {
        const reason = el('reject-reason').value.trim();
        if (!reason) return showToast('Alasan penolakan wajib diisi.', true);
        pp.status = 'DITOLAK';
        pp.rejectReason = reason;
        pushNotification({ recipient: 'Pengawas', type: 'PP_DITOLAK', title: `${pp.id} ditolak`, message: `Alasan: ${reason}` });
        closeModal(); showToast(`${id} ditolak dengan alasan tercatat.`); render();
      };
    };
  });

  // [T-01] Setujui BA benar-benar membuat mutasi PENYESUAIAN di ledger & memperbarui saldo tangki
  document.querySelectorAll('[data-approve-ba]').forEach(btn => {
    btn.onclick = () => {
      const ba = state.bas.find(b => b.id === btn.dataset.approveBa);
      if (!ba || !canTransition('BA', ba.status, 'DISETUJUI')) return;
      if (!guardPeriodOpen(ba.dateISO, 'Persetujuan BA')) return;
      const tank = state.tanks.find(t => t.id === ba.tankId);
      if (!tank) return showToast(`Tangki ${ba.tankId} tidak ditemukan.`, true);
      const before = tank.current;
      const after = roundByTank(before + ba.selisih, tank);
      tank.current = after;
      ba.status = 'DISETUJUI';
      ba.beforeBalance = before;
      ba.afterBalance = after;
      ba.approvedBy = state.currentUser?.name || state.role;
      ba.approvedAt = nowTimestamp();
      state.ledger.unshift({
        dateISO: getTodayISO(),
        date: ba.approvedAt,
        ref: ba.id,
        tank: tank.id,
        fuel: tank.fuel,
        type: 'PENYESUAIAN',
        delta: ba.selisih,
        balance: after,
        user: ba.approvedBy,
        note: `Penyesuaian disetujui dari ${ba.id}`
      });
      showToast(`${ba.id} disetujui. Mutasi PENYESUAIAN ${ba.selisih > 0 ? '+' : ''}${fmtNum(ba.selisih)} L dicatat; saldo ${tank.id}: ${fmtNum(before)} L → ${fmtNum(after)} L.`);
      render();
    };
  });

  document.querySelectorAll('[data-reject-ba]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.rejectBa;
      const ba = state.bas.find(b => b.id === id);
      if (!ba || !canTransition('BA', ba.status, 'DITOLAK')) return;
      if (!guardPeriodOpen(ba.dateISO, 'Penolakan BA')) return;
      openModal(`Tolak ${id}`, `
        <div class="form-group">
          <label class="form-label">Alasan Penolakan (Wajib)</label>
          <textarea id="reject-reason" class="textarea" placeholder="Jelaskan alasan penolakan..."></textarea>
        </div>
      `, `<button class="btn btn-destructive" id="confirm-reject-ba">Tolak BA</button>`);
      el('confirm-reject-ba').onclick = () => {
        const reason = el('reject-reason').value.trim();
        if (!reason) return showToast('Alasan penolakan wajib diisi.', true);
        ba.status = 'DITOLAK';
        ba.rejectReason = reason;
        pushNotification({ recipient: 'Pengawas', type: 'BA_DITOLAK', title: `${ba.id} ditolak`, message: `Saldo tidak diubah. Selisih tetap tercatat di laporan selisih. Alasan: ${reason}` });
        closeModal(); showToast(`${id} ditolak. Saldo stok tidak berubah; selisih tetap tercatat di FR-19.`); render();
      };
    };
  });

  // Tabs
  document.querySelectorAll('[data-master-tab]').forEach(b => b.onclick = () => { state.masterTab = b.dataset.masterTab; render(); });
  document.querySelectorAll('[data-approval-tab]').forEach(b => b.onclick = () => { state.approvalTab = b.dataset.approvalTab; render(); });
  document.querySelectorAll('[data-bpb-tab]').forEach(b => b.onclick = () => { state.bpbTab = b.dataset.bpbTab; render(); });
  document.querySelectorAll('[data-report-tab]').forEach(b => b.onclick = () => { state.reportTab = b.dataset.reportTab; render(); });

  // Staff actions
  const btnAddStaff = el('btn-add-staff');
  if (btnAddStaff) {
    btnAddStaff.onclick = () => {
      openModal('Tambah Akun Staf Baru', `
        <div class="form-group"><label class="form-label">Nama Lengkap</label><input id="st-name" class="input" placeholder="Nama staf" /></div>
        <div class="form-group"><label class="form-label">Email / Username</label><input id="st-user" class="input" placeholder="staf@spbu.id" /></div>
        <div class="form-group"><label class="form-label">Peran</label>
          <select id="st-role" class="select"><option>Operator</option><option>Pengawas</option><option>Admin</option></select>
        </div>
      `, `<button class="btn btn-primary" id="save-staff">Simpan Akun</button>`);
      el('save-staff').onclick = () => {
        const name = el('st-name').value.trim();
        const username = el('st-user').value.trim().toLowerCase();
        if (!name || !username) return showToast('Lengkapi nama dan email.', true);
        if (state.accounts.some(a => a.username.toLowerCase() === username)) return showToast('Username/email sudah terdaftar.', true);
        state.accounts.push({ id: `U-${String(state.accounts.length + 1).padStart(2, '0')}`, name, username, password: 'spbu2026', role: el('st-role').value, status: 'Aktif', mustChange: true, lastLogin: 'Belum pernah' });
        closeModal(); showToast('Akun staf berhasil dibuat (wajib ganti sandi).'); render();
      };
    };
  }

  document.querySelectorAll('[data-toggle-staff]').forEach(btn => {
    btn.onclick = () => {
      const a = state.accounts.find(u => u.id === btn.dataset.toggleStaff);
      if (a) { a.status = a.status === 'Aktif' ? 'Nonaktif' : 'Aktif'; showToast(`${a.name} sekarang berstatus ${a.status}.`); render(); }
    };
  });

  document.querySelectorAll('[data-reset-staff]').forEach(btn => {
    btn.onclick = () => {
      const a = state.accounts.find(u => u.id === btn.dataset.resetStaff);
      if (a) { a.mustChange = true; a.password = 'spbu2026'; showToast(`Kata sandi sementara disetel ulang untuk ${a.name}.`); render(); }
    };
  });

  // Master data
  const btnCal = el('btn-open-calibration');
  if (btnCal) btnCal.onclick = () => openCalibrationModal('T-01');
  document.querySelectorAll('[data-manage-price]').forEach(b => b.onclick = () => {
    const t = state.tanks.find(x => x.id === b.dataset.managePrice);
    if (t) openPriceHistoryModal(t);
  });
  const btnAddPump = el('btn-add-pump');
  if (btnAddPump) btnAddPump.onclick = () => openPumpModal(null);
  document.querySelectorAll('[data-edit-pump]').forEach(b => b.onclick = () => {
    const pm = state.pump_tank_map.find(x => x.id === b.dataset.editPump);
    if (pm) openPumpModal(pm);
  });
  document.querySelectorAll('[data-toggle-pump]').forEach(b => b.onclick = () => {
    const pm = state.pump_tank_map.find(x => x.id === b.dataset.togglePump);
    if (pm) { pm.status = pm.status === 'Aktif' ? 'Nonaktif' : 'Aktif'; showToast(`${pm.id} sekarang berstatus ${pm.status}.`); render(); }
  });
  document.querySelectorAll('[data-save-param]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.saveParam;
      const t = state.tanks.find(x => x.id === id);
      if (t) {
        t.min = Number(document.querySelector(`[data-min-input="${id}"]`).value) || 0;
        t.tolerance = Number(document.querySelector(`[data-tol-input="${id}"]`).value) || 0;
        t.receiveTolerance = Number(document.querySelector(`[data-rtol-input="${id}"]`).value) || 0;
        showToast(`Parameter ${id} berhasil diperbarui.`);
      }
    };
  });

  // PO
  const poFilter = el('po-status-filter');
  if (poFilter) poFilter.onchange = (e) => { state.poFilter = e.target.value; render(); };

  document.querySelectorAll('[data-issue-po]').forEach(btn => {
    btn.onclick = () => {
      const pp = state.pps.find(p => p.id === btn.dataset.issuePo);
      if (!pp) return;
      const poDate = getTodayISO();
      if (!guardPeriodOpen(poDate, 'Penerbitan PO')) return;
      const tank = state.tanks.find(t => t.fuel === pp.fuel);
      const pr = getActivePriceRecord(tank, poDate);
      const poId = nextSeqId('PO', state.pos.map(x => x.id));
      state.pos.unshift({
        id: poId, ppId: pp.id, dateISO: poDate, date: formatDateID(poDate),
        fuel: pp.fuel, qty: pp.qty, unitPrice: pr.price, priceEffectiveDate: pr.effectiveDate,
        supplier: pp.supplier, status: 'TERBIT', voidReason: '', voidedBy: null, voidedAt: null
      });
      showToast(`${poId} diterbitkan dengan harga berlaku ${fmtRp(pr.price)}/L.`);
      render();
    };
  });

  document.querySelectorAll('[data-print-po]').forEach(btn => {
    btn.onclick = () => {
      const po = state.pos.find(p => p.id === btn.dataset.printPo);
      if (!po) return;
      openModal(`Pratinjau Cetak ${po.id}`, `
        <div class="print-sheet">
          <div class="print-header">
            <div><strong>PURCHASE ORDER (PO)</strong><div class="text-muted">SIM-BBM SPBU · Distribusi 3 Rangkap</div></div>
            <div style="text-align:right;" class="tabular"><strong>${escapeHtml(po.id)}</strong><div>${escapeHtml(po.date)}</div><div>${docBadge(po.status)}</div></div>
          </div>
          <p><strong>Supplier:</strong> ${escapeHtml(po.supplier)}</p>
          <p><strong>Referensi PP:</strong> ${escapeHtml(po.ppId)}</p>
          <p class="mt-12"><strong>Item:</strong> ${escapeHtml(po.fuel)} — <span class="tabular">${fmtNum(po.qty)} Liter × ${fmtRp(po.unitPrice)} = <strong>${fmtRp(po.qty * po.unitPrice)}</strong></span></p>
          <p class="form-hint">Harga snapshot berlaku sejak ${escapeHtml(formatDateID(po.priceEffectiveDate))}.</p>
          ${po.voidReason ? `<div class="inline-alert inline-alert--danger mt-12">Alasan Void: ${escapeHtml(po.voidReason)}</div>` : ''}
          <div class="print-sign-grid">
            <div>Rangkap 1<div class="print-sign-line">Supplier</div></div>
            <div>Rangkap 2<div class="print-sign-line">Pengawas</div></div>
            <div>Rangkap 3<div class="print-sign-line">Arsip Admin</div></div>
          </div>
        </div>
      `, `<button class="btn btn-primary" onclick="window.print()">Cetak Sekarang</button>`, true);
    };
  });

  // [T-05] Void PO wajib alasan & hanya jika belum ada BPB
  document.querySelectorAll('[data-void-po]').forEach(btn => {
    btn.onclick = () => {
      const po = state.pos.find(p => p.id === btn.dataset.voidPo);
      if (!po) return;
      if (!guardPeriodOpen(po.dateISO, 'Void PO')) return;
      if (hasAnyBPBForPO(po.id) || !canTransition('PO', po.status, 'DIBATALKAN')) {
        return showToast(`PO ${po.id} tidak dapat dibatalkan karena sudah memiliki BPB atau status tidak mengizinkan.`, true);
      }
      openModal(`Batalkan (Void) ${po.id}`, `
        <div class="form-group">
          <label class="form-label" for="void-reason">Alasan Pembatalan / Void (Wajib)</label>
          <textarea id="void-reason" class="textarea" placeholder="Jelaskan alasan pembatalan PO..."></textarea>
        </div>
      `, `<button type="button" class="btn btn-destructive" id="confirm-void-po">Batalkan PO</button>`);
      el('confirm-void-po').onclick = () => {
        const reason = el('void-reason').value.trim();
        if (!reason) return showToast('Alasan pembatalan (Void) wajib diisi.', true);
        if (hasAnyBPBForPO(po.id)) return showToast('PO tidak dapat di-void karena sudah ada BPB.', true);
        po.status = 'DIBATALKAN';
        po.voidReason = reason;
        po.voidedBy = state.currentUser?.name || state.role;
        po.voidedAt = nowTimestamp();
        closeModal(); showToast(`${po.id} dibatalkan (Void). Alasan tersimpan di riwayat.`); render();
      };
    };
  });

  // [T-02, T-08, T-10] Form BPB reaktif
  const formBpb = el('form-bpb');
  if (formBpb) {
    const poEl = el('bpb-po');
    const tankEl = el('bpb-tank');
    const doQtyEl = el('bpb-do-qty');
    const beforeEl = el('bpb-before');
    const afterEl = el('bpb-after');
    const dateEl = el('bpb-date');
    const previewEl = el('bpb-live-preview');

    const updateBpbPreview = () => {
      const tank = state.tanks.find(t => t.id === tankEl.value);
      if (!tank) return;
      const doQty = Number(doQtyEl.value) || 0;
      const before = Number(beforeEl.value) || 0;
      const after = Number(afterEl.value) || 0;
      const measured = roundByTank(after - before, tank);
      const diff = roundByTank(measured - doQty, tank);
      const sisa = tank.capacity - tank.current;
      const closed = isPeriodClosed(dateEl.value);
      if (closed) {
        previewEl.className = 'inline-alert inline-alert--danger form-span-full';
        previewEl.textContent = `Periode ${dateEl.value.slice(0, 7)} berstatus DITUTUP — BPB tidak dapat disimpan.`;
      } else if (measured > sisa) {
        previewEl.className = 'inline-alert inline-alert--danger form-span-full';
        previewEl.textContent = `Melebihi kapasitas! Volume masuk ${fmtNum(measured)} L > sisa kapasitas ${tank.id} (${fmtNum(sisa)} L dari ${fmtNum(tank.capacity)} L). Simpan akan ditolak.`;
      } else if (Math.abs(diff) > tank.receiveTolerance) {
        previewEl.className = 'inline-alert inline-alert--danger form-span-full';
        previewEl.textContent = `Ukur masuk: ${fmtNum(measured)} L · Selisih DO vs Ukur: ${diff > 0 ? '+' : ''}${fmtNum(diff)} L (melewati toleransi ±${fmtNum(tank.receiveTolerance)} L [ASM]). BPB akan disimpan sebagai DITAHAN; stok belum bertambah.`;
      } else {
        previewEl.className = 'inline-alert form-span-full';
        previewEl.textContent = `Ukur masuk: ${fmtNum(measured)} L · Selisih DO vs Ukur: ${diff > 0 ? '+' : ''}${fmtNum(diff)} L (dalam toleransi ±${fmtNum(tank.receiveTolerance)} L) · Sisa kapasitas: ${fmtNum(sisa)} L.`;
      }
    };

    poEl.onchange = () => {
      const po = state.pos.find(p => p.id === poEl.value);
      state.bpbDraft.poId = poEl.value;
      if (po) {
        const tank = state.tanks.find(t => t.fuel === po.fuel) || state.tanks[0];
        tankEl.value = tank.id;
        state.bpbDraft.tankId = tank.id;
        doQtyEl.value = getRemainingPOQty(po.id) || po.qty;
        beforeEl.value = tank.current;
        afterEl.value = tank.current + Number(doQtyEl.value);
        state.bpbDraft.afterManual = false;
      }
      updateBpbPreview();
    };
    tankEl.onchange = () => {
      const tank = state.tanks.find(t => t.id === tankEl.value);
      state.bpbDraft.tankId = tankEl.value;
      if (tank) {
        beforeEl.value = tank.current;
        if (!state.bpbDraft.afterManual) afterEl.value = tank.current + (Number(doQtyEl.value) || 0);
      }
      updateBpbPreview();
    };
    doQtyEl.oninput = () => {
      if (!state.bpbDraft.afterManual) afterEl.value = (Number(beforeEl.value) || 0) + (Number(doQtyEl.value) || 0);
      updateBpbPreview();
    };
    beforeEl.oninput = () => {
      if (!state.bpbDraft.afterManual) afterEl.value = (Number(beforeEl.value) || 0) + (Number(doQtyEl.value) || 0);
      updateBpbPreview();
    };
    afterEl.oninput = () => { state.bpbDraft.afterManual = true; updateBpbPreview(); };
    dateEl.onchange = updateBpbPreview;
    updateBpbPreview();

    formBpb.onsubmit = (e) => {
      e.preventDefault();
      const dateISO = dateEl.value;
      if (!guardPeriodOpen(dateISO, 'Pencatatan BPB')) return;
      const poId = poEl.value;
      const doNo = el('bpb-do').value.trim();
      const doQty = Number(doQtyEl.value);
      const before = Number(beforeEl.value);
      const after = Number(afterEl.value);
      const note = el('bpb-note').value.trim();
      const tank = state.tanks.find(t => t.id === tankEl.value);
      if (!tank || !doNo) return showToast('Lengkapi data BPB.', true);
      if (doQty <= 0) return showToast('Volume DO wajib lebih dari 0 L.', true);
      const qty = roundByTank(after - before, tank);
      if (qty <= 0) return showToast('Ukur sesudah harus lebih besar dari ukur sebelum.', true);

      // [T-08] Validasi kapasitas — tolak keras tanpa Math.min
      const sisaKapasitas = tank.capacity - tank.current;
      if (qty > sisaKapasitas) {
        return showToast(`Gagal menyimpan BPB: volume masuk (${fmtNum(qty)} L) melebihi sisa kapasitas ${tank.id} (${fmtNum(sisaKapasitas)} L dari kapasitas ${fmtNum(tank.capacity)} L).`, true);
      }

      const selisihPenerimaan = roundByTank(qty - doQty, tank);
      const isOverTol = Math.abs(selisihPenerimaan) > tank.receiveTolerance;
      const bpbId = nextSeqId('BPB', state.bpbs.map(b => b.id));
      const user = state.currentUser?.name || state.role;

      if (isOverTol) {
        // [T-02] Simpan DITAHAN — stok tidak bertambah & hutang belum boleh dicatat
        state.bpbs.unshift({
          id: bpbId, poId, doNo, dateISO, date: formatDateID(dateISO), tank: tank.id, fuel: tank.fuel,
          doQty, before, after, qty, selisihPenerimaan, tolerance: tank.receiveTolerance,
          status: 'DITAHAN', stockApplied: false, invoiced: false, note,
          holdReason: `Selisih penerimaan ${selisihPenerimaan > 0 ? '+' : ''}${fmtNum(selisihPenerimaan)} L melewati toleransi ±${fmtNum(tank.receiveTolerance)} L [ASM].`,
          decidedBy: null, decidedAt: null, decisionNote: '', reversedById: null, createdBy: user
        });
        pushNotification({
          recipient: 'Pemilik SPBU', type: 'BPB_DITAHAN',
          title: `BPB DITAHAN: ${bpbId}`,
          message: `Selisih penerimaan ${selisihPenerimaan > 0 ? '+' : ''}${fmtNum(selisihPenerimaan)} L (> ±${fmtNum(tank.receiveTolerance)} L). Stok ${tank.id} belum bertambah.`
        });
        showToast(`${bpbId} disimpan dengan status DITAHAN (selisih ${selisihPenerimaan > 0 ? '+' : ''}${fmtNum(selisihPenerimaan)} L). Stok belum bertambah.`, true);
      } else {
        tank.current = roundByTank(tank.current + qty, tank);
        state.bpbs.unshift({
          id: bpbId, poId, doNo, dateISO, date: formatDateID(dateISO), tank: tank.id, fuel: tank.fuel,
          doQty, before, after, qty, selisihPenerimaan, tolerance: tank.receiveTolerance,
          status: 'TERSIMPAN', stockApplied: true, invoiced: false, note,
          holdReason: '', decidedBy: null, decidedAt: null, decisionNote: '', reversedById: null, createdBy: user
        });
        state.ledger.unshift({
          dateISO, date: nowTimestamp(dateISO), ref: bpbId, tank: tank.id, fuel: tank.fuel,
          type: 'PENERIMAAN', delta: qty, balance: tank.current, user, note: `Bongkar ${doNo}`
        });
        recalculatePOStatus(poId);
        showToast(`${bpbId} tersimpan (+${fmtNum(qty)} L sesuai hasil ukur). Saldo ${tank.id}: ${fmtNum(tank.current)} L.`);
      }
      state.bpbDraft.afterManual = false;
      render();
    };
  }

  // [T-02] Keputusan Pemilik pada BPB (Lepas/Terima, Tahan, Kembalikan)
  document.querySelectorAll('[data-release-bpb]').forEach(btn => {
    btn.onclick = () => {
      const b = state.bpbs.find(x => x.id === btn.dataset.releaseBpb);
      if (!b || !canTransition('BPB', b.status, 'TERSIMPAN')) return;
      if (!guardPeriodOpen(b.dateISO, 'Keputusan Terima BPB')) return;
      const tank = state.tanks.find(t => t.id === b.tank);
      if (!tank) return;
      if (!b.stockApplied) {
        const sisa = tank.capacity - tank.current;
        if (b.qty > sisa) return showToast(`Tidak dapat menerima ${b.id}: sisa kapasitas ${tank.id} tinggal ${fmtNum(sisa)} L.`, true);
        tank.current = roundByTank(tank.current + b.qty, tank);
        b.stockApplied = true;
        state.ledger.unshift({
          dateISO: getTodayISO(), date: nowTimestamp(), ref: b.id, tank: tank.id, fuel: tank.fuel,
          type: 'PENERIMAAN', delta: b.qty, balance: tank.current,
          user: state.currentUser?.name || state.role, note: `Dilepas/Diterima Pemilik dari status DITAHAN`
        });
      }
      b.status = 'TERSIMPAN';
      b.decidedBy = state.currentUser?.name || state.role;
      b.decidedAt = nowTimestamp();
      b.decisionNote = `Diterima oleh ${b.decidedBy} (${b.decidedAt})`;
      recalculatePOStatus(b.poId);
      showToast(`${b.id} dilepas & diterima. Saldo ${tank.id} sekarang ${fmtNum(tank.current)} L.`);
      render();
    };
  });

  document.querySelectorAll('[data-hold-bpb]').forEach(btn => {
    btn.onclick = () => {
      const b = state.bpbs.find(x => x.id === btn.dataset.holdBpb);
      if (!b || !canTransition('BPB', b.status, 'DITAHAN')) return;
      if (!guardPeriodOpen(b.dateISO, 'Penahanan BPB')) return;
      openModal(`Tahan ${b.id}`, `
        <p class="form-hint mb-16">${b.stockApplied ? `Catatan: stok ${fmtNum(b.qty)} L sebelumnya sudah masuk ke ${b.tank}; faktur baru diblokir selama Ditahan.` : 'Stok belum masuk.'}</p>
        <div class="form-group"><label class="form-label">Alasan Penahanan (Wajib)</label><textarea id="hold-reason-input" class="textarea" placeholder="Alasan menahan BPB..."></textarea></div>
      `, `<button type="button" class="btn btn-destructive" id="confirm-hold-bpb">Tahan BPB</button>`);
      el('confirm-hold-bpb').onclick = () => {
        const reason = el('hold-reason-input').value.trim();
        if (!reason) return showToast('Alasan penahanan wajib diisi.', true);
        b.status = 'DITAHAN';
        b.holdReason = reason;
        b.decidedBy = state.currentUser?.name || state.role;
        b.decidedAt = nowTimestamp();
        b.decisionNote = `Ditahan oleh ${b.decidedBy}: ${reason}`;
        closeModal(); showToast(`${b.id} berstatus DITAHAN.`); render();
      };
    };
  });

  document.querySelectorAll('[data-return-bpb]').forEach(btn => {
    btn.onclick = () => openReversalModal('BPB', btn.dataset.returnBpb, `Kembalikan ${btn.dataset.returnBpb} (Buat Pembalikan)`);
  });

  // [T-06] Pembalikan BPB, REKAP, UKUR oleh Pengawas
  document.querySelectorAll('[data-reverse-bpb]').forEach(btn => btn.onclick = () => openReversalModal('BPB', btn.dataset.reverseBpb));
  document.querySelectorAll('[data-reverse-rekap]').forEach(btn => btn.onclick = () => openReversalModal('REKAP', btn.dataset.reverseRekap));
  document.querySelectorAll('[data-reverse-ukur]').forEach(btn => btn.onclick = () => openReversalModal('UKUR', btn.dataset.reverseUkur));

  // [T-17] Cetak BPB
  document.querySelectorAll('[data-print-bpb]').forEach(btn => btn.onclick = () => {
    const b = state.bpbs.find(x => x.id === btn.dataset.printBpb);
    if (b) openPrintBPB(b);
  });

  // [T-11] Input Faktur (memakai harga di faktur!)
  document.querySelectorAll('[data-add-inv]').forEach(btn => {
    btn.onclick = () => {
      const b = state.bpbs.find(x => x.id === btn.dataset.addInv);
      if (!b || b.status !== 'TERSIMPAN' || b.invoiced) return showToast('Faktur hanya dapat dicatat untuk BPB berstatus Tersimpan.', true);
      if (!guardPeriodOpen(b.dateISO, 'Input Faktur')) return;
      const po = state.pos.find(p => p.id === b.poId);
      const tank = state.tanks.find(t => t.id === b.tank);
      const defaultUnitPrice = po ? po.unitPrice : getActivePrice(tank, b.dateISO);
      openModal(`Input Faktur Supplier — ${b.id}`, `
        <div class="grid-2">
          <div class="form-group"><label class="form-label">Nomor Faktur</label><input id="inv-no" class="input" value="${nextSeqId('INV', state.payables.map(x => x.id))}" /></div>
          <div class="form-group"><label class="form-label">Tanggal Faktur</label><input id="inv-date" class="input" type="date" value="${getTodayISO()}" /></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label class="form-label">Jatuh Tempo</label><input id="inv-due" class="input" type="date" value="2027-01-11" /></div>
          <div class="form-group"><label class="form-label">Volume Tagihan (L)</label><input id="inv-qty" class="input tabular" type="number" min="1" step="0.01" value="${b.qty}" /></div>
        </div>
        <div class="form-group">
          <label class="form-label">Harga Satuan Faktur (Rp/L)</label>
          <input id="inv-price" class="input tabular" type="number" min="1" value="${defaultUnitPrice}" />
          <p class="form-hint" id="inv-total-hint"></p>
        </div>
      `, `<button type="button" class="btn btn-primary" id="btn-save-inv">Simpan Faktur</button>`);
      const updTotal = () => {
        const tot = (Number(el('inv-qty').value) || 0) * (Number(el('inv-price').value) || 0);
        el('inv-total-hint').textContent = `Total tagihan (harga faktur): ${fmtRp(tot)}.`;
      };
      el('inv-qty').oninput = updTotal;
      el('inv-price').oninput = updTotal;
      updTotal();

      el('btn-save-inv').onclick = () => {
        const id = el('inv-no').value.trim();
        const dateISO = el('inv-date').value;
        if (!guardPeriodOpen(dateISO, 'Input Faktur')) return;
        const due = el('inv-due').value;
        const qty = Number(el('inv-qty').value);
        const unitPrice = Number(el('inv-price').value);
        if (!id || !due || qty <= 0 || unitPrice <= 0) return showToast('Lengkapi data faktur dengan nilai valid.', true);
        const total = Math.round(qty * unitPrice);
        state.payables.unshift({
          id, poId: b.poId, bpbId: b.id, supplier: po ? po.supplier : 'PT Pertamina Patra Niaga',
          dateISO, date: formatDateID(dateISO), due, qty, unitPrice, total, paid: 0,
          status: 'TERCATAT', cancelReason: '', payments: []
        });
        b.invoiced = true;
        closeModal(); showToast(`Faktur ${id} (${fmtRp(total)}) dicatat dengan status Belum Lunas.`); render();
      };
    };
  });

  // [T-07, T-13] Meter & Ukur Tangki
  const formMeter = el('form-meter');
  if (formMeter) {
    const dateEl = el('meter-date');
    const pumpEl = el('meter-pump');
    const startEl = el('meter-start');
    const endEl = el('meter-end');
    const statusBox = el('meter-date-status');
    const preview = el('meter-preview');

    const updateMeterHints = () => {
      const dateISO = dateEl.value;
      const closed = isPeriodClosed(dateISO);
      const isLate = dateISO && dateISO < getTodayISO();
      if (closed) {
        statusBox.className = 'inline-alert inline-alert--danger';
        statusBox.textContent = `Periode ${dateISO.slice(0, 7)} berstatus DITUTUP (read-only). Simpan akan ditolak.`;
      } else if (isLate) {
        statusBox.className = 'inline-alert';
        statusBox.innerHTML = `<span class="badge badge-soft">Input susulan</span> Tanggal (${escapeHtml(formatDateID(dateISO))}) lebih awal dari hari ini.`;
      } else {
        statusBox.className = 'inline-alert hidden';
      }
      const pump = state.pump_tank_map.find(p => p.id === pumpEl.value);
      const tank = pump ? state.tanks.find(t => t.id === pump.tankId) : null;
      const sold = (Number(endEl.value) || 0) - (Number(startEl.value) || 0);
      if (tank) {
        preview.innerHTML = sold > tank.current
          ? `<span class="text-ember">Peringatan: penjualan ${fmtNum(sold)} L melebihi stok sistem ${tank.id} (${fmtNum(tank.current)} L). Perlu konfirmasi &amp; temuan BA.</span>`
          : `Volume terjual: <strong class="tabular">${fmtNum(Math.max(0, sold))} L</strong> · Sisa stok proyeksi: ${fmtNum(tank.current - Math.max(0, sold))} L.`;
      }
    };

    pumpEl.onchange = () => {
      const last = state.salesRecaps.find(r => r.pumpId === pumpEl.value && r.status === 'TERSIMPAN');
      startEl.value = last ? last.meterEnd : 0;
      endEl.value = startEl.value;
      updateMeterHints();
    };
    dateEl.onchange = updateMeterHints;
    startEl.oninput = updateMeterHints;
    endEl.oninput = updateMeterHints;
    updateMeterHints();

    const commitSale = (dateISO, pump, tank, start, end, sold, isLate, isOverStock) => {
      const proj = roundByTank(tank.current - sold, tank);
      const recapId = nextSeqId('REKAP', state.salesRecaps.map(r => r.id));
      const user = state.currentUser?.name || state.role;
      const ts = nowTimestamp(dateISO);
      tank.current = proj;
      state.salesRecaps.unshift({
        id: recapId, dateISO, date: formatDateID(dateISO), pumpId: pump.id, tankId: tank.id, fuel: tank.fuel,
        meterStart: start, meterEnd: end, qty: sold, isLate, overStockFlag: isOverStock, overStockDiff: isOverStock ? proj : 0,
        status: 'TERSIMPAN', reversedById: null, createdBy: user, createdAt: ts
      });
      state.ledger.unshift({
        dateISO, date: ts, ref: recapId, tank: tank.id, fuel: tank.fuel, type: 'PENJUALAN',
        delta: -sold, balance: proj, user,
        note: `Pompa ${pump.id}${isLate ? ' [Input susulan]' : ''}${isOverStock ? ' [TEMUAN: melebihi stok sistem]' : ''}`
      });
      if (isOverStock) {
        const fId = nextSeqId('TMN', state.findings.map(f => f.id));
        state.findings.unshift({
          id: fId, dateISO, date: formatDateID(dateISO), tankId: tank.id, fuel: tank.fuel,
          stockBefore: roundByTank(proj + sold, tank), stockAfter: proj, diff: proj,
          note: `Penjualan ${recapId} (${fmtNum(sold)} L) melebihi stok sistem; perlu diperiksa lewat BA.`
        });
        pushNotification({
          recipient: 'Pemilik SPBU', type: 'STOK_MINUS',
          title: `Temuan stok negatif ${tank.id} (${recapId})`,
          message: `Penjualan ${fmtNum(sold)} L membuat saldo ${fmtNum(proj)} L. Dicatat sebagai temuan untuk BA.`
        });
      }
      showToast(`Penjualan ${fmtNum(sold)} L (${pump.id} → ${tank.id}) tersimpan${isLate ? ' [Input susulan]' : ''}${isOverStock ? ' dengan temuan BA' : ''}.`);
      render();
    };

    formMeter.onsubmit = (e) => {
      e.preventDefault();
      const dateISO = dateEl.value;
      if (!dateISO || dateISO > getTodayISO()) return showToast('Tanggal tidak boleh melebihi hari ini.', true);
      if (!guardPeriodOpen(dateISO, 'Input meter')) return;
      const pump = state.pump_tank_map.find(p => p.id === pumpEl.value);
      const tank = pump ? state.tanks.find(t => t.id === pump.tankId) : null;
      const start = Number(startEl.value);
      const end = Number(endEl.value);
      if (!tank || end < start) return showToast('Meter akhir tidak boleh lebih kecil dari meter awal.', true);
      const sold = roundByTank(end - start, tank);
      if (sold <= 0) return showToast('Selisih meter harus lebih dari 0 L.', true);
      const isLate = dateISO < getTodayISO();

      // [T-07] Tidak memotong diam-diam dengan Math.max
      if (sold > tank.current) {
        const diff = roundByTank(tank.current - sold, tank);
        openModal('Peringatan: Penjualan Melebihi Stok Sistem', `
          <div class="inline-alert inline-alert--danger">
            Penjualan <strong>${fmtNum(sold)} L</strong> (${escapeHtml(pump.id)}) melebihi stok sistem <strong>${escapeHtml(tank.id)} (${fmtNum(tank.current)} L)</strong>.
          </div>
          <p>Jika dilanjutkan, saldo ${escapeHtml(tank.id)} akan menjadi <strong>${fmtNum(diff)} L</strong> dengan jejak audit lengkap, dan selisihnya otomatis dicatat sebagai <strong>temuan untuk diperiksa melalui BA</strong>.</p>
        `, `<button type="button" class="btn btn-destructive" id="confirm-overstock">Konfirmasi &amp; Catat Temuan BA</button>`);
        el('confirm-overstock').onclick = () => {
          closeModal();
          commitSale(dateISO, pump, tank, start, end, sold, isLate, true);
        };
        return;
      }
      commitSale(dateISO, pump, tank, start, end, sold, isLate, false);
    };
  }

  const btnDip = el('btn-calc-dip');
  if (btnDip) {
    btnDip.onclick = () => {
      const tid = el('dip-tank').value;
      const cm = Number(el('dip-cm').value);
      const res = interpolateDipstick(tid, cm);
      el('dip-result').innerHTML = res
        ? `Estimasi volume: <strong class="tabular">${fmtNum(res.liter)} Liter</strong> (${escapeHtml(res.method)}).`
        : 'Data kalibrasi belum tersedia untuk tangki ini.';
    };
  }

  const btnSaveDip = el('btn-save-dip');
  if (btnSaveDip) {
    btnSaveDip.onclick = () => {
      const dateISO = el('dip-date').value;
      if (!dateISO || dateISO > getTodayISO()) return showToast('Tanggal ukur tidak valid.', true);
      if (!guardPeriodOpen(dateISO, 'Hasil ukur tangki')) return;
      const tid = el('dip-tank').value;
      const cm = Number(el('dip-cm').value);
      const res = interpolateDipstick(tid, cm);
      if (!res) return showToast('Data kalibrasi belum tersedia.', true);
      const tank = state.tanks.find(t => t.id === tid);
      const variance = roundByTank(res.liter - tank.current, tank);
      const isLate = dateISO < getTodayISO();
      const id = nextSeqId('UKUR', state.tankMeasurements.map(m => m.id));
      state.tankMeasurements.unshift({
        id, dateISO, date: formatDateID(dateISO), tankId: tank.id, fuel: tank.fuel,
        dipCm: cm, physicalLiter: res.liter, theoreticalLiter: tank.current,
        variance, tolerance: tank.tolerance, isLate, status: 'TERSIMPAN', reversedById: null,
        createdBy: state.currentUser?.name || state.role, createdAt: nowTimestamp(dateISO)
      });
      if (Math.abs(variance) > tank.tolerance) {
        pushNotification({
          recipient: 'Pemilik SPBU', type: 'SELISIH_UKUR',
          title: `Selisih ukur ${tank.id} melewati toleransi (${id})`,
          message: `Fisik ${fmtNum(res.liter)} L vs teoritis ${fmtNum(tank.current)} L (selisih ${variance > 0 ? '+' : ''}${fmtNum(variance)} L > ±${fmtNum(tank.tolerance)} L).`
        });
      }
      showToast(`Hasil ukur ${id} tersimpan (selisih ${variance > 0 ? '+' : ''}${fmtNum(variance)} L).`);
      render();
    };
  }

  // Payables
  const payFilter = el('payable-filter-select');
  if (payFilter) payFilter.onchange = (e) => { state.payableFilter = e.target.value; render(); };

  document.querySelectorAll('[data-pay-inv]').forEach(btn => {
    btn.onclick = () => {
      const inv = state.payables.find(p => p.id === btn.dataset.payInv);
      if (!inv || inv.status === 'DIBATALKAN') return;
      const sisa = Math.max(0, inv.total - inv.paid);
      openModal(`Pembayaran ${inv.id}`, `
        <p class="mb-16">Sisa tagihan saat ini: <strong class="tabular">${fmtRp(sisa)}</strong></p>
        <div class="form-group">
          <label class="form-label" for="pay-date">Tanggal Pembayaran</label>
          <input id="pay-date" class="input" type="date" value="${getTodayISO()}" max="${getTodayISO()}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="pay-amt">Nominal Pembayaran (Rp)</label>
          <input id="pay-amt" class="input tabular" type="number" max="${sisa}" value="${sisa}" />
        </div>
      `, `<button class="btn btn-primary" id="confirm-pay">Catat &amp; Terbitkan BKK</button>`);
      el('confirm-pay').onclick = () => {
        const payDate = el('pay-date').value;
        if (!guardPeriodOpen(payDate, 'Pembayaran faktur')) return;
        const amt = Number(el('pay-amt').value);
        if (!amt || amt <= 0 || amt > sisa) return showToast('Nominal tidak valid atau melebihi sisa hutang.', true);
        inv.paid += amt;
        inv.status = inv.paid >= inv.total ? 'LUNAS' : 'SEBAGIAN_DIBAYAR';
        const bkkNo = nextSeqId('BKK', state.payables.flatMap(x => (x.payments || []).map(pm => pm.bkkNo)));
        if (!inv.payments) inv.payments = [];
        inv.payments.push({ dateISO: payDate, date: formatDateID(payDate), amount: amt, user: state.currentUser?.name || state.role, bkkNo });
        closeModal(); showToast(`Pembayaran ${fmtRp(amt)} berhasil dicatat (${bkkNo}). Status: ${statusLabel(inv.status)}.`); render();
      };
    };
  });

  document.querySelectorAll('[data-print-bkk]').forEach(btn => {
    btn.onclick = () => {
      const inv = state.payables.find(p => p.id === btn.dataset.printBkk);
      if (!inv) return;
      openModal(`Bukti Kas Keluar — ${inv.id}`, `
        <div class="print-sheet">
          <div class="print-header">
            <div><strong>BUKTI KAS KELUAR (BKK)</strong><div class="text-muted">SIM-BBM SPBU</div></div>
            <div style="text-align:right;" class="tabular"><strong>${escapeHtml(inv.id)}</strong><div>${escapeHtml(inv.date)}</div><div>${invoiceBadges(inv)}</div></div>
          </div>
          <p><strong>Dibayarkan kepada:</strong> ${escapeHtml(inv.supplier)}</p>
          <p><strong>Total Tagihan:</strong> ${fmtRp(inv.total)}</p>
          <p><strong>Sudah Dibayar:</strong> ${fmtRp(inv.paid)}</p>
          <p><strong>Sisa Hutang:</strong> ${inv.status === 'DIBATALKAN' ? 'Rp 0 (Faktur Dibatalkan)' : fmtRp(Math.max(0, inv.total - inv.paid))}</p>
          ${inv.payments && inv.payments.length > 0 ? `
            <table class="mt-12">
              <thead><tr><th>No. BKK</th><th>Tanggal</th><th>Nominal</th><th>Dicatat Oleh</th></tr></thead>
              <tbody>${inv.payments.map(pm => `<tr><td class="tabular">${escapeHtml(pm.bkkNo)}</td><td>${escapeHtml(pm.date)}</td><td class="tabular">${fmtRp(pm.amount)}</td><td>${escapeHtml(pm.user)}</td></tr>`).join('')}</tbody>
            </table>
          ` : '<p class="form-hint mt-12">Belum ada riwayat pembayaran.</p>'}
        </div>
      `, `<button class="btn btn-primary" onclick="window.print()">Cetak BKK</button>`);
    };
  });

  // [T-14, T-15] Reports & Period Closing
  const repMonth = el('rep-month');
  if (repMonth) repMonth.onchange = (e) => { state.reportFilter.bulan = e.target.value; render(); };
  const repBbm = el('rep-bbm');
  if (repBbm) repBbm.onchange = (e) => { state.reportFilter.bbm = e.target.value; render(); };
  const repTank = el('rep-tank');
  if (repTank) repTank.onchange = (e) => { state.reportFilter.tangki = e.target.value; render(); };

  const btnClosePeriod = el('btn-close-period');
  if (btnClosePeriod) {
    btnClosePeriod.onclick = () => {
      const ym = state.reportFilter.bulan || getTodayISO().slice(0, 7);
      openModal(`Tutup Periode ${formatMonthID(ym)} (${ym})`, `
        <p>Menutup periode membuat seluruh form dan aksi transaksi pada tanggal dalam bulan <strong>${escapeHtml(ym)}</strong> menjadi <strong>read-only</strong>.</p>
      `, `<button type="button" class="btn btn-destructive" id="confirm-close-period">Ya, Tutup Periode</button>`);
      el('confirm-close-period').onclick = () => {
        const p = getPeriod(ym);
        p.status = 'DITUTUP';
        p.closedBy = state.currentUser?.name || state.role;
        p.closedAt = nowTimestamp();
        p.logs.unshift({ action: 'DITUTUP', user: p.closedBy, timestamp: p.closedAt, reason: '' });
        closeModal(); showToast(`Periode ${ym} berhasil ditutup (read-only).`); render();
      };
    };
  }

  const btnReopenPeriod = el('btn-reopen-period');
  if (btnReopenPeriod) {
    btnReopenPeriod.onclick = () => {
      const ym = state.reportFilter.bulan || getTodayISO().slice(0, 7);
      openModal(`Buka Kembali Periode ${formatMonthID(ym)} (${ym})`, `
        <div class="form-group">
          <label class="form-label" for="reopen-reason">Alasan Pembukaan Kembali (Wajib)</label>
          <textarea id="reopen-reason" class="textarea" placeholder="Jelaskan alasan membuka kembali periode..."></textarea>
        </div>
      `, `<button type="button" class="btn btn-primary" id="confirm-reopen-period">Buka Kembali Periode</button>`);
      el('confirm-reopen-period').onclick = () => {
        const reason = el('reopen-reason').value.trim();
        if (!reason) return showToast('Alasan pembukaan kembali periode wajib diisi.', true);
        const p = getPeriod(ym);
        const user = state.currentUser?.name || state.role;
        const ts = nowTimestamp();
        p.status = 'TERBUKA';
        p.logs.unshift({ action: 'BUKA_KEMBALI', user, timestamp: ts, reason });
        closeModal(); showToast(`Periode ${ym} dibuka kembali. Alasan tercatat.`); render();
      };
    };
  }

  const btnCsv = el('btn-export-csv');
  if (btnCsv) {
    btnCsv.onclick = () => {
      const data = buildReportData();
      const ym = state.reportFilter.bulan || 'semua';
      if (state.reportTab === 'kartu') {
        downloadCsv(`kartu-stok-fr16-${ym}.csv`,
          ['Waktu', 'Ref', 'Tangki', 'BBM', 'Tipe', 'Mutasi(L)', 'Saldo(L)', 'Pengguna', 'Catatan'],
          data.kartuRows.map(r => [r.date, r.ref, r.tank, r.fuel, r.type, r.delta, r.balance, r.user, r.note || '']));
      } else if (state.reportTab === 'fr17') {
        downloadCsv(`persediaan-mutasi-fr17-${ym}.csv`,
          ['Tangki', 'BBM', 'Stok Awal(L)', 'Penerimaan(L)', 'Penjualan(L)', 'Penyesuaian BA(L)', 'Pembalikan(L)', 'Stok Akhir(L)', 'Kapasitas(L)'],
          data.fr17Rows.map(r => [r.tank, r.fuel, r.startBalance, r.penerimaan, r.penjualan, r.penyesuaian, r.pembalikan, r.endBalance, r.capacity]));
      } else if (state.reportTab === 'fr18') {
        const rows = [
          ...data.fr18PO.map(p => ['PO', p.id, p.date, p.fuel, p.qty, p.unitPrice, p.qty * p.unitPrice, statusLabel(p.status), p.supplier]),
          ...data.fr18BPB.map(b => ['BPB', b.id, b.date, `${b.tank} ${b.fuel}`, b.qty, '', b.selisihPenerimaan || 0, statusLabel(b.status), b.doNo]),
          ...data.fr18Inv.map(i => ['FAKTUR', i.id, i.date, i.supplier, i.qty, i.unitPrice, i.total, `${statusLabel(i.status)}${isInvoiceOverdue(i) ? ' [Jatuh Tempo]' : ''}`, `Dibayar: ${i.paid}`])
        ];
        downloadCsv(`penerimaan-pembelian-hutang-fr18-${ym}.csv`,
          ['Jenis', 'Nomor', 'Tanggal', 'Item/Supplier', 'Volume(L)', 'Harga Satuan', 'Total/Selisih', 'Status', 'Keterangan'], rows);
      } else {
        downloadCsv(`selisih-susut-fr19-${ym}.csv`,
          ['Tanggal', 'Sumber', 'Ref', 'Tangki', 'BBM', 'Teoritis/DO(L)', 'Fisik/Ukur(L)', 'Selisih(L)', 'Toleransi(L)', 'Status', 'Keterangan'],
          data.fr19Rows.map(r => [r.date, r.source, r.ref, r.tank, r.fuel, r.expected, r.actual, r.diff, r.tolerance, r.status, r.note]));
      }
    };
  }

  const btnPrintRep = el('btn-print-report');
  if (btnPrintRep) btnPrintRep.onclick = () => window.print();
}

/* ---------- [T-18] Pencarian Cepat ⌘K (Menu + Dokumen) ---------- */
function searchDocuments(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results = [];
  state.pps.forEach(p => {
    if (p.id.toLowerCase().includes(q) || p.fuel.toLowerCase().includes(q)) {
      results.push({ docType: 'PP', id: p.id, sub: `${p.fuel} · ${statusLabel(p.status)}`, page: 'approvals', tabKey: 'approvalTab', tabVal: 'pp' });
    }
  });
  state.bas.forEach(b => {
    if (b.id.toLowerCase().includes(q) || b.tank.toLowerCase().includes(q)) {
      results.push({ docType: 'BA', id: b.id, sub: `${b.tank} · ${statusLabel(b.status)}`, page: 'approvals', tabKey: 'approvalTab', tabVal: 'ba' });
    }
  });
  state.pos.forEach(po => {
    if (po.id.toLowerCase().includes(q) || po.ppId.toLowerCase().includes(q)) {
      results.push({ docType: 'PO', id: po.id, sub: `${po.fuel} · ${statusLabel(po.status)}`, page: 'po' });
    }
  });
  state.bpbs.forEach(b => {
    if (b.id.toLowerCase().includes(q) || b.doNo.toLowerCase().includes(q)) {
      results.push({ docType: 'BPB', id: b.id, sub: `${b.doNo} · ${statusLabel(b.status)}`, page: 'bpb', tabKey: 'bpbTab', tabVal: 'bpb' });
    }
  });
  state.payables.forEach(inv => {
    if (inv.id.toLowerCase().includes(q) || inv.supplier.toLowerCase().includes(q)) {
      results.push({ docType: 'Faktur', id: inv.id, sub: `${inv.supplier} · ${statusLabel(inv.status)}${isInvoiceOverdue(inv) ? ' · Jatuh Tempo' : ''}`, page: 'payables' });
    }
  });
  return results.slice(0, 12);
}

/* ---------- Global Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  applyDemoModeVisibility();

  // [T-21] Deteksi aktivitas pengguna (throttled) untuk reset idle timer
  let lastTouchEmit = 0;
  ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(evt => {
    document.addEventListener(evt, () => {
      if (!state.loggedIn) return;
      const now = Date.now();
      if (now - lastTouchEmit > 1500) { lastTouchEmit = now; touchActivity(); }
    }, { passive: true });
  });

  // [T-20] Login dengan lockout per username
  el('form-login').onsubmit = (e) => {
    e.preventDefault();
    const u = el('login-username').value.trim().toLowerCase();
    const p = el('login-password').value;
    const rec = getLockoutRecord(u);

    if (rec.lockedUntil && Date.now() < rec.lockedUntil) {
      startLockoutCountdown(u);
      return setLoginAlert(`Akun "${u}" terkunci sementara. Sisa waktu kunci: ${formatRemainingLock(rec.lockedUntil - Date.now())}.`);
    }

    const acc = state.accounts.find(a => a.username.toLowerCase() === u);
    const validPass = acc ? (acc.password || 'spbu2026') : 'spbu2026';

    if (!acc || p !== validPass) {
      rec.failedAttempts += 1;
      if (rec.failedAttempts >= MAX_LOGIN_ATTEMPTS) {
        rec.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
        startLockoutCountdown(u);
        return setLoginAlert(`Terlalu banyak percobaan gagal (5x) untuk "${u}". Akun terkunci sementara: ${formatRemainingLock(LOCKOUT_DURATION_MS)}.`);
      }
      return setLoginAlert(`Username atau kata sandi salah (${rec.failedAttempts}/${MAX_LOGIN_ATTEMPTS}) untuk "${u}".`);
    }
    if (acc.status === 'Nonaktif') {
      return setLoginAlert('Akun Anda berstatus Nonaktif. Hubungi Pemilik SPBU.');
    }
    if (acc.mustChange) {
      state.pendingUser = acc;
      return switchLoginForm('first');
    }
    enterApp(acc);
  };

  el('form-first-password').onsubmit = (e) => {
    e.preventDefault();
    const p1 = el('new-pass').value;
    const p2 = el('confirm-pass').value;
    if (p1.length < 8 || !/[a-zA-Z]/.test(p1) || !/\d/.test(p1)) {
      return setLoginAlert('Kata sandi wajib minimal 8 karakter dengan kombinasi huruf dan angka.');
    }
    if (p1 !== p2) return setLoginAlert('Konfirmasi kata sandi tidak cocok.');
    if (state.pendingUser) {
      state.pendingUser.mustChange = false;
      state.pendingUser.password = p1;
      const acc = state.pendingUser;
      state.pendingUser = null;
      enterApp(acc);
    }
  };

  el('form-forgot').onsubmit = (e) => {
    e.preventDefault();
    setLoginAlert('Tautan pemulihan telah dikirim ke email terdaftar Pemilik SPBU.', true);
  };

  el('btn-show-forgot').onclick = () => switchLoginForm('forgot');
  el('btn-back-login').onclick = () => switchLoginForm('login');
  el('btn-cancel-first-pass').onclick = () => switchLoginForm('login');

  document.querySelectorAll('[data-demo-user]').forEach(btn => {
    btn.onclick = () => {
      if (!DEMO_MODE) return;
      el('login-username').value = btn.dataset.demoUser;
      el('login-password').value = 'spbu2026';
      switchLoginForm('login');
    };
  });

  // App controls
  el('btn-logout').onclick = () => performLogout();

  // [T-19] Role switcher hanya aktif jika DEMO_MODE === true dan pengguna sudah login.
  // HAPUS fitur ini sebelum produksi!
  el('role-switcher').onchange = (e) => {
    if (!DEMO_MODE || !state.loggedIn) return;
    state.role = e.target.value;
    state.highlightDocId = null;
    render();
    showToast(`Peran demo diubah ke ${state.role}`);
  };

  document.querySelectorAll('[data-ui-mode]').forEach(btn => {
    btn.onclick = () => {
      if (!DEMO_MODE) return;
      state.uiMode = btn.dataset.uiMode;
      document.querySelectorAll('[data-ui-mode]').forEach(b => b.classList.toggle('active', b === btn));
      render();
    };
  });

  el('btn-mobile-menu').onclick = () => el('sidebar').classList.toggle('open');

  // [T-18] Pencarian cepat ⌘K: menu + nomor dokumen (PP, BA, PO, BPB, Faktur)
  function openSearchPalette() {
    const allowedMenus = NAV_ITEMS.filter(i => i.roles.includes(state.role));
    const renderCmdResults = (q) => {
      const lq = q.trim().toLowerCase();
      const menuMatches = allowedMenus.filter(i => i.label.toLowerCase().includes(lq));
      const docMatches = searchDocuments(q);
      const allowedPageIds = new Set(allowedMenus.map(m => m.id));
      const visibleDocs = docMatches.filter(d => allowedPageIds.has(d.page));

      let html = '';
      if (menuMatches.length > 0) {
        html += `<div class="cmd-group-label">Menu</div>`;
        html += menuMatches.map(i => `<button type="button" class="nav-item" data-cmd-go="${i.id}">${escapeHtml(i.label)}</button>`).join('');
      }
      if (visibleDocs.length > 0) {
        html += `<div class="cmd-group-label">Dokumen</div>`;
        html += visibleDocs.map((d, idx) => `
          <button type="button" class="nav-item" data-cmd-doc="${idx}">
            <span class="nav-item-left"><span class="badge badge-outline">${escapeHtml(d.docType)}</span> <strong class="tabular">${escapeHtml(d.id)}</strong></span>
            <span class="text-muted" style="font-size:12px;">${escapeHtml(d.sub)}</span>
          </button>
        `).join('');
      }
      el('cmd-results').innerHTML = html || '<p class="text-muted" style="padding:10px;">Menu atau dokumen tidak ditemukan.</p>';
      el('cmd-results').querySelectorAll('[data-cmd-go]').forEach(b => {
        b.onclick = () => { state.page = b.dataset.cmdGo; state.highlightDocId = null; closeModal(); render(); };
      });
      el('cmd-results').querySelectorAll('[data-cmd-doc]').forEach(b => {
        b.onclick = () => {
          const d = visibleDocs[Number(b.dataset.cmdDoc)];
          if (!d) return;
          state.page = d.page;
          if (d.tabKey) state[d.tabKey] = d.tabVal;
          state.highlightDocId = d.id;
          closeModal();
          render();
          showToast(`Membuka ${d.docType} ${d.id}`);
        };
      });
    };

    openModal('Pencarian Cepat (⌘K)', `
      <input id="cmd-input" class="input mb-16" placeholder="Ketik nama menu atau nomor dokumen (PP, PO, BPB, BA, INV)..." autofocus />
      <div class="nav-list" id="cmd-results"></div>
    `);
    renderCmdResults('');
    el('cmd-input').oninput = (e) => renderCmdResults(e.target.value);
  }

  el('btn-open-search').onclick = openSearchPalette;
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && state.loggedIn) {
      e.preventDefault();
      openSearchPalette();
    }
  });
});
