'use strict';
/* Inti panel operator: shell (sidebar + topbar), dashboard, dan komponen bersama */

const Admin = {
  periode: { tahun: new Date().getFullYear(), bulan: 0 },
  hitung: { menunggu: 0, penggunaan: 0 },
  shell: null, konten: null, side: null, cnt: {}, nav: {}, autoBuka: null
};

const MENU = [
  { grup: 'Utama', item: [['dashboard', 'Dashboard', 'dashboard'], ['peminjaman', 'Peminjaman', 'clip', 'menunggu'], ['pemindahan', 'Pemindahan', 'swap'], ['pengembalian', 'Pengembalian', 'checksq'], ['penggunaan', 'Penggunaan', 'laptop', 'penggunaan']] },
  { grup: 'Operasional', item: [['pengambilan', 'Pengambilan Barang', 'box'], ['pengembalian-barang', 'Pengembalian Barang', 'undo']] },
  { grup: 'Data', item: [['barang', 'Data Barang BMN', 'database'], ['master', 'Data Master', 'folder'], ['arsip', 'Arsip Dokumen', 'file'], ['template', 'Template Dokumen', 'file', 'admin'], ['user', 'Kelola User', 'users', 'admin']] }
];
function bangunShell() {
  const me = Sesi.ambil().me;

  const navEl = h('div', { class: 'nav' });
  MENU.forEach(function (g) {
    const items = g.item.filter(function (x) { return x[3] !== 'admin' || me.role === 'admin'; });
    navEl.appendChild(h('div', { class: 'navgrp' }, g.grup));
    items.forEach(function (x) {
      const a = h('a', { href: '#/app/' + x[0] }, icon(x[2]), x[1]);
      if (x[3] === 'menunggu' || x[3] === 'penggunaan') { const c = h('span', { class: 'cnt ' + (x[3] === 'penggunaan' ? 't' : ''), style: { display: 'none' } }); a.appendChild(c); Admin.cnt[x[3]] = c; }
      if (x[3] === 'admin') a.appendChild(h('span', { class: 'tagadm' }, 'ADMIN'));
      Admin.nav[x[0]] = a; navEl.appendChild(a);
    });
  });

  const inisial = (me.nama || me.username || '?').trim().charAt(0).toUpperCase();
  const side = h('aside', { class: 'side noprint' },
    h('div', { class: 'brand' }, h('div', { class: 'mark' }, icon('shield', 22)), 'BMN App'),
    navEl,
    h('div', { class: 'foot' }, h('button', { class: 'me', type: 'button', onclick: ModalAkun }, h('div', { class: 'avatar' }, inisial),
      h('div', { class: 'grow trunc' }, h('div', { class: 'strong trunc' }, me.nama || me.username), h('small', null, me.peran || '')), icon('sliders', 16))));
  const burger = h('button', { class: 'burger', type: 'button', 'aria-label': 'Menu', onclick: function () { side.classList.toggle('open'); } }, icon('menu'));
  const konten = h('div', { class: 'content' });
  const shell = h('div', { class: 'app' }, side,
    h('div', { class: 'main' }, h('div', { class: 'topbar noprint' }, burger, h('span', { class: 'crumb' }, 'BMN Portal'), h('span', { class: 'sep' }, '›'), h('span', null, 'Operator & Admin Workspace'), h('span', { class: 'online' }, 'Sistem terhubung')), konten));
  Admin.shell = shell; Admin.konten = konten; Admin.side = side;
}

function gambarHitung() {
  const set = function (k, n) { const c = Admin.cnt[k]; if (!c) return; c.textContent = String(n); c.style.display = n > 0 ? '' : 'none'; };
  set('menunggu', Admin.hitung.menunggu); set('penggunaan', Admin.hitung.penggunaan);
}
async function segarkanHitung() {
  try {
    const d = await api('dashboard.data', { tahun: Admin.periode.tahun, bulan: Admin.periode.bulan || undefined });
    Admin.hitung = { menunggu: d.kartu.menungguDiambil, penggunaan: d.kartu.penggunaanAktif }; gambarHitung(); return d;
  } catch (e) { return null; }
}

function adminNama() { const m = (location.hash || '').match(/^#\/app\/([\w-]+)/); return m ? m[1] : 'dashboard'; }
function AdminRender() { AdminPasang(adminNama()); }

function AdminPasang(nama) {
  const sesi = Sesi.ambil();
  if (!sesi) { Admin.shell = null; location.hash = '#/login'; return; }
  if (!Admin.shell) bangunShell();
  if (!document.body.contains(Admin.shell)) mount(Admin.shell);
  Object.keys(Admin.nav).forEach(function (k) { Admin.nav[k].classList.toggle('on', k === nama); });
  Admin.side.classList.remove('open');
  if (typeof HALAMAN_ADMIN !== 'undefined' && !HALAMAN_ADMIN.template && typeof HalTemplate === 'function') {
    HALAMAN_ADMIN.template = HalTemplate;
  }
  const fn = HALAMAN_ADMIN[nama] || (nama === 'template' && typeof HalTemplate === 'function' ? HalTemplate : null);
  if (!fn) { pasang(Admin.konten, kartuGalat(new Error('Halaman tidak ditemukan.'))); return; }
 if ((nama === 'user' || nama === 'template') && sesi.me.role !== 'admin') {
    pasang(Admin.konten, h('div', { class: 'card center' }, h('div', { class: 'empty' }, icon('lock'), h('h3', null, 'Akses Ditolak'), h('p', { class: 'muted' }, 'Halaman ini hanya dapat diakses oleh Admin Master.')), h('a', { class: 'btn primary', href: '#/app/dashboard' }, 'Kembali ke Dashboard')));
    return;
  }
  pasang(Admin.konten, skeleton(5));
  fn(Admin.konten);
  segarkanHitung();
}

function keluar() { Sesi.hapus(); Admin.shell = null; Admin.cnt = {}; Admin.nav = {}; location.hash = '#/login'; }

function ModalAkun() {
  const me = Sesi.ambil().me;
  const lama = h('input', { class: 'input', type: 'password', autocomplete: 'current-password' });
  const baru = h('input', { class: 'input', type: 'password', autocomplete: 'new-password' });
  const ulang = h('input', { class: 'input', type: 'password', autocomplete: 'new-password' });
  const ganti = h('button', { class: 'btn primary', type: 'button' }, icon('key', 16), 'Ganti Kata Sandi');
  const d = bukaDialog({
    judul: 'Akun Saya', sub: me.nama + ' • ' + me.peran,
    isi: h('div', { class: 'stack' }, fField('Kata sandi lama', lama), fField('Kata sandi baru', baru, { hint: 'Minimal 8 karakter, mengandung huruf dan angka.' }), fField('Ulangi kata sandi baru', ulang)),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); keluar(); } }, icon('logout', 16), 'Keluar Akun'), ganti]
  });
  ganti.addEventListener('click', async function () {
    if (baru.value !== ulang.value) { toast('Kata sandi baru dan pengulangannya tidak sama.', 'err'); return; }
    const r = await jalankan(ganti, function () { return api('auth.gantiPassword', { passwordLama: lama.value, passwordBaru: baru.value }); });
    if (r) { toast('Kata sandi diperbarui. Silakan login kembali.', 'ok'); d.tutup(); keluar(); }
  });
}

// ---------- kepala halaman ----------
function kepalaHalaman(judul, sub, aksi) {
  return h('div', { class: 'page-h' }, h('div', null, h('h1', null, judul), sub ? h('p', null, sub) : null), aksi && aksi.length ? h('div', { class: 'acts' }, aksi) : null);
}
function periodeTeks() { return (Admin.periode.bulan ? BLN_PANJANG[Admin.periode.bulan - 1] + ' ' : 'Tahun ') + Admin.periode.tahun; }
function filterPeriode(tgl) {
  if (!tgl) return false;
  if (String(tgl).slice(0, 4) !== String(Admin.periode.tahun)) return false;
  return !Admin.periode.bulan || parseInt(String(tgl).slice(5, 7), 10) === Admin.periode.bulan;
}

// ============================================================
// GRAFIK SVG
// ============================================================
function svgEl(tag, attrs) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
  tambahAnak(e, Array.prototype.slice.call(arguments, 2));
  return e;
}
const WARNA_SERI = { peminjaman: '#0F9D84', pemindahan: '#2563EB', pengembalian: '#E8590C', penggunaan: '#F59E0B' };

function grafikBatang(bulanan, bulanAktif) {
  const W = 720, H = 260, L = 34, B = 26, T = 10, R = 8, pw = W - L - R, ph = H - T - B;
  const seri = Object.keys(bulanan);
  let maks = 1; seri.forEach(function (s) { bulanan[s].forEach(function (v) { if (v > maks) maks = v; }); });
  const langkah = maks <= 4 ? 1 : Math.ceil(maks / 4), atas = langkah * 4;
  const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': 'Grafik transaksi per bulan' });
  for (let i = 0; i <= 4; i++) {
    const y = T + ph - (ph * i) / 4;
    svg.appendChild(svgEl('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: '#E2E8F0', 'stroke-width': 1 }));
    const t = svgEl('text', { x: L - 6, y: y + 3, 'text-anchor': 'end' }); t.textContent = String(i * langkah); svg.appendChild(t);
  }
  const gw = pw / 12, bw = Math.max(3, (gw - 8) / seri.length);
  for (let m = 0; m < 12; m++) {
    if (bulanAktif === m + 1) svg.appendChild(svgEl('rect', { x: L + m * gw + 1, y: T, width: gw - 2, height: ph, fill: 'rgba(45,212,191,.12)', rx: 6 }));
    seri.forEach(function (s, i) {
      const v = bulanan[s][m], hh = (ph * v) / atas;
      const r = svgEl('rect', { x: L + m * gw + 4 + i * bw, y: T + ph - hh, width: bw - 1, height: Math.max(hh, v ? 2 : 0), fill: WARNA_SERI[s], rx: 2 });
      r.appendChild(svgEl('title')); r.firstChild.textContent = s + ' ' + BLN_PANJANG[m] + ': ' + v + ' transaksi';
      svg.appendChild(r);
    });
    const lb = svgEl('text', { x: L + m * gw + gw / 2, y: H - 8, 'text-anchor': 'middle' }); lb.textContent = BLN[m]; svg.appendChild(lb);
  }
  return svg;
}

function donut(kondisi) {
  const data = [['Baik', kondisi['Baik'] || 0, '#0F9D84'], ['Rusak Ringan', kondisi['Rusak Ringan'] || 0, '#F59E0B'], ['Rusak Berat', kondisi['Rusak Berat'] || 0, '#EF4444']];
  const total = data.reduce(function (a, x) { return a + x[1]; }, 0), R = 54, C = 2 * Math.PI * R;
  const svg = svgEl('svg', { viewBox: '0 0 140 140', width: 170, height: 170, role: 'img', 'aria-label': 'Kondisi barang dikembalikan' });
  svg.appendChild(svgEl('circle', { cx: 70, cy: 70, r: R, fill: 'none', stroke: '#E2E8F0', 'stroke-width': 16 }));
  let off = 0;
  if (total) data.forEach(function (x) {
    if (!x[1]) return;
    const len = (x[1] / total) * C;
    svg.appendChild(svgEl('circle', { cx: 70, cy: 70, r: R, fill: 'none', stroke: x[2], 'stroke-width': 16, 'stroke-dasharray': len + ' ' + (C - len), 'stroke-dashoffset': -off, transform: 'rotate(-90 70 70)' }));
    off += len;
  });
  const pct = total ? Math.round((data[0][1] / total) * 100) : 0;
  const t1 = svgEl('text', { x: 70, y: 70, 'text-anchor': 'middle', class: 'donut-c', style: 'font-size:24px;fill:#0F172A' }); t1.textContent = total ? pct + '%' : '—';
  const t2 = svgEl('text', { x: 70, y: 88, 'text-anchor': 'middle', style: 'font-size:9px;fill:#64748B;font-family:var(--f-body)' }); t2.textContent = total ? 'KONDISI BAIK' : 'BELUM ADA DATA';
  svg.appendChild(t1); svg.appendChild(t2);
  return { svg: svg, data: data, total: total };
}

// ============================================================
// DASHBOARD
// ============================================================
async function HalDashboard(konten) {
  let d;
  try { d = await api('dashboard.data', { tahun: Admin.periode.tahun, bulan: Admin.periode.bulan || undefined }); } catch (e) { pasang(konten, kartuGalat(e, function () { HalDashboard(konten); })); return; }
  Admin.hitung = { menunggu: d.kartu.menungguDiambil, penggunaan: d.kartu.penggunaanAktif }; gambarHitung();
  const k = d.kartu;
  const kartu = function (kelas, judul, n, sat, sub, ik) { return h('div', { class: 'kpi ' + kelas }, h('div', { class: 'ico' }, icon(ik)), h('div', { class: 't' }, judul), h('div', { class: 'n' }, String(n), ' ', h('small', null, sat)), h('div', { class: 's' }, sub)); };
  const dn = donut(d.kondisi);
  const tabel = TabelData({
    perHalaman: 6, kosong: 'Belum ada pengajuan peminjaman.', cari: function (r) { return r.kode + ' ' + r.nama; },
    kolom: [
      { judul: 'Kode', kelas: 'code', render: function (r) { return r.kode; } },
      { judul: 'Peminjam', render: function (r) { return h('div', null, h('div', { class: 'strong' }, r.nama), h('div', { class: 'small' }, r.unitKerja)); } },
      { judul: 'Barang', render: function (r) { return r.items.length + ' unit — ' + r.items.map(function (i) { return i.namaBarang; }).join(', '); } },
      { judul: 'Tanggal', render: function (r) { return rentangTgl(r.tglPeminjam, r.rencanaKembali); } },
      { judul: 'Status', render: function (r) { return badge(r.statusPeminjaman); } },
      { judul: '', kelas: 'right', render: function (r) { return h('button', { class: 'btn sm ' + (r.statusPeminjaman === 'Diajukan' ? 'primary' : 'outline'), type: 'button', onclick: function () { Admin.autoBuka = { jenis: 'peminjaman', kode: r.kode }; location.hash = '#/app/peminjaman'; } }, icon('eye', 14), 'Lihat'); } }
    ]
  });
tabel.set(d.terbaru);
  const t0 = new Date().getFullYear();
  const daftarTahun = [];
  for (let y = t0 - 3; y <= t0 + 1; y++) daftarTahun.push(y);

  const selBulanDash = h('select', {
    class: 'input',
    'aria-label': 'Filter bulan dashboard',
    style: { width: 'auto', minWidth: '150px' },
    onchange: function (e) {
      Admin.periode.bulan = Number(e.target.value);
      AdminRender();
    }
  },
    h('option', { value: '0', selected: Admin.periode.bulan === 0 }, 'Semua Bulan'),
    BLN_PANJANG.map(function (b, i) {
      return h('option', { value: String(i + 1), selected: Admin.periode.bulan === i + 1 }, b);
    })
  );

  const selTahunDash = h('select', {
    class: 'input',
    'aria-label': 'Filter tahun dashboard',
    style: { width: 'auto', minWidth: '105px' },
    onchange: function (e) {
      Admin.periode.tahun = Number(e.target.value);
      AdminRender();
    }
  },
    daftarTahun.map(function (y) {
      return h('option', { value: String(y), selected: Admin.periode.tahun === y }, String(y));
    })
  );

  pasang(konten,
    kepalaHalaman('Ringkasan Sirkulasi BMN', 'Monitoring terpadu peminjaman, pemindahan, pengembalian, dan penggunaan aset negara — ' + periodeTeks() + '.', [
      selBulanDash,
      selTahunDash
    ]), h('div', { class: 'kpis' },
      kartu('k1', 'Peminjaman Aktif', k.peminjamanAktif, 'transaksi', 'Barang sedang dipinjam', 'clip'),
      kartu('k2', 'Menunggu Diambil', k.menungguDiambil, 'pengajuan', 'Perlu tindakan operator', 'clock'),
      kartu('k3', 'Pemindahan Bulan Ini', k.pemindahanBulanIni, 'transaksi', 'Antar ruangan / gedung', 'swap'),
      kartu('k4', 'Pengembalian Bulan Ini', k.pengembalianBulanIni, 'transaksi', 'Tercatat berita acara', 'checksq'),
      kartu('k5', 'Penggunaan Aktif', k.penggunaanAktif, 'transaksi', k.barangDigunakan + ' barang digunakan pegawai', 'laptop')),
    h('div', { class: 'grid dash2' },
      h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('div', null, h('div', { class: 'eyebrow' }, 'Analisis beban kerja'), h('h2', { class: 'card-title' }, 'Transaksi per Bulan (' + d.tahun + ')'))),
        h('div', { class: 'chart-wrap' }, grafikBatang(d.bulanan, Admin.periode.bulan)),
        h('div', { class: 'lgd' }, Object.keys(WARNA_SERI).map(function (s) { return h('span', null, h('i', { style: { background: WARNA_SERI[s] } }), s.charAt(0).toUpperCase() + s.slice(1)); }))),
      h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Audit kelaikan aset'), h('h2', { class: 'card-title' }, 'Kondisi Barang Dikembalikan'),
        h('div', { class: 'donut-wrap mt' }, dn.svg, h('div', { class: 'rows' }, dn.data.map(function (x) { return h('div', { class: 'r' }, h('i', { style: { background: x[2] } }), x[0], h('b', null, x[1] + ' unit')); }))))),
    h('div', { class: 'card flush' }, h('div', { style: { padding: '20px 24px 0' } }, h('div', { class: 'eyebrow' }, 'Antrean transaksi terkini'), h('h2', { class: 'card-title' }, 'Pengajuan Peminjaman Terbaru')), tabel.el));
}

// ============================================================
// KOMPONEN BERSAMA
// ============================================================
async function cetakDokumen(jenis, kode, format) {
  try {
    const r = await denganLayar('Membuat dokumen ' + format.toUpperCase() + '…', function () { return api('dokumen.cetak', { jenis: jenis, kode: kode, format: format }); });
    unduhBase64(r.namaFile, r.mime, r.base64); toast('Dokumen berhasil dibuat.', 'ok');
  } catch (e) { toast(e.message, 'err'); }
}

// 👇 TAMBAHKAN FUNGSI BARU INI
async function pratinjauDokumen(jenis, kode) {
  try {
    const r = await denganLayar('Menyiapkan preview surat…', function () { return api('dokumen.cetak', { jenis: jenis, kode: kode, format: 'pdf' }); });
    pratinjauBase64(r.mime, r.base64);
  } catch (e) { toast(e.message, 'err'); }
}
function tombolCetak(jenis, kode) {
  return [
    h('button', { class: 'btn primary', type: 'button', onclick: function () { 
      if (jenis === 'penggunaan' || jenis === 'pengembalian' || jenis === 'pemindahan' || jenis === 'peminjaman') pratinjauDokumen(jenis, kode);
      else cetakDokumen(jenis, kode, 'pdf'); 
    } }, icon('printer', 16), 'Cetak PDF'),
    h('button', { class: 'btn outline', type: 'button', onclick: function () { cetakDokumen(jenis, kode, 'docx'); } }, icon('file', 16), 'Cetak Word')
  ];
}
function infoLembar(n) {
  return h('div', { class: 'alert a-blue' }, icon('file'), h('div', null, h('b', null, n > 1 ? 'Format 2 lembar' : 'Format 1 lembar'),
    n > 1 ? 'Halaman 1 memuat data transaksi, halaman 2 memuat lampiran ' + n + ' barang.' : 'Satu barang dicetak pada satu lembar surat.'));
}

const JENIS_LABEL = { peminjaman: 'Peminjaman', pemindahan: 'Pemindahan', pengembalian: 'Pengembalian', penggunaan: 'Penggunaan' };

function ModalLaporan(jenis) {
  const hi = new Date();
  const st = {
    periode: 'bulan',
    tahun: Admin.periode.tahun,
    bulan: Admin.periode.bulan || hi.getMonth() + 1,
    tw: Math.ceil((hi.getMonth() + 1) / 3),
    tipeLaporan: '1' // '1' = Format 1 (Per Transaksi), '2' = Format 2 (Rekap Per Barang)
  };
  const t0 = hi.getFullYear();
  const selBulan = h('select', { class: 'input', onchange: function (e) { st.bulan = +e.target.value; muat(); } }, BLN_PANJANG.map(function (b, i) { return h('option', { value: i + 1, selected: i + 1 === st.bulan }, b); }));
  const selTw = h('select', { class: 'input', onchange: function (e) { st.tw = +e.target.value; muat(); } }, ['I', 'II', 'III', 'IV'].map(function (t, i) { return h('option', { value: i + 1, selected: i + 1 === st.tw }, 'Triwulan ' + t + ' (' + BLN[i * 3] + '–' + BLN[i * 3 + 2] + ')'); }));
  const selTahun = h('select', { class: 'input', onchange: function (e) { st.tahun = +e.target.value; muat(); } }, [t0 - 3, t0 - 2, t0 - 1, t0, t0 + 1].map(function (y) { return h('option', { value: y, selected: y === st.tahun }, String(y)); }));
  const ringkas = h('div', { class: 'sub' }), pratinjau = h('div');
  const wrapBulan = fField('Bulan', selBulan), wrapTw = fField('Triwulan', selTw);
  function atur() { wrapBulan.classList.toggle('hide', st.periode !== 'bulan'); wrapTw.classList.toggle('hide', st.periode !== 'triwulan'); }
  const nilai = function () { return st.periode === 'bulan' ? st.bulan : st.periode === 'triwulan' ? st.tw : 1; };
  const param = function (format) {
    return {
      jenis: jenis,
      periode: st.periode,
      tahun: st.tahun,
      nilai: nilai(),
      format: format,
      tipeLaporan: jenis === 'peminjaman' ? st.tipeLaporan : '1'
    };
  };

  // Helper mengelompokkan baris berdasarkan Barang + Merk + NUP untuk pratinjau Format 2
  function kelompokkanPerBarang(baris) {
    const map = new Map();
    baris.forEach(function (b) {
      const kunci = [b.barang || '', b.merk || '', b.nup || ''].join('||');
      if (!map.has(kunci)) {
        map.set(kunci, {
          barang: b.barang || '—',
          merk: b.merk || '',
          nup: b.nup || '',
          riwayat: []
        });
      }
      map.get(kunci).riwayat.push({
        tanggal: b.tanggal,
        nama: b.nama || '—',
        keperluan: b.keterangan || '—'
      });
    });
    return Array.from(map.values());
  }

  let seq = 0;
  async function muat() {
    atur(); const my = ++seq;
    pasang(pratinjau, h('div', { class: 'skel', style: { height: '120px' } }));
    try {
      const r = await api('laporan.data', param());
      if (my !== seq) return;

      if (jenis === 'peminjaman' && st.tipeLaporan === '2') {
        const grupBarang = kelompokkanPerBarang(r.baris || []);
        ringkas.textContent = r.periode + ' • ' + grupBarang.length + ' unit barang dipinjam • ' + r.totalBarang + ' kali peminjaman';

        if (!grupBarang.length) {
          pasang(pratinjau, kosongView('Tidak ada data pada periode ini.', 'file'));
          return;
        }

        const tampilGrup = grupBarang.slice(0, 5);
        const bodyRows = [];
        tampilGrup.forEach(function (g, idx) {
          const jml = g.riwayat.length;
          const labelBarang = [
            g.barang,
            g.merk ? 'Merk: ' + g.merk : '',
            g.nup ? 'NUP: ' + g.nup : ''
          ].filter(Boolean).join(' · ');

          g.riwayat.forEach(function (rw, rIdx) {
            const selKiri = rIdx === 0 ? [
              h('td', { rowSpan: jml, style: { verticalAlign: 'top', textAlign: 'center', fontWeight: '600' } }, String(idx + 1)),
              h('td', { rowSpan: jml, style: { verticalAlign: 'top' } },
                h('div', { class: 'strong' }, g.barang),
                h('div', { class: 'small muted' }, [g.merk, g.nup ? 'NUP: ' + g.nup : ''].filter(Boolean).join(' · ') || '—')
              ),
              h('td', { rowSpan: jml, style: { verticalAlign: 'top', textAlign: 'center', fontWeight: '600' } }, jml + ' kali')
            ] : [];

            bodyRows.push(h('tr', null,
              selKiri,
              h('td', { style: { whiteSpace: 'nowrap', width: '105px' } }, tglPendek(rw.tanggal)),
              h('td', { style: { minWidth: '220px', width: '240px', whiteSpace: 'normal', lineHeight: '1.35', fontWeight: '500' } }, rw.nama),
              h('td', { style: { minWidth: '170px', whiteSpace: 'normal', lineHeight: '1.35' } }, rw.keperluan)
            ));
          });
        });

        const headerFmt2 = [
          { t: 'No', s: { width: '44px', textAlign: 'center' } },
          { t: 'Nama Barang, Merk & NUP', s: { minWidth: '185px' } },
          { t: 'Jumlah Peminjaman', s: { width: '95px', textAlign: 'center' } },
          { t: 'Tanggal', s: { width: '105px', whiteSpace: 'nowrap' } },
          { t: 'Nama', s: { minWidth: '220px', width: '240px' } },
          { t: 'Keperluan Peminjaman', s: { minWidth: '170px' } }
        ];

        pasang(pratinjau, h('div', { class: 'table-wrap', style: { border: '1px solid var(--border)', borderRadius: '12px' } },
          h('table', { class: 'tbl', style: { tableLayout: 'auto', width: '100%' } },
            h('thead', null, h('tr', null, headerFmt2.map(function (col) { return h('th', { style: col.s }, col.t); }))),
            h('tbody', null, bodyRows)
          )
        ));
        if (grupBarang.length > 5) {
          pratinjau.appendChild(h('div', { class: 'sub mt-sm' }, '…dan ' + (grupBarang.length - 5) + ' barang lainnya akan ikut tercetak.'));
        }
        return;
      }

      // Format 1 (Default)
      ringkas.textContent = r.periode + ' • ' + r.totalTransaksi + ' transaksi • ' + r.totalBarang + ' baris barang';
      pasang(pratinjau, r.baris.length ? h('div', { class: 'table-wrap', style: { border: '1px solid var(--border)', borderRadius: '12px' } }, h('table', { class: 'tbl' },
        h('thead', null, h('tr', null, ['Kode', 'Tanggal', 'Nama', 'Barang', 'Merk', 'Status'].map(function (x) { return h('th', null, x); }))),
        h('tbody', null, r.baris.slice(0, 8).map(function (b) { 
          return h('tr', null, 
            h('td', { class: 'code' }, b.kode), 
            h('td', null, tglPendek(b.tanggal)), 
            h('td', null, b.nama), 
            h('td', null, b.barang), 
            h('td', null, b.merk || '—'), 
            h('td', null, b.status)
          ); 
        }))))
        : kosongView('Tidak ada data pada periode ini.', 'file'));
      if (r.baris.length > 8) pratinjau.appendChild(h('div', { class: 'sub mt-sm' }, '…dan ' + (r.baris.length - 8) + ' baris lainnya akan ikut tercetak.'));
    } catch (e) { if (my === seq) pasang(pratinjau, h('div', { class: 'alert a-error' }, icon('alert'), e.message)); }
  }

  async function cetak(format) {
    try {
      const r = await denganLayar('Menyusun laporan ' + format.toUpperCase() + '…', function () { 
        return api('laporan.cetak', param(format)); 
      });
      if ((jenis === 'penggunaan' || jenis === 'pengembalian' || jenis === 'pemindahan' || jenis === 'peminjaman') && format === 'pdf') {
        pratinjauBase64(r.mime, r.base64);
      } else {
        unduhBase64(r.namaFile, r.mime, r.base64); 
        toast('Laporan berhasil dibuat.', 'ok');
      }
    } catch (e) { toast(e.message, 'err'); }
  }

  const blokFormatPeminjaman = jenis === 'peminjaman'
    ? fField('Jenis Format Laporan', segmen([
        { v: '1', t: 'Format 1 (Per Transaksi)' },
        { v: '2', t: 'Format 2 (Rekap Per Barang)' }
      ], '1', function (v) { st.tipeLaporan = v; muat(); }))
    : null;

  const d = bukaDialog({
    judul: 'Cetak Laporan ' + JENIS_LABEL[jenis], sub: 'Rekapitulasi per bulan, triwulan, atau tahun', lebar: 'xl',
    isi: h('div', { class: 'stack' },
      blokFormatPeminjaman,
      segmen([{ v: 'bulan', t: 'Bulanan' }, { v: 'triwulan', t: 'Triwulan' }, { v: 'tahun', t: 'Tahunan' }], 'bulan', function (v) { st.periode = v; muat(); }),
      h('div', { class: 'grid g2' }, wrapBulan, wrapTw, fField('Tahun', selTahun)), ringkas, pratinjau),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Tutup'),
      h('button', { class: 'btn outline', type: 'button', onclick: function () { cetak('docx'); } }, icon('file', 16), 'Cetak Word'),
      h('button', { class: 'btn primary', type: 'button', onclick: function () { cetak('pdf'); } }, icon('printer', 16), 'Cetak PDF')]
  });
  muat();
}

function ModalArsipUnggah(o) {
  o = o || {};
  let berkas = null;
  const jenis = h('select', { class: 'input' }, Object.keys(JENIS_LABEL).map(function (j) { return h('option', { value: j, selected: j === o.jenis }, JENIS_LABEL[j]); }));
  const kode = h('input', { class: 'input mono', placeholder: 'Contoh: BMN-202611-0001', value: o.kode || '' });
  const info = h('div');
  const file = h('input', { type: 'file', accept: 'application/pdf,image/jpeg,image/png', class: 'hide' });
  const zona = h('div', { class: 'dropzone', tabindex: '0', role: 'button' }, icon('upload', 28), h('div', { class: 'strong mt-sm' }, 'Tarik berkas ke sini atau klik untuk memilih'), h('div', { class: 'sub' }, 'PDF, JPG, atau PNG. Maksimal 5 MB.'));
  function pilihBerkas(f) {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast('Ukuran berkas maksimal 5 MB.', 'err'); return; }
    if (['application/pdf', 'image/jpeg', 'image/png'].indexOf(f.type) < 0) { toast('Format harus PDF, JPG, atau PNG.', 'err'); return; }
    berkas = f; pasang(info, h('div', { class: 'itemrow' }, icon('file'), h('div', { class: 'grow' }, h('div', { class: 'nm' }, f.name), h('div', { class: 'meta' }, Math.round(f.size / 1024) + ' KB'))));
  }
  zona.addEventListener('click', function () { file.click(); });
  zona.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') file.click(); });
  zona.addEventListener('dragover', function (e) { e.preventDefault(); zona.classList.add('on'); });
  zona.addEventListener('dragleave', function () { zona.classList.remove('on'); });
  zona.addEventListener('drop', function (e) { e.preventDefault(); zona.classList.remove('on'); pilihBerkas(e.dataTransfer.files[0]); });
  file.addEventListener('change', function () { pilihBerkas(file.files[0]); });
  const kirim = h('button', { class: 'btn primary', type: 'button' }, icon('upload', 16), 'Unggah');
  const d = bukaDialog({
    judul: 'Unggah Scan Surat Bertanda Tangan', sub: 'Arsip dokumen (opsional)',
    isi: h('div', { class: 'stack' }, h('div', { class: 'grid g2' }, fField('Jenis transaksi', jenis), fField('Kode transaksi', kode)), zona, file, info),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), kirim]
  });
kirim.addEventListener('click', async function () {
    if (!kode.value.trim()) { toast('Kode transaksi wajib diisi.', 'err'); return; }
    if (!berkas) { toast('Pilih berkas scan terlebih dulu.', 'err'); return; }
    try {
      const r = await denganLayar('Mengunggah scan surat bertanda tangan…', async function () {
        const b64 = await bacaBerkas(berkas);
        return api('arsip.unggah', { jenis: jenis.value, kode: kode.value.trim(), namaFile: berkas.name, mime: berkas.type, base64: b64 });
      });
      if (r) {
        d.tutup();
        if (o.onSelesai) o.onSelesai(r);
        toast('Scan surat berhasil diunggah.', 'ok');
        setTimeout(function () { AdminRender(); }, 100);
      }
    } catch (e) {
      toast(e.message, 'err');
    }
  });
}

// ---------- data master untuk formulir operator ----------
async function muatMaster(nama) { return api('master.list', { nama: nama }); }
async function muatBarangOperator() {
  const hasil = await Promise.all([muatMaster('DaftarBarang'), apiGet('publik.init')]);
  const dipinjam = new Set(hasil[1].kalender.map(function (x) { return x.barangId; }));
  return hasil[0].map(function (b) { return Object.assign({}, b, { dipinjam: dipinjam.has(b.id), dipakai: !!b.penggunaSaatIni, nup: b.nupBaru || b.nupLama }); });
}

function PemilihBarang(o) {
  const sel = new Map();
  const cari = h('input', { class: 'input', placeholder: 'Cari & tambah aset inventaris (nama, merk, atau NUP)…', 'aria-label': 'Cari barang', oninput: gambarHasil });
  const hasil = h('div', { class: 'picker hide', style: { maxHeight: '240px', marginTop: '8px' } });
  const daftar = h('div', { class: 'stack gap-sm mt-sm' });
  const hitung = h('span', { class: 'badge b-teal' });
  function gambarHasil() {
    const q = cari.value.toLowerCase().trim();
    kosongkan(hasil);
    if (!q) { hasil.classList.add('hide'); return; }
    hasil.classList.remove('hide');
    const cocok = o.barang.filter(function (b) { return !sel.has(b.id) && (b.namaBarang + ' ' + b.merk + ' ' + b.nup + ' ' + b.kodeBarang).toLowerCase().indexOf(q) > -1; }).slice(0, 8);
    if (!cocok.length) hasil.appendChild(kosongView('Barang tidak ditemukan.'));
    cocok.forEach(function (b) {
      const alasan = o.blok ? o.blok(b) : '';
      hasil.appendChild(h('div', { class: 'pr' + (alasan ? ' dis' : ''), style: { gridTemplateColumns: 'minmax(0,1fr) auto' }, onclick: function () { if (alasan) return; tambah(b); cari.value = ''; gambarHasil(); } },
        h('div', null, h('div', { class: 'strong' }, b.namaBarang), h('div', { class: 'mono faint' }, (b.nup || '—') + ' · ' + [b.lokasiGedung, b.lokasiRuang].filter(Boolean).join(' / '))),
        alasan ? badge(alasan) : badge('Tersedia')));
    });
  }
  function tambah(b) { sel.set(b.id, { b: b, ex: o.extra ? o.extra(b) : null }); gambarDaftar(); }
  function gambarDaftar() {
    kosongkan(daftar); hitung.textContent = sel.size + ' unit terpilih';
    if (!sel.size) daftar.appendChild(h('div', { class: 'muted' }, 'Belum ada barang dipilih.'));
    sel.forEach(function (v, id) {
      daftar.appendChild(h('div', { class: 'itemrow', style: { flexWrap: 'wrap' } }, icon('laptop'), h('div', { class: 'grow', style: { minWidth: '0' } }, h('div', { class: 'nm' }, v.b.namaBarang), h('div', { class: 'meta' }, 'NUP: ' + (v.b.nup || '—') + (v.b.lokasiGedung ? ' · ' + [v.b.lokasiGedung, v.b.lokasiRuang].filter(Boolean).join(' / ') : ''))),
        h('button', { class: 'btn icon bad', type: 'button', 'aria-label': 'Hapus', onclick: function () { sel.delete(id); gambarDaftar(); } }, icon('x', 16)),
        v.ex ? v.ex.el : null));
    });
  }
  (o.terpilih || []).forEach(function (id) { const b = o.barang.filter(function (x) { return x.id === id; })[0]; if (b) tambah(b); });
  gambarDaftar();
  return {
    el: h('div', null, h('div', { class: 'row between' }, h('div', { class: 'grow' }, cari), hitung), hasil, daftar),
    ambil: function () { return Array.from(sel.values()).map(function (v) { return Object.assign({ barangId: v.b.id }, v.ex ? v.ex.get() : {}); }); }
  };
}
function kondisiExtra(b) {
  const s = h('select', { class: 'input', 'aria-label': 'Kondisi ' + b.namaBarang }, KONDISI_LIST.map(function (k) { return h('option', { value: k, selected: k === (b.kondisi === 'Rusak Berat' ? 'Rusak Berat' : b.kondisi) }, k); }));
  s.value = b.kondisi || 'Baik';
  return { el: h('div', { style: { width: '150px' } }, s), get: function () { return { kondisi: s.value }; } };
}
function alasanBlok(b) { return b.dipakai ? 'Sedang Digunakan' : b.dipinjam ? 'Sedang Dipinjam' : ''; }

function BlokPegawai(o) {
  const sel = h('select', { class: 'input', 'aria-label': 'Pilih pegawai', onchange: function (e) {
    const p = o.pegawai.filter(function (x) { return x.id === e.target.value; })[0];
    if (p) { nama.value = p.nama; stat.value = p.status; ni.value = p.nip; jab.value = p.jabatan; }
  } }, h('option', { value: '' }, 'Pilih dari Daftar Pegawai (opsional)'), o.pegawai.map(function (p) { return h('option', { value: p.id }, p.nama + ' — ' + p.nip); }));
  const nama = fInput('nama', { ph: 'Nama lengkap', max: 120 }), stat = fSelect('status', ['NIP', 'NIPPPK', 'ID'], 'NIP'), ni = fInput('nomorInduk', { kelas: 'mono', mode: 'numeric', max: 24, ph: 'Nomor induk' }), jab = fInput('jabatan', { ph: 'Jabatan', max: 150 });
  const unit = o.tampilUnit ? ((o.unit || []).length ? fSelect('unit', o.unit, '', { ph: 'Pilih unit' }) : fInput('unit', { ph: 'Unit kerja' })) : null;
  const el = h('div', { class: 'stack gap-sm' }, fField('Pegawai', sel), h('div', { class: 'grid g2' }, fField('Nama', nama, { wajib: true }), fField('Status', stat, { wajib: true })),
  h('div', { class: 'grid g2' }, fField('Nomor Induk', ni, { wajib: true }), fField('Jabatan', jab)), unit ? fField('Unit', unit, { wajib: true }) : null);
  return { el: el, ambil: function () { const v = ambilNilai(el); v.nomorInduk = String(v.nomorInduk || '').replace(/\s+/g, ''); return v; } };
}

// kartu ringkas data pengirim (read-only)
function kv(pasangan) {
  const dl = h('dl', { class: 'kv' });
  pasangan.forEach(function (p) { dl.appendChild(h('dt', null, p[0])); dl.appendChild(h('dd', { class: p[2] ? 'mono' : '' }, p[1] === undefined || p[1] === '' || p[1] === null ? '—' : p[1])); });
  return dl;
}
