'use strict';
/* Klien API — semua komunikasi ke Google Apps Script lewat fetch() + JSON */

const Sesi = {
  ambil() {
    try { return JSON.parse(sessionStorage.getItem('bmn_sesi') || localStorage.getItem('bmn_sesi') || 'null'); } catch (e) { return null; }
  },
  simpan(token, me, ingat) {
    this.hapus();
    try { (ingat ? localStorage : sessionStorage).setItem('bmn_sesi', JSON.stringify({ token: token, me: me })); } catch (e) { /* penyimpanan diblokir */ }
  },
  hapus() { try { sessionStorage.removeItem('bmn_sesi'); localStorage.removeItem('bmn_sesi'); } catch (e) { /* abaikan */ } }
};

function configSiap() {
  const u = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || '';
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(u) && !/GANTI|XXXX/.test(u);
}

async function bacaJson(res) {
  let json;
  try { json = await res.json(); } catch (e) { throw new Error('Server mengirim respons yang tidak dikenali. Pastikan deployment Web App sudah benar.'); }
  return json;
}

// Mengembalikan data; melempar Error bila gagal
async function api(action, data) {
  if (!configSiap()) throw new Error('URL backend belum diatur. Ubah js/config.js.');
  const sesi = Sesi.ambil();
  let json;
  try {
    const res = await fetch(window.APP_CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },     // text/plain: menghindari preflight CORS
      body: JSON.stringify({ action: action, token: sesi ? sesi.token : '', data: data || {} })
    });
    json = await bacaJson(res);
  } catch (e) {
    if (e.message && e.message.indexOf('Server mengirim') === 0) throw e;
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
  }
  if (!json.success) {
    if (json.code === 'AUTH') { Sesi.hapus(); if (location.hash.indexOf('#/app') === 0) location.hash = '#/login'; }
    const err = new Error(json.message || 'Permintaan gagal.');
    err.code = json.code || '';
    throw err;
  }
  return json.data;
}

async function apiGet(action) {
  if (!configSiap()) throw new Error('URL backend belum diatur. Ubah js/config.js.');
  let json;
  try {
    const res = await fetch(window.APP_CONFIG.GAS_URL + '?action=' + encodeURIComponent(action));
    json = await bacaJson(res);
  } catch (e) {
    if (e.message && e.message.indexOf('Server mengirim') === 0) throw e;
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
  }
  if (!json.success) throw new Error(json.message || 'Permintaan gagal.');
  return json.data;
}
