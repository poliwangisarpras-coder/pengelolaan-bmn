'use strict';
/* Router utama berbasis hash (#/form, #/cek, #/login, #/app/...) — cocok untuk GitHub Pages */

const HALAMAN_ADMIN = {
  'dashboard': HalDashboard, 'peminjaman': HalPeminjaman, 'pemindahan': HalPemindahan, 'pengembalian': HalPengembalian,
  'penggunaan': HalPenggunaan, 'pengambilan': HalPengambilan, 'pengembalian-barang': HalKembaliBarang,
  'barang': HalBarang, 'master': HalMaster, 'arsip': HalArsip, 'user': HalUser
};

function HalamanSetup() {
  mount(h('div', { class: 'login-wrap' }, h('div', { class: 'card', style: { maxWidth: '620px' } },
    h('div', { class: 'hero-ic', style: { margin: '0 0 12px' } }, icon('alert')),
    h('h1', { style: { fontSize: '24px' } }, 'Backend belum disambungkan'),
    h('p', { class: 'muted' }, 'Buka berkas ', h('span', { class: 'mono' }, 'js/config.js'), ' lalu ganti nilai ', h('span', { class: 'mono' }, 'GAS_URL'), ' dengan URL Web App dari Google Apps Script (berakhiran /exec).'),
    h('p', { class: 'muted' }, 'Setelah disimpan dan di-push ke GitHub, muat ulang halaman ini. Langkah lengkap ada di PANDUAN-INSTALASI.md.'))));
}

function route() {
  if (!configSiap()) { HalamanSetup(); return; }
  const rawHash = location.hash || '';
  const hash = rawHash || '#/form';
  if (hash.indexOf('#/app') === 0) { AdminPasang(adminNama()); return; }
  if (!rawHash && Sesi.ambil()) { location.hash = '#/app/dashboard'; return; }
  switch (hash.split('?')[0]) {
    case '#/sukses': HalamanSukses(); break;
    case '#/cek': HalamanCek(); break;
    case '#/edit': HalamanEdit(); break;
    case '#/login': HalamanLogin(); break;
    default: HalamanForm();
  }
}

window.addEventListener('storage', function (e) {
  if (e.key === 'bmn_sesi') route();
});
window.addEventListener('hashchange', route);
window.addEventListener('unhandledrejection', function (e) { if (e && e.reason && e.reason.message) toast(e.reason.message, 'err'); });
route();
