/* ==========================================================================
   SIM-BBM SPBU v1.1 — Logika Interaktif & Data Dummy (script.js)
   ========================================================================== */

const state = {
  loggedIn: false,
  currentUser: null,
  role: 'Pemilik SPBU',
  page: 'dashboard',
  uiMode: 'normal', // normal | loading | empty
  failedLogins: 0,
  lockedUntil: null,
  pendingUser: null,
  masterTab: 'bbm',
  bpbTab: 'bpb',
  reportTab: 'kartu',
  approvalTab: 'pp',
  poFilter: 'Semua',
  payableFilter: 'Semua',
  reportFilter: { bulan: '2026-12', bbm: 'Semua', tangki: 'Semua' },

  accounts: [
    { id: 'U-01', name: 'I Gede Raditya', username: 'pemilik@spbu.id', role: 'Pemilik SPBU', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 08:15' },
    { id: 'U-02', name: 'I Ngurah Rai Krisna', username: 'pengawas@spbu.id', role: 'Pengawas', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 07:40' },
    { id: 'U-03', name: 'Kadek Satya Giri', username: 'admin@spbu.id', role: 'Admin', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 08:02' },
    { id: 'U-04', name: 'I Made Bagus Abiyoga', username: 'operator@spbu.id', role: 'Operator', status: 'Aktif', mustChange: false, lastLogin: '28 Des 2026, 06:00' },
    { id: 'U-05', name: 'Wayan Surya', username: 'baru@spbu.id', role: 'Operator', status: 'Aktif', mustChange: true, lastLogin: 'Belum pernah' },
    { id: 'U-06', name: 'Made Dika', username: 'nonaktif@spbu.id', role: 'Operator', status: 'Nonaktif', mustChange: false, lastLogin: '12 Nov 2026, 15:22' }
  ],

  tanks: [
    { id: 'T-01', fuel: 'Pertalite', capacity: 30000, current: 21450, min: 8000, tolerance: 150, rounding: '2 Desimal', unitPrice: 10000 },
    { id: 'T-02', fuel: 'Pertamax', capacity: 20000, current: 6400, min: 7000, tolerance: 100, rounding: '2 Desimal', unitPrice: 12950 },
    { id: 'T-03', fuel: 'Bio Solar', capacity: 25000, current: 4100, min: 6000, tolerance: 120, rounding: 'Bilangan Bulat', unitPrice: 6800 }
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

  suppliers: [
    { id: 'SUP-01', name: 'PT Pertamina Patra Niaga', pic: 'Budi Santoso', phone: '0361-445512', term: '14 Hari', status: 'Aktif' },
    { id: 'SUP-02', name: 'PT Energi Nusantara Bali', pic: 'Dewi Lestari', phone: '0361-778901', term: '7 Hari', status: 'Aktif' }
  ],

  pps: [
    { id: 'PP/2026/12/014', date: '28 Des 2026', fuel: 'Pertamax', qty: 8000, supplier: 'PT Pertamina Patra Niaga', status: 'Menunggu Persetujuan', note: 'Stok mendekati batas minimum (6.400 L / min 7.000 L).', rejectReason: '' },
    { id: 'PP/2026/12/013', date: '27 Des 2026', fuel: 'Bio Solar', qty: 10000, supplier: 'PT Pertamina Patra Niaga', status: 'Disetujui', note: 'Kritis di bawah stok minimum 6.000 L.', rejectReason: '' },
    { id: 'PP/2026/12/012', date: '25 Des 2026', fuel: 'Pertalite', qty: 12000, supplier: 'PT Energi Nusantara Bali', status: 'Ditolak', note: 'Pengisian awal akhir tahun.', rejectReason: 'Volume terlalu besar, sesuaikan menjadi 8.000 L.' }
  ],

  bas: [
    { id: 'BA/2026/12/004', date: '28 Des 2026', tank: 'T-02 (Pertamax)', teoritis: 6620, fisik: 6400, selisih: -220, tolerance: 100, status: 'Menunggu Persetujuan', reason: 'Indikasi susut penguapan dan selisih nozzle 3.', rejectReason: '' },
    { id: 'BA/2026/12/003', date: '20 Des 2026', tank: 'T-01 (Pertalite)', teoritis: 18500, fisik: 18310, selisih: -190, tolerance: 150, status: 'Disetujui', reason: 'Terkonfirmasi setelah tera ulang.', rejectReason: '' }
  ],

  pos: [
    { id: 'PO/2026/12/009', ppId: 'PP/2026/12/013', date: '27 Des 2026', fuel: 'Bio Solar', qty: 10000, supplier: 'PT Pertamina Patra Niaga', status: 'Menunggu Pengiriman', voidReason: '' },
    { id: 'PO/2026/12/008', ppId: 'PP/2026/12/010', date: '23 Des 2026', fuel: 'Pertalite', qty: 8000, supplier: 'PT Pertamina Patra Niaga', status: 'Selesai', voidReason: '' }
  ],

  bpbs: [
    { id: 'BPB/2026/12/008', poId: 'PO/2026/12/008', doNo: 'DO-88291', date: '24 Des 2026', tank: 'T-01', fuel: 'Pertalite', before: 14000, after: 22000, qty: 8000, invoiced: true, note: 'Sesuai surat jalan.' }
  ],

  payables: [
    { id: 'INV/2026/12/088', poId: 'PO/2026/12/008', supplier: 'PT Pertamina Patra Niaga', date: '24 Des 2026', due: '27 Des 2026', total: 80000000, paid: 30000000, status: 'Jatuh Tempo' },
    { id: 'INV/2026/12/091', poId: 'PO/2026/12/009', supplier: 'PT Pertamina Patra Niaga', date: '27 Des 2026', due: '10 Jan 2027', total: 68000000, paid: 0, status: 'Belum Lunas' },
    { id: 'INV/2026/12/072', poId: 'PO/2026/12/005', supplier: 'PT Energi Nusantara Bali', date: '10 Des 2026', due: '17 Des 2026', total: 51800000, paid: 51800000, status: 'Lunas' }
  ],

  ledger: [
    { date: '28 Des 2026, 07:10', ref: 'METER-H28', tank: 'T-02', fuel: 'Pertamax', type: 'Penjualan', delta: -480, balance: 6400, user: 'I Made Bagus Abiyoga', note: 'Input meter pompa harian' },
    { date: '28 Des 2026, 07:05', ref: 'METER-H28', tank: 'T-01', fuel: 'Pertalite', type: 'Penjualan', delta: -550, balance: 21450, user: 'I Made Bagus Abiyoga', note: 'Input meter pompa harian' },
    { date: '24 Des 2026, 11:20', ref: 'BPB/2026/12/008', tank: 'T-01', fuel: 'Pertalite', type: 'Penerimaan', delta: 8000, balance: 22000, user: 'I Ngurah Rai Krisna', note: 'Bongkar DO-88291' }
  ]
};

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Panel Pemilik SPBU', roles: ['Pemilik SPBU', 'Pengawas', 'Admin'] },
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
const fmtNum = (n) => new Intl.NumberFormat('id-ID').format(Number(n) || 0);
const fmtRp = (n) => 'Rp ' + fmtNum(n);
const el = (id) => document.getElementById(id);

function showToast(msg, isError = false) {
  const root = el('toast-root');
  root.innerHTML = `<div class="toast ${isError ? 'toast--error' : ''}">${msg}</div>`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { root.innerHTML = ''; }, 3000);
}

function docBadge(status) {
  const map = {
    'Disetujui': 'badge-solid',
    'Selesai': 'badge-solid',
    'Lunas': 'badge-solid',
    'Aktif': 'badge-solid',
    'Menunggu Persetujuan': 'badge-soft',
    'Menunggu Pengiriman': 'badge-soft',
    'Sebagian Dibayar': 'badge-soft',
    'Belum Lunas': 'badge-outline',
    'Draft': 'badge-outline',
    'Nonaktif': 'badge-outline',
    'Ditolak': 'badge-danger',
    'Jatuh Tempo': 'badge-danger',
    'Dibatalkan': 'badge-danger'
  };
  return `<span class="badge ${map[status] || 'badge-soft'}">${status}</span>`;
}

function tankStatus(t) {
  if (t.current <= t.min * 0.75) return { label: 'Kritis', cls: 'badge-danger', bar: 'tank-bar-fill--critical' };
  if (t.current <= t.min) return { label: 'Mendekati Minimum', cls: 'badge-soft', bar: 'tank-bar-fill--low' };
  return { label: 'Aman', cls: 'badge-solid', bar: '' };
}

function closeModal() {
  el('modal-root').innerHTML = '';
}

function openModal(title, bodyHtml, footerHtml = '', wide = false) {
  el('modal-root').innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card ${wide ? 'modal-card--wide' : ''}">
        <div class="modal-header">
          <h3 class="card-title">${title}</h3>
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

function enterApp(account) {
  state.loggedIn = true;
  state.currentUser = account;
  state.role = account.role;
  state.failedLogins = 0;
  el('role-switcher').value = account.role;
  state.page = account.role === 'Operator' ? 'meter' : 'dashboard';
  if (account.role === 'Operator') state.page = 'meter';
  el('login-view').classList.add('hidden');
  el('app-view').classList.remove('hidden');
  render();
  showToast(`Selamat datang, ${account.name} (${account.role})`);
}

/* ---------- Sidebar & Routing ---------- */
function renderSidebar() {
  const allowed = NAV_ITEMS.filter(item => item.roles.includes(state.role));
  if (!allowed.some(i => i.id === state.page)) {
    state.page = allowed[0].id;
  }
  const pendingCount = state.pps.filter(p => p.status === 'Menunggu Persetujuan').length +
                       state.bas.filter(b => b.status === 'Menunggu Persetujuan').length;

  el('sidebar-nav').innerHTML = allowed.map(item => {
    const label = (item.id === 'dashboard' && state.role !== 'Pemilik SPBU')
      ? 'Ringkasan Operasional' : item.label;
    const badge = (item.id === 'approvals' && pendingCount > 0)
      ? `<span class="nav-badge">${pendingCount}</span>` : '';
    return `
      <button type="button" class="nav-item ${state.page === item.id ? 'active' : ''}" data-nav="${item.id}">
        <span class="nav-item-left">${label}</span>
        ${badge}
      </button>
    `;
  }).join('');

  el('sidebar-nav').querySelectorAll('[data-nav]').forEach(btn => {
    btn.onclick = () => {
      state.page = btn.dataset.nav;
      el('sidebar').classList.remove('open');
      render();
    };
  });

  const activeItem = allowed.find(i => i.id === state.page);
  el('breadcrumb-current').textContent = (activeItem?.id === 'dashboard' && state.role !== 'Pemilik SPBU')
    ? 'Ringkasan Operasional' : (activeItem?.label || '');
}

function renderDemoStatePlaceholder() {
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
  const pendingPP = state.pps.filter(p => p.status === 'Menunggu Persetujuan').length;
  const pendingBA = state.bas.filter(b => b.status === 'Menunggu Persetujuan').length;
  const dueCount = state.payables.filter(p => p.status === 'Jatuh Tempo').length;
  const activeStaff = state.accounts.filter(a => a.status === 'Aktif' && a.role !== 'Pemilik SPBU').length;

  return `
    <div class="page-header">
      <div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <h1 class="page-title">${isOwner ? 'Panel Pemilik SPBU' : 'Ringkasan Operasional'}</h1>
          ${isOwner ? '<span class="badge badge-outline">Akses Khusus Pemilik</span>' : ''}
        </div>
        <p class="page-subtitle">Ringkasan stok tangki, penjualan, hutang, dan persetujuan aktif.</p>
      </div>
      <div class="page-header-actions">
        ${isOwner ? `<button type="button" class="btn btn-primary" data-go="approvals">Tinjau Antrean (${pendingPP + pendingBA})</button>` : ''}
        <button type="button" class="btn btn-secondary" data-go="reports">Kartu Stok</button>
      </div>
    </div>

    <div class="grid-4 mb-20">
      <div class="card">
        <div class="caption-label">Total Penjualan Hari Ini</div>
        <div class="stat-value stat-value--sm mt-12">1.030 L</div>
        <p class="form-hint">Akumulasi meter pompa</p>
      </div>
      <div class="card">
        <div class="caption-label">Menunggu Persetujuan</div>
        <div class="stat-value stat-value--sm mt-12">${pendingPP + pendingBA}</div>
        <p class="form-hint">${pendingPP} PP · ${pendingBA} BA Penyesuaian</p>
      </div>
      <div class="card">
        <div class="caption-label">Hutang Jatuh Tempo</div>
        <div class="stat-value stat-value--sm mt-12 ${dueCount > 0 ? 'stat-value--ember' : ''}">${dueCount}</div>
        <p class="form-hint">Faktur melewati tempo</p>
      </div>
      <div class="card">
        <div class="caption-label">Staf Operasional Aktif</div>
        <div class="stat-value stat-value--sm mt-12">${activeStaff}</div>
        <p class="form-hint">Operator, Pengawas, Admin</p>
      </div>
    </div>

    <div class="grid-3 mb-20">
      ${state.tanks.map(t => {
        const pct = Math.min(100, Math.round((t.current / t.capacity) * 100));
        const st = tankStatus(t);
        return `
          <div class="card">
            <div class="card-header" style="margin-bottom:4px;">
              <strong>${t.id} · ${t.fuel}</strong>
              <span class="badge ${st.cls}">${st.label}</span>
            </div>
            <div class="stat-value stat-value--sm mt-12">${fmtNum(t.current)} <span style="font-size:15px;font-weight:500;color:#737373;">L</span></div>
            <div class="tank-bar"><div class="tank-bar-fill ${st.bar}" style="width:${pct}%"></div></div>
            <div class="card-desc tabular">Kapasitas ${fmtNum(t.capacity)} L · Minimum ${fmtNum(t.min)} L (${pct}%)</div>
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
            ${state.pps.filter(p => p.status === 'Menunggu Persetujuan').map(p => `
              <tr>
                <td class="tabular"><strong>${p.id}</strong></td>
                <td>PP Pembelian</td>
                <td>${p.fuel} — ${fmtNum(p.qty)} L</td>
                <td>${docBadge(p.status)}</td>
                <td>${isOwner ? `<button type="button" class="btn btn-primary btn-sm" data-approve-pp="${p.id}">Setujui</button>` : '<span class="text-muted">Menunggu Pemilik</span>'}</td>
              </tr>
            `).join('')}
            ${state.bas.filter(b => b.status === 'Menunggu Persetujuan').map(b => `
              <tr>
                <td class="tabular"><strong>${b.id}</strong></td>
                <td>BA Penyesuaian</td>
                <td>${b.tank} — Selisih <span class="text-ember tabular">${b.selisih} L</span></td>
                <td>${docBadge(b.status)}</td>
                <td>${isOwner ? `<button type="button" class="btn btn-primary btn-sm" data-approve-ba="${b.id}">Setujui</button>` : '<span class="text-muted">Menunggu Pemilik</span>'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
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
                <td><strong>${a.name}</strong></td>
                <td>${a.username}</td>
                <td><span class="badge badge-soft">${a.role}</span></td>
                <td>${docBadge(a.status)}</td>
                <td class="text-muted">${a.lastLogin}</td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-outline btn-sm" data-reset-staff="${a.id}">Reset Sandi</button>
                    <button type="button" class="btn ${a.status === 'Aktif' ? 'btn-destructive' : 'btn-secondary'} btn-sm" data-toggle-staff="${a.id}">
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
        <p class="page-subtitle">Kelola data jenis BBM, kapasitas tangki, kalibrasi dipstick, supplier, dan ambang toleransi.</p>
      </div>
    </div>

    <div class="tabs">
      <button type="button" class="tab-btn ${state.masterTab === 'bbm' ? 'active' : ''}" data-master-tab="bbm">BBM &amp; Tangki</button>
      <button type="button" class="tab-btn ${state.masterTab === 'supplier' ? 'active' : ''}" data-master-tab="supplier">Data Supplier</button>
      <button type="button" class="tab-btn ${state.masterTab === 'param' ? 'active' : ''}" data-master-tab="param">Parameter &amp; Toleransi</button>
    </div>

    ${state.masterTab === 'bbm' ? `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Daftar Tangki Pendam &amp; BBM</div>
          <button type="button" class="btn btn-outline btn-sm" id="btn-open-calibration">Lihat Kalibrasi Dipstick</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tangki</th><th>Jenis BBM</th><th>Kapasitas (L)</th><th>Harga / Liter</th><th>Pembulatan</th></tr></thead>
            <tbody>
              ${state.tanks.map(t => `
                <tr>
                  <td><strong>${t.id}</strong></td>
                  <td>${t.fuel}</td>
                  <td class="tabular">${fmtNum(t.capacity)} L</td>
                  <td class="tabular">${fmtRp(t.unitPrice)}</td>
                  <td><span class="badge badge-soft">${t.rounding}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${state.masterTab === 'supplier' ? `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Daftar Supplier BBM</div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode</th><th>Nama Supplier</th><th>PIC</th><th>Telepon</th><th>Termin</th><th>Status</th></tr></thead>
            <tbody>
              ${state.suppliers.map(s => `
                <tr>
                  <td><strong>${s.id}</strong></td>
                  <td>${s.name}</td>
                  <td>${s.pic}</td>
                  <td class="tabular">${s.phone}</td>
                  <td>${s.term}</td>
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
        <div class="card-header"><div class="card-title">Ambang Batas Stok Minimum &amp; Toleransi Susut</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tangki / BBM</th><th>Stok Minimum (L)</th><th>Batas Toleransi Selisih (L)</th><th>Aksi</th></tr></thead>
            <tbody>
              ${state.tanks.map(t => `
                <tr>
                  <td><strong>${t.id} · ${t.fuel}</strong></td>
                  <td><input class="input tabular" style="max-width:140px;" type="number" value="${t.min}" data-min-input="${t.id}" /></td>
                  <td><input class="input tabular" style="max-width:140px;" type="number" value="${t.tolerance}" data-tol-input="${t.id}" /></td>
                  <td><button type="button" class="btn btn-primary btn-sm" data-save-param="${t.id}">Simpan</button></td>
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
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">PP &amp; BA Penyesuaian</h1>
        <p class="page-subtitle">Alur persetujuan Permintaan Pembelian dan Berita Acara selisih stok.</p>
      </div>
      ${state.role === 'Pengawas' ? '<button type="button" class="btn btn-primary" id="btn-new-pp">+ Buat PP Baru</button>' : ''}
    </div>

    <div class="tabs">
      <button type="button" class="tab-btn ${state.approvalTab === 'pp' ? 'active' : ''}" data-approval-tab="pp">Permintaan Pembelian (PP)</button>
      <button type="button" class="tab-btn ${state.approvalTab === 'ba' ? 'active' : ''}" data-approval-tab="ba">Berita Acara (BA) Penyesuaian</button>
    </div>

    ${state.approvalTab === 'pp' ? `
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>No. PP</th><th>Tanggal</th><th>BBM &amp; Volume</th><th>Supplier</th><th>Status</th><th>Catatan</th><th>Aksi</th></tr></thead>
            <tbody>
              ${state.pps.map(p => `
                <tr>
                  <td class="tabular"><strong>${p.id}</strong></td>
                  <td>${p.date}</td>
                  <td class="tabular">${p.fuel} · ${fmtNum(p.qty)} L</td>
                  <td>${p.supplier}</td>
                  <td>${docBadge(p.status)}</td>
                  <td class="text-muted">${p.rejectReason ? `<span class="text-ember">Ditolak: ${p.rejectReason}</span>` : p.note}</td>
                  <td>
                    ${isOwner && p.status === 'Menunggu Persetujuan' ? `
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn btn-primary btn-sm" data-approve-pp="${p.id}">Setujui</button>
                        <button type="button" class="btn btn-destructive btn-sm" data-reject-pp="${p.id}">Tolak</button>
                      </div>
                    ` : '<span class="text-muted">—</span>'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>No. BA</th><th>Tanggal</th><th>Tangki</th><th>Teoritis vs Fisik</th><th>Selisih</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${state.bas.map(b => `
                <tr>
                  <td class="tabular"><strong>${b.id}</strong></td>
                  <td>${b.date}</td>
                  <td>${b.tank}</td>
                  <td class="tabular">${fmtNum(b.teoritis)} / ${fmtNum(b.fisik)} L</td>
                  <td class="tabular text-ember"><strong>${b.selisih} L</strong></td>
                  <td>${docBadge(b.status)}</td>
                  <td>
                    ${isOwner && b.status === 'Menunggu Persetujuan' ? `
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn btn-primary btn-sm" data-approve-ba="${b.id}">Setujui</button>
                        <button type="button" class="btn btn-destructive btn-sm" data-reject-ba="${b.id}">Tolak</button>
                      </div>
                    ` : '<span class="text-muted">—</span>'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `}
  `;
}

function renderPurchaseOrders() {
  const readyPPs = state.pps.filter(p => p.status === 'Disetujui' && !state.pos.some(po => po.ppId === p.id));
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Daftar &amp; Cetak PO</h1>
        <p class="page-subtitle">Terbitkan Purchase Order dari PP yang sudah disetujui dan cetak 3 rangkap.</p>
      </div>
    </div>

    ${readyPPs.length > 0 ? `
      <div class="card mb-20">
        <div class="card-header"><div class="card-title">PP Disetujui — Siap Terbit PO</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>No. PP</th><th>BBM</th><th>Volume</th><th>Supplier</th><th>Aksi</th></tr></thead>
            <tbody>
              ${readyPPs.map(p => `
                <tr>
                  <td class="tabular"><strong>${p.id}</strong></td>
                  <td>${p.fuel}</td>
                  <td class="tabular">${fmtNum(p.qty)} L</td>
                  <td>${p.supplier}</td>
                  <td>${state.role === 'Admin' ? `<button type="button" class="btn btn-primary btn-sm" data-issue-po="${p.id}">Terbitkan PO</button>` : '<span class="text-muted">Khusus Admin</span>'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    <div class="card">
      <div class="card-header"><div class="card-title">Riwayat Purchase Order (PO)</div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. PO</th><th>Ref. PP</th><th>Tanggal</th><th>BBM &amp; Volume</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.pos.map(po => `
              <tr>
                <td class="tabular"><strong>${po.id}</strong></td>
                <td class="tabular">${po.ppId}</td>
                <td>${po.date}</td>
                <td class="tabular">${po.fuel} · ${fmtNum(po.qty)} L</td>
                <td>${docBadge(po.status)}</td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-outline btn-sm" data-print-po="${po.id}">Cetak 3 Rangkap</button>
                    ${state.role === 'Admin' && po.status === 'Menunggu Pengiriman' ? `<button type="button" class="btn btn-destructive btn-sm" data-void-po="${po.id}">Void</button>` : ''}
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

function renderBPB() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Penerimaan BBM (BPB) &amp; Input Faktur</h1>
        <p class="page-subtitle">Pencocokan PO–DO–Ukur Tangki untuk menerbitkan BPB dan mencatat faktur supplier.</p>
      </div>
    </div>

    <div class="tabs">
      <button type="button" class="tab-btn ${state.bpbTab === 'bpb' ? 'active' : ''}" data-bpb-tab="bpb">Form &amp; Riwayat BPB</button>
      <button type="button" class="tab-btn ${state.bpbTab === 'faktur' ? 'active' : ''}" data-bpb-tab="faktur">Pencocokan &amp; Faktur</button>
    </div>

    ${state.bpbTab === 'bpb' ? `
      <div class="card mb-20">
        <div class="card-header"><div class="card-title">Catat Penerimaan BBM Baru (BPB)</div></div>
        <form id="form-bpb" class="grid-3">
          <div class="form-group">
            <label class="form-label">Nomor PO</label>
            <select class="select" id="bpb-po">
              ${state.pos.filter(p => p.status !== 'Dibatalkan').map(p => `<option value="${p.id}">${p.id} (${p.fuel})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Nomor Surat Jalan (DO)</label>
            <input class="input" id="bpb-do" placeholder="DO-99120" required />
          </div>
          <div class="form-group">
            <label class="form-label">Tangki Tujuan</label>
            <select class="select" id="bpb-tank">
              ${state.tanks.map(t => `<option value="${t.id}">${t.id} — ${t.fuel}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Ukur Sebelum Bongkar (L)</label>
            <input class="input tabular" id="bpb-before" type="number" min="0" value="4100" required />
          </div>
          <div class="form-group">
            <label class="form-label">Ukur Sesudah Bongkar (L)</label>
            <input class="input tabular" id="bpb-after" type="number" min="0" value="14100" required />
          </div>
          <div class="form-group" style="display:flex;align-items:flex-end;">
            <button type="submit" class="btn btn-primary btn-block">Simpan BPB &amp; Tambah Stok</button>
          </div>
        </form>
      </div>
    ` : ''}

    <div class="card">
      <div class="card-header"><div class="card-title">Riwayat BPB</div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. BPB</th><th>PO / DO</th><th>Tangki</th><th>Volume Masuk</th><th>Status Faktur</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.bpbs.map(b => `
              <tr>
                <td class="tabular"><strong>${b.id}</strong></td>
                <td class="tabular">${b.poId} · ${b.doNo}</td>
                <td>${b.tank} (${b.fuel})</td>
                <td class="tabular"><strong>+${fmtNum(b.qty)} L</strong></td>
                <td>${b.invoiced ? docBadge('Selesai') : docBadge('Belum Lunas')}</td>
                <td>${!b.invoiced && state.role === 'Admin' ? `<button type="button" class="btn btn-primary btn-sm" data-add-inv="${b.id}">Input Faktur</button>` : '<span class="text-muted">Tercatat</span>'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMeter() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Input Meter Pompa &amp; Ukur Tangki</h1>
        <p class="page-subtitle">Pencatatan harian penjualan nozzle dan hasil pengukuran fisik tangki (Liter / konversi dipstick).</p>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><div class="card-title">Catat Meter Pompa Harian</div></div>
        <form id="form-meter">
          <div class="form-group">
            <label class="form-label">Tangki / BBM</label>
            <select class="select" id="meter-tank">
              ${state.tanks.map(t => `<option value="${t.id}">${t.id} — ${t.fuel} (Stok: ${fmtNum(t.current)} L)</option>`).join('')}
            </select>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Meter Awal</label>
              <input class="input tabular" id="meter-start" type="number" value="125000" required />
            </div>
            <div class="form-group">
              <label class="form-label">Meter Akhir</label>
              <input class="input tabular" id="meter-end" type="number" value="125420" required />
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Simpan Penjualan Harian</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Konversi Dipstick Cepat (cm → Liter)</div></div>
        <div class="form-group">
          <label class="form-label">Tangki</label>
          <select class="select" id="dip-tank">
            ${state.tanks.map(t => `<option value="${t.id}">${t.id} — ${t.fuel}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Tinggi Ukur (cm)</label>
          <input class="input tabular" id="dip-cm" type="number" value="100" />
        </div>
        <button type="button" class="btn btn-secondary btn-block" id="btn-calc-dip">Konversi ke Liter</button>
        <p id="dip-result" class="form-hint mt-12">Masukkan tinggi ukur untuk melihat estimasi volume berdasarkan tabel kalibrasi.</p>
      </div>
    </div>
  `;
}

function renderPayables() {
  const totalHutang = state.payables.reduce((acc, p) => acc + Math.max(0, p.total - p.paid), 0);
  const jatuhTempo = state.payables.filter(p => p.status === 'Jatuh Tempo').reduce((acc, p) => acc + (p.total - p.paid), 0);
  const terbayar = state.payables.reduce((acc, p) => acc + p.paid, 0);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Hutang &amp; Pembayaran BKK</h1>
        <p class="page-subtitle">Pemantauan faktur supplier, pembayaran penuh/bertahap, dan cetak Bukti Kas Keluar.</p>
      </div>
    </div>

    <div class="grid-3 mb-20">
      <div class="card"><div class="caption-label">Total Sisa Hutang</div><div class="stat-value stat-value--sm mt-12">${fmtRp(totalHutang)}</div></div>
      <div class="card"><div class="caption-label">Melewati Jatuh Tempo</div><div class="stat-value stat-value--sm stat-value--ember mt-12">${fmtRp(jatuhTempo)}</div></div>
      <div class="card"><div class="caption-label">Total Sudah Dibayar</div><div class="stat-value stat-value--sm mt-12">${fmtRp(terbayar)}</div></div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. Faktur</th><th>Supplier</th><th>Jatuh Tempo</th><th>Sisa Tagihan</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${state.payables.map(p => {
              const sisa = p.total - p.paid;
              return `
                <tr>
                  <td class="tabular"><strong>${p.id}</strong></td>
                  <td>${p.supplier}</td>
                  <td>${p.due}</td>
                  <td class="tabular"><strong>${fmtRp(sisa)}</strong></td>
                  <td>${docBadge(p.status)}</td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      ${sisa > 0 && state.role === 'Admin' ? `<button type="button" class="btn btn-primary btn-sm" data-pay-inv="${p.id}">Bayar</button>` : ''}
                      <button type="button" class="btn btn-outline btn-sm" data-print-bkk="${p.id}">Cetak BKK</button>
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

function renderReports() {
  const rows = state.ledger.filter(r =>
    (state.reportFilter.bbm === 'Semua' || r.fuel === state.reportFilter.bbm) &&
    (state.reportFilter.tangki === 'Semua' || r.tank === state.reportFilter.tangki)
  );
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Kartu Stok Digital &amp; Pusat Laporan</h1>
        <p class="page-subtitle">Riwayat mutasi stok lengkap dengan jejak audit pengguna dan ekspor laporan.</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-outline" id="btn-export-csv">Ekspor CSV</button>
        <button type="button" class="btn btn-primary" id="btn-print-report">Cetak / PDF</button>
      </div>
    </div>

    <div class="card mb-20">
      <div class="toolbar">
        <div class="toolbar-group">
          <select class="select" style="width:auto;" id="rep-bbm">
            <option value="Semua">Semua BBM</option>
            <option value="Pertalite" ${state.reportFilter.bbm === 'Pertalite' ? 'selected' : ''}>Pertalite</option>
            <option value="Pertamax" ${state.reportFilter.bbm === 'Pertamax' ? 'selected' : ''}>Pertamax</option>
            <option value="Bio Solar" ${state.reportFilter.bbm === 'Bio Solar' ? 'selected' : ''}>Bio Solar</option>
          </select>
          <select class="select" style="width:auto;" id="rep-tank">
            <option value="Semua">Semua Tangki</option>
            ${state.tanks.map(t => `<option value="${t.id}" ${state.reportFilter.tangki === t.id ? 'selected' : ''}>${t.id}</option>`).join('')}
          </select>
        </div>
        <span class="badge badge-soft">${rows.length} catatan audit</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Waktu</th><th>Ref</th><th>Tangki / BBM</th><th>Tipe</th><th>Mutasi (L)</th><th>Saldo (L)</th><th>Pengguna</th></tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td class="text-muted">${r.date}</td>
                <td class="tabular"><strong>${r.ref}</strong></td>
                <td>${r.tank} · ${r.fuel}</td>
                <td><span class="badge badge-soft">${r.type}</span></td>
                <td class="tabular ${r.delta < 0 ? 'text-ember' : ''}"><strong>${r.delta > 0 ? '+' : ''}${fmtNum(r.delta)}</strong></td>
                <td class="tabular">${fmtNum(r.balance)}</td>
                <td>${r.user}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

/* ---------- Main Render & Event Binding ---------- */
function render() {
  renderSidebar();
  const placeholder = renderDemoStatePlaceholder();
  if (placeholder) {
    el('main-content').innerHTML = placeholder;
    return;
  }

  const views = {
    dashboard: renderDashboard,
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
}

function bindPageEvents() {
  document.querySelectorAll('[data-go]').forEach(btn => {
    btn.onclick = () => { state.page = btn.dataset.go; render(); };
  });

  // Approvals
  document.querySelectorAll('[data-approve-pp]').forEach(btn => {
    btn.onclick = () => {
      const pp = state.pps.find(p => p.id === btn.dataset.approvePp);
      if (pp) { pp.status = 'Disetujui'; showToast(`${pp.id} disetujui.`); render(); }
    };
  });

  document.querySelectorAll('[data-reject-pp]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.rejectPp;
      openModal(`Tolak ${id}`, `
        <div class="form-group">
          <label class="form-label">Alasan Penolakan (Wajib)</label>
          <textarea id="reject-reason" class="textarea" placeholder="Jelaskan alasan penolakan..."></textarea>
        </div>
      `, `<button class="btn btn-destructive" id="confirm-reject">Tolak Dokumen</button>`);
      el('confirm-reject').onclick = () => {
        const reason = el('reject-reason').value.trim();
        if (!reason) return showToast('Alasan penolakan wajib diisi.', true);
        const pp = state.pps.find(p => p.id === id);
        if (pp) { pp.status = 'Ditolak'; pp.rejectReason = reason; }
        closeModal(); showToast(`${id} ditolak.`); render();
      };
    };
  });

  document.querySelectorAll('[data-approve-ba]').forEach(btn => {
    btn.onclick = () => {
      const ba = state.bas.find(b => b.id === btn.dataset.approveBa);
      if (ba) { ba.status = 'Disetujui'; showToast(`${ba.id} disetujui. Saldo disesuaikan.`); render(); }
    };
  });

  document.querySelectorAll('[data-reject-ba]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.rejectBa;
      openModal(`Tolak ${id}`, `
        <div class="form-group">
          <label class="form-label">Alasan Penolakan (Wajib)</label>
          <textarea id="reject-reason" class="textarea" placeholder="Jelaskan alasan penolakan..."></textarea>
        </div>
      `, `<button class="btn btn-destructive" id="confirm-reject-ba">Tolak BA</button>`);
      el('confirm-reject-ba').onclick = () => {
        const reason = el('reject-reason').value.trim();
        if (!reason) return showToast('Alasan penolakan wajib diisi.', true);
        const ba = state.bas.find(b => b.id === id);
        if (ba) { ba.status = 'Ditolak'; ba.rejectReason = reason; }
        closeModal(); showToast(`${id} ditolak.`); render();
      };
    };
  });

  // Tabs
  document.querySelectorAll('[data-master-tab]').forEach(b => b.onclick = () => { state.masterTab = b.dataset.masterTab; render(); });
  document.querySelectorAll('[data-approval-tab]').forEach(b => b.onclick = () => { state.approvalTab = b.dataset.approvalTab; render(); });
  document.querySelectorAll('[data-bpb-tab]').forEach(b => b.onclick = () => { state.bpbTab = b.dataset.bpbTab; render(); });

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
        const username = el('st-user').value.trim();
        if (!name || !username) return showToast('Lengkapi nama dan email.', true);
        state.accounts.push({ id: 'U-0' + (state.accounts.length + 1), name, username, role: el('st-role').value, status: 'Aktif', mustChange: true, lastLogin: 'Belum pernah' });
        closeModal(); showToast('Akun staf berhasil dibuat (wajib ganti sandi).'); render();
      };
    };
  }

  document.querySelectorAll('[data-toggle-staff]').forEach(btn => {
    btn.onclick = () => {
      const a = state.accounts.find(u => u.id === btn.dataset.toggleStaff);
      if (a) {
        a.status = a.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        showToast(`${a.name} sekarang berstatus ${a.status}.`);
        render();
      }
    };
  });

  document.querySelectorAll('[data-reset-staff]').forEach(btn => {
    btn.onclick = () => {
      const a = state.accounts.find(u => u.id === btn.dataset.resetStaff);
      if (a) {
        a.mustChange = true;
        showToast(`Kata sandi sementara dikirim untuk ${a.name}.`);
        render();
      }
    };
  });

  // Master calibration & params
  const btnCal = el('btn-open-calibration');
  if (btnCal) {
    btnCal.onclick = () => {
      openModal('Tabel Kalibrasi Dipstick (cm → Liter)', `
        <table>
          <thead><tr><th>Tangki</th><th>Tinggi (cm)</th><th>Volume (L)</th></tr></thead>
          <tbody>
            ${state.calibration.map(c => `<tr><td>${c.tankId}</td><td class="tabular">${c.cm} cm</td><td class="tabular">${fmtNum(c.liter)} L</td></tr>`).join('')}
          </tbody>
        </table>
      `);
    };
  }

  document.querySelectorAll('[data-save-param]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.saveParam;
      const t = state.tanks.find(x => x.id === id);
      if (t) {
        t.min = Number(document.querySelector(`[data-min-input="${id}"]`).value) || t.min;
        t.tolerance = Number(document.querySelector(`[data-tol-input="${id}"]`).value) || t.tolerance;
        showToast(`Parameter ${id} berhasil diperbarui.`);
      }
    };
  });

  // PO
  document.querySelectorAll('[data-issue-po]').forEach(btn => {
    btn.onclick = () => {
      const pp = state.pps.find(p => p.id === btn.dataset.issuePo);
      if (pp) {
        const poId = `PO/2026/12/0${10 + state.pos.length}`;
        state.pos.unshift({ id: poId, ppId: pp.id, date: '28 Des 2026', fuel: pp.fuel, qty: pp.qty, supplier: pp.supplier, status: 'Menunggu Pengiriman', voidReason: '' });
        showToast(`${poId} diterbitkan.`); render();
      }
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
            <div style="text-align:right;" class="tabular"><strong>${po.id}</strong><div>${po.date}</div></div>
          </div>
          <p><strong>Supplier:</strong> ${po.supplier}</p>
          <p><strong>Referensi PP:</strong> ${po.ppId}</p>
          <p class="mt-12"><strong>Item:</strong> ${po.fuel} — <span class="tabular">${fmtNum(po.qty)} Liter</span></p>
          <div class="print-sign-grid">
            <div>Rangkap 1<div class="print-sign-line">Supplier</div></div>
            <div>Rangkap 2<div class="print-sign-line">Pengawas</div></div>
            <div>Rangkap 3<div class="print-sign-line">Arsip Admin</div></div>
          </div>
        </div>
      `, `<button class="btn btn-primary" onclick="window.print()">Cetak Sekarang</button>`, true);
    };
  });

  document.querySelectorAll('[data-void-po]').forEach(btn => {
    btn.onclick = () => {
      const po = state.pos.find(p => p.id === btn.dataset.voidPo);
      if (po) { po.status = 'Dibatalkan'; showToast(`${po.id} dibatalkan (Void).`); render(); }
    };
  });

  // BPB Form
  const formBpb = el('form-bpb');
  if (formBpb) {
    formBpb.onsubmit = (e) => {
      e.preventDefault();
      const before = Number(el('bpb-before').value);
      const after = Number(el('bpb-after').value);
      const qty = after - before;
      if (qty <= 0) return showToast('Ukur sesudah harus lebih besar dari sebelum.', true);
      const tank = state.tanks.find(t => t.id === el('bpb-tank').value);
      tank.current = Math.min(tank.capacity, tank.current + qty);
      const bpbId = `BPB/2026/12/00${state.bpbs.length + 8}`;
      state.bpbs.unshift({ id: bpbId, poId: el('bpb-po').value, doNo: el('bpb-do').value, date: '28 Des 2026', tank: tank.id, fuel: tank.fuel, before, after, qty, invoiced: false });
      state.ledger.unshift({ date: '28 Des 2026, 13:15', ref: bpbId, tank: tank.id, fuel: tank.fuel, type: 'Penerimaan', delta: qty, balance: tank.current, user: state.currentUser?.name || state.role, note: 'Bongkar BBM' });
      showToast(`${bpbId} tersimpan (+${fmtNum(qty)} L).`);
      render();
    };
  }

  // Meter Form
  const formMeter = el('form-meter');
  if (formMeter) {
    formMeter.onsubmit = (e) => {
      e.preventDefault();
      const s = Number(el('meter-start').value);
      const end = Number(el('meter-end').value);
      if (end < s) return showToast('Meter akhir tidak boleh lebih kecil dari awal.', true);
      const sold = end - s;
      const tank = state.tanks.find(t => t.id === el('meter-tank').value);
      tank.current = Math.max(0, tank.current - sold);
      state.ledger.unshift({ date: '28 Des 2026, 13:20', ref: 'METER-H28', tank: tank.id, fuel: tank.fuel, type: 'Penjualan', delta: -sold, balance: tank.current, user: state.currentUser?.name || state.role, note: 'Input meter harian' });
      showToast(`Penjualan ${fmtNum(sold)} L tersimpan.`);
      render();
    };
  }

  const btnDip = el('btn-calc-dip');
  if (btnDip) {
    btnDip.onclick = () => {
      const tid = el('dip-tank').value;
      const cm = Number(el('dip-cm').value);
      const pts = state.calibration.filter(c => c.tankId === tid).sort((a, b) => Math.abs(a.cm - cm) - Math.abs(b.cm - cm));
      el('dip-result').innerHTML = pts.length
        ? `Estimasi terdekat (${pts[0].cm} cm): <strong>${fmtNum(pts[0].liter)} Liter</strong>.`
        : 'Data kalibrasi belum tersedia.';
    };
  }

  // Payables
  document.querySelectorAll('[data-pay-inv]').forEach(btn => {
    btn.onclick = () => {
      const inv = state.payables.find(p => p.id === btn.dataset.payInv);
      if (!inv) return;
      const sisa = inv.total - inv.paid;
      openModal(`Pembayaran ${inv.id}`, `
        <p class="mb-16">Sisa tagihan saat ini: <strong class="tabular">${fmtRp(sisa)}</strong></p>
        <div class="form-group">
          <label class="form-label">Nominal Pembayaran (Rp)</label>
          <input id="pay-amt" class="input tabular" type="number" max="${sisa}" value="${sisa}" />
        </div>
      `, `<button class="btn btn-primary" id="confirm-pay">Catat &amp; Terbitkan BKK</button>`);
      el('confirm-pay').onclick = () => {
        const amt = Number(el('pay-amt').value);
        if (amt <= 0 || amt > sisa) return showToast('Nominal tidak valid atau melebihi sisa hutang.', true);
        inv.paid += amt;
        inv.status = inv.paid >= inv.total ? 'Lunas' : 'Sebagian Dibayar';
        closeModal(); showToast(`Pembayaran ${fmtRp(amt)} berhasil dicatat.`); render();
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
            <div style="text-align:right;" class="tabular"><strong>${inv.id}</strong><div>${inv.date}</div></div>
          </div>
          <p><strong>Dibayarkan kepada:</strong> ${inv.supplier}</p>
          <p><strong>Total Tagihan:</strong> ${fmtRp(inv.total)}</p>
          <p><strong>Sudah Dibayar:</strong> ${fmtRp(inv.paid)}</p>
          <p><strong>Sisa Hutang:</strong> ${fmtRp(inv.total - inv.paid)}</p>
        </div>
      `, `<button class="btn btn-primary" onclick="window.print()">Cetak BKK</button>`);
    };
  });

  // Reports
  const repBbm = el('rep-bbm');
  if (repBbm) repBbm.onchange = (e) => { state.reportFilter.bbm = e.target.value; render(); };
  const repTank = el('rep-tank');
  if (repTank) repTank.onchange = (e) => { state.reportFilter.tangki = e.target.value; render(); };

  const btnCsv = el('btn-export-csv');
  if (btnCsv) {
    btnCsv.onclick = () => {
      const header = 'Waktu,Ref,Tangki,BBM,Tipe,Mutasi(L),Saldo(L),Pengguna\n';
      const body = state.ledger.map(r => `"${r.date}","${r.ref}","${r.tank}","${r.fuel}","${r.type}",${r.delta},${r.balance},"${r.user}"`).join('\n');
      const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kartu-stok-spbu.csv';
      a.click();
      showToast('File CSV berhasil diunduh.');
    };
  }

  const btnPrintRep = el('btn-print-report');
  if (btnPrintRep) btnPrintRep.onclick = () => window.print();
}

/* ---------- Global Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // Login handlers
  el('form-login').onsubmit = (e) => {
    e.preventDefault();
    if (state.lockedUntil && Date.now() < state.lockedUntil) {
      return setLoginAlert('Akun terkunci sementara. Silakan coba beberapa saat lagi.');
    }
    const u = el('login-username').value.trim().toLowerCase();
    const p = el('login-password').value;
    const acc = state.accounts.find(a => a.username.toLowerCase() === u);

    if (!acc || p !== 'spbu2026') {
      state.failedLogins += 1;
      if (state.failedLogins >= 5) {
        state.lockedUntil = Date.now() + 15 * 60 * 1000;
        return setLoginAlert('Terlalu banyak percobaan gagal (5x). Akun terkunci sementara 15 menit.');
      }
      return setLoginAlert(`Username atau kata sandi salah (${state.failedLogins}/5).`);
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
      el('login-username').value = btn.dataset.demoUser;
      el('login-password').value = 'spbu2026';
      switchLoginForm('login');
    };
  });

  // App controls
  el('btn-logout').onclick = () => {
    state.loggedIn = false;
    el('app-view').classList.add('hidden');
    el('login-view').classList.remove('hidden');
    switchLoginForm('login');
  };

  el('role-switcher').onchange = (e) => {
    state.role = e.target.value;
    render();
    showToast(`Peran demo diubah ke ${state.role}`);
  };

  document.querySelectorAll('[data-ui-mode]').forEach(btn => {
    btn.onclick = () => {
      state.uiMode = btn.dataset.uiMode;
      document.querySelectorAll('[data-ui-mode]').forEach(b => b.classList.toggle('active', b === btn));
      render();
    };
  });

  el('btn-mobile-menu').onclick = () => el('sidebar').classList.toggle('open');

  // Search palette (Cmd/Ctrl + K)
  function openSearchPalette() {
    const allowed = NAV_ITEMS.filter(i => i.roles.includes(state.role));
    openModal('Pencarian Cepat (⌘K)', `
      <input id="cmd-input" class="input mb-16" placeholder="Ketik nama menu..." autofocus />
      <div class="nav-list" id="cmd-results">
        ${allowed.map(i => `<button type="button" class="nav-item" data-cmd-go="${i.id}">${i.label}</button>`).join('')}
      </div>
    `);
    const bindCmd = () => {
      document.querySelectorAll('[data-cmd-go]').forEach(b => {
        b.onclick = () => { state.page = b.dataset.cmdGo; closeModal(); render(); };
      });
    };
    bindCmd();
    el('cmd-input').oninput = (e) => {
      const q = e.target.value.toLowerCase();
      el('cmd-results').innerHTML = allowed
        .filter(i => i.label.toLowerCase().includes(q))
        .map(i => `<button type="button" class="nav-item" data-cmd-go="${i.id}">${i.label}</button>`)
        .join('') || '<p class="text-muted">Menu tidak ditemukan.</p>';
      bindCmd();
    };
  }

  el('btn-open-search').onclick = openSearchPalette;
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && state.loggedIn) {
      e.preventDefault();
      openSearchPalette();
    }
  });
});
