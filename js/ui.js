'use strict';
/* Pustaka UI bersama. Semua teks dinamis dimasukkan lewat textContent
   (bukan innerHTML), sehingga data dari Sheet tidak bisa menyuntik HTML/skrip. */

// ---------- ikon (gaya garis, 24px) ----------
const ICONS = {
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  clip: 'M9 2h6a1 1 0 0 1 1 1v2H8V3a1 1 0 0 1 1-1z M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2 M9 12h6 M9 16h6',
  swap: 'M8 3 4 7l4 4 M4 7h16 M16 21l4-4-4-4 M20 17H4',
  checksq: 'M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  laptop: 'M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9 M20 16H4 M20 16l1.3 2.6a1 1 0 0 1-.9 1.4H3.6a1 1 0 0 1-.9-1.4L4 16',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  box: 'M21 8l-9-5-9 5v8l9 5 9-5z M3.3 7 12 12l8.7-5 M12 22V12',
  database: 'M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3z M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  folder: 'M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.6 3.9A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  printer: 'M6 9V2h12v7 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v8H6z',
  plus: 'M12 5v14 M5 12h14',
  trash: 'M3 6h18 M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6 M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2 M10 11v6 M14 11v6',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  edit: 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  x: 'M18 6 6 18 M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.3-4.3',
  lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 10 0v4',
  key: 'M21 2l-2 2 M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8z M15.5 7.5l3 3L22 7l-3-3',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
  menu: 'M3 12h18 M3 6h18 M3 18h18',
  left: 'M15 18l-6-6 6-6', right: 'M9 18l6-6-6-6',
  refresh: 'M3 12a9 9 0 0 1 15-6.7L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-15 6.7L3 16 M3 21v-5h5',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 16v-4 M12 8h.01',
  alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z M12 9v4 M12 17h.01',
  copy: 'M8 8h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z M4 16V4a2 2 0 0 1 2-2h10',
  sliders: 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8',
  send: 'M22 2 11 13 M22 2l-7 20-4-9-9-4z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
  calendar: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  undo: 'M3 7v6h6 M3 13a9 9 0 1 0 3-7.7L3 8'
};

function icon(nama, ukuran) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'ic');
  svg.setAttribute('aria-hidden', 'true');
  if (ukuran) { svg.style.width = ukuran + 'px'; svg.style.height = ukuran + 'px'; }
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', ICONS[nama] || ICONS.info);
  svg.appendChild(p);
  return svg;
}

// ---------- pembuat DOM ----------
function tambahAnak(el, kids) {
  kids.forEach(function (k) {
    if (Array.isArray(k)) { tambahAnak(el, k); return; }
    if (k === null || k === undefined || k === false) return;
    el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  });
}
function h(tag, props) {
  const el = document.createElement(tag);
  if (props) {
    Object.keys(props).forEach(function (k) {
      const v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'readOnly' || k === 'selected') el[k] = true;
      else el.setAttribute(k, v === true ? '' : v);
    });
  }
  tambahAnak(el, Array.prototype.slice.call(arguments, 2));
  if (props && props.value !== undefined && tag === 'select') el.value = props.value;
  return el;
}
function kosongkan(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
function pasang(el, ...kids) { kosongkan(el); tambahAnak(el, kids); return el; }
function debounce(fn, ms) { let t; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; }

// ---------- tanggal & angka ----------
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BLN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DOW = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const KONDISI_LIST = ['Baik', 'Rusak Ringan', 'Rusak Berat'];
const p2 = function (n) { return String(n).padStart(2, '0'); };
function tglPendek(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? (+m[3]) + ' ' + BLN[+m[2] - 1] + ' ' + m[1] : '—'; }
function tglPanjang(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? (+m[3]) + ' ' + BLN_PANJANG[+m[2] - 1] + ' ' + m[1] : '—'; }
function hariIniISO() { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
function tambahHariISO(iso, n) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function rentangTgl(a, b) { return !b || a === b ? tglPendek(a) : tglPendek(a) + ' – ' + tglPendek(b); }

// ---------- badge ----------
const BADGE = {
  'Diajukan': 'b-amber', 'Sudah Diambil': 'b-blue', 'Dikembalikan': 'b-green', 'Aktif': 'b-teal', 'Publik': 'b-green', 'Private': 'b-gray',
  'Baik': 'b-green', 'Rusak Ringan': 'b-amber', 'Rusak Berat': 'b-red', 'Sedang Digunakan': 'b-indigo', 'Sedang Dipinjam': 'b-blue',
  'Dipesan': 'b-amber', 'Tersedia': 'b-green', 'Admin Master': 'b-indigo', 'Operator BMN': 'b-teal', 'Ya': 'b-green', 'Tidak': 'b-gray'
};
function badge(teks, kelas) { return h('span', { class: 'badge ' + (kelas || BADGE[teks] || 'b-gray') }, teks || '—'); }

// ---------- notifikasi ----------
function toast(pesan, tipe) {
  const box = document.getElementById('toasts');
  const t = h('div', { class: 'toast ' + (tipe || '') }, icon(tipe === 'err' ? 'alert' : tipe === 'ok' ? 'check' : 'info'), h('span', null, pesan));
  box.appendChild(t);
  setTimeout(function () { t.remove(); }, tipe === 'err' ? 6500 : 3500);
}

// ---------- dialog (modal & drawer) ----------
function bukaDialog(o) {
  let ov;
  const onKey = function (e) {
    if (e.key !== 'Escape' || o.kunci) return;
    const semua = document.querySelectorAll('.overlay');
    if (semua[semua.length - 1] === ov) tutup();
  };
  const tutup = function () {
    if (!ov.parentNode) return;
    ov.remove();
    document.removeEventListener('keydown', onKey);
    if (o.onTutup) o.onTutup();
  };
  const body = h('div', { class: 'dlg-b' }, o.isi);
  const foot = o.aksi && o.aksi.length ? h('div', { class: 'dlg-f' }, o.aksi) : null;
  const dlg = h('div', { class: 'dialog ' + (o.lebar || '') + (o.drawer ? ' drawer' : ''), role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'dlg-h' },
      h('div', null, h('h3', null, o.judul), o.sub ? h('div', { class: 'sub' }, o.sub) : null),
      h('button', { class: 'btn icon', type: 'button', onclick: tutup, 'aria-label': 'Tutup' }, icon('x'))),
    body, foot);
  ov = h('div', { class: 'overlay' + (o.drawer ? ' drawer-o' : '') }, dlg);
  ov.addEventListener('mousedown', function (e) { if (e.target === ov && !o.kunci) tutup(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(ov);
  return { tutup: tutup, body: body, foot: foot, el: dlg };
}

function konfirmasi(o) {
  return new Promise(function (res) {
    let d;
    const ya = h('button', { class: 'btn ' + (o.bahaya ? 'solid-danger' : 'primary'), type: 'button', onclick: function () { res(true); d.tutup(); } }, o.ya || 'Ya, lanjutkan');
    const batal = h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal');
    d = bukaDialog({ judul: o.judul || 'Konfirmasi', isi: h('p', { style: { margin: 0 } }, o.pesan), aksi: [batal, ya], onTutup: function () { res(false); } });
  });
}

// Menjalankan aksi async pada tombol: nonaktif + spinner, tampilkan galat sebagai toast
async function jalankan(btn, fn, pesanOk) {
  let sp = null;
  if (btn) { btn.disabled = true; sp = h('span', { class: 'spin' }); btn.insertBefore(sp, btn.firstChild); }
  try {
    const r = await fn();
    if (pesanOk) toast(pesanOk, 'ok');
    return r === undefined ? true : r;
  } catch (e) {
    toast(e.message || 'Terjadi kesalahan.', 'err');
    return undefined;
  } finally {
    if (btn) { btn.disabled = false; if (sp) sp.remove(); }
  }
}
async function denganLayar(pesan, fn) {
  const ov = h('div', { class: 'overlay-load' }, h('div', { class: 'stack', style: { alignItems: 'center' } }, h('span', { class: 'spin dark' }), h('div', { class: 'strong muted' }, pesan)));
  document.body.appendChild(ov);
  try { return await fn(); } finally { ov.remove(); }
}

// ---------- kerangka tampilan ----------
function skeleton(n) {
  const baris = [];
  for (let i = 0; i < (n || 4); i++) baris.push(h('div', { class: 'skel', style: { height: i === 0 ? '28px' : '18px', width: i === 0 ? '40%' : (90 - i * 8) + '%', marginBottom: '12px' } }));
  return h('div', { class: 'card' }, baris);
}
function kartuGalat(e, ulang) {
  return h('div', { class: 'card center' }, h('div', { class: 'empty' }, icon('alert'), h('div', { class: 'strong' }, 'Gagal memuat data'), h('div', { class: 'muted mt-sm' }, e.message || String(e))),
    ulang ? h('button', { class: 'btn outline', onclick: ulang }, icon('refresh', 16), 'Coba lagi') : null);
}
function kosongView(teks, ik) { return h('div', { class: 'empty' }, icon(ik || 'box'), h('div', null, teks)); }

// ---------- form ----------
function fField(label, kontrol, o) {
  o = o || {};
  return h('div', { class: 'field ' + (o.kelas || '') }, h('label', null, label, o.wajib ? h('span', { class: 'req' }, '*') : null), kontrol, o.hint ? h('div', { class: 'hint' }, o.hint) : null);
}
function fInput(name, o) {
  o = o || {};
  return h('input', { class: 'input ' + (o.kelas || ''), name: name, type: o.type || 'text', placeholder: o.ph, value: o.value, readOnly: o.readOnly, maxlength: o.max, min: o.min, autocomplete: o.ac || 'off', inputmode: o.mode, id: o.id });
}
function fSelect(name, opsi, nilai, o) {
  o = o || {};
  const anak = [];
  if (o.ph !== undefined) anak.push(h('option', { value: '' }, o.ph));
  (opsi || []).forEach(function (x) {
    const v = typeof x === 'object' ? x.v : x, t = typeof x === 'object' ? x.t : x;
    anak.push(h('option', { value: v, selected: String(v) === String(nilai) }, t));
  });
  const s = h('select', { class: 'input ' + (o.kelas || ''), name: name, onchange: o.onUbah }, anak);
  if (nilai !== undefined && nilai !== null) s.value = nilai;
  return s;
}
function fArea(name, o) {
  o = o || {};
  return h('textarea', { class: 'input', name: name, placeholder: o.ph, rows: o.rows || 3, maxlength: o.max || 500 }, o.value || '');
}
function ambilNilai(root) {
  const out = {};
  root.querySelectorAll('[name]').forEach(function (el) {
    if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; return; }
    if (el.type === 'checkbox') { out[el.name] = el.checked; return; }
    out[el.name] = String(el.value || '').trim();
  });
  return out;
}
function seksi(no, judul, sub) {
  return h('div', { class: 'sect' }, h('div', { class: 'num' }, String(no)), h('div', null, h('h3', null, judul), sub ? h('div', { class: 'sub' }, sub) : null));
}
function radioGrup(name, opsi, nilai) {
  const wrap = h('div', { class: 'radios' });
  const segar = function () { wrap.querySelectorAll('.radio').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); };
  opsi.forEach(function (x) {
    const on = String(x.v) === String(nilai);
    wrap.appendChild(h('label', { class: 'radio' + (on ? ' on' : '') }, h('input', { type: 'radio', name: name, value: x.v, checked: on, onchange: segar }), x.t));
  });
  return wrap;
}
function segmen(opsi, nilai, onPilih) {
  const wrap = h('div', { class: 'seg' });
  opsi.forEach(function (x) {
    const b = h('button', { type: 'button', class: x.v === nilai ? 'on' : '', onclick: function () {
      wrap.querySelectorAll('button').forEach(function (y) { y.classList.remove('on'); }); b.classList.add('on'); onPilih(x.v);
    } }, x.ik ? icon(x.ik, 15) : null, x.t);
    wrap.appendChild(b);
  });
  return wrap;
}

// ---------- berkas ----------
function unduhBase64(nama, mime, b64) {
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const a = h('a', { href: url, download: nama });
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
}

// 👇 TAMBAHKAN FUNGSI BARU INI
function pratinjauBase64(mime, b64) {
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const win = window.open(url, '_blank');
  if (!win) {
    toast('Pop-up diblokir browser. Izinkan pop-up untuk membuka preview.', 'warn');
  }
  setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
}
function unduhTeks(nama, teks, mime) {
  const url = URL.createObjectURL(new Blob([teks], { type: mime || 'text/csv;charset=utf-8' }));
  const a = h('a', { href: url, download: nama });
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
}
function bacaBerkas(file) {
  return new Promise(function (res, rej) {
    const r = new FileReader();
    r.onload = function () { res(String(r.result).split(',')[1] || ''); };
    r.onerror = function () { rej(new Error('Gagal membaca berkas.')); };
    r.readAsDataURL(file);
  });
}
function bacaTeks(file) {
  return new Promise(function (res, rej) {
    const r = new FileReader();
    r.onload = function () { res(String(r.result)); };
    r.onerror = function () { rej(new Error('Gagal membaca berkas.')); };
    r.readAsText(file);
  });
}
async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); toast('Tersalin ke clipboard.', 'ok'); }
  catch (e) {
    const t = h('textarea', { style: { position: 'fixed', opacity: 0 } }, teks);
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); toast('Tersalin ke clipboard.', 'ok'); } catch (x) { toast('Salin manual: ' + teks, 'warn'); }
    t.remove();
  }
}

// ---------- tabel data (cari, filter, halaman) ----------
function TabelData(o) {
  const defaultPer = o.perHalaman || 10;
  const opsiPer = Array.from(new Set([defaultPer, 10, 20, 30])).sort(function (a, b) { return a - b; });
  const st = { rows: [], q: '', f: {}, hal: 1, per: defaultPer };
  const cari = h('input', { class: 'input search', placeholder: o.cariPh || 'Cari…', 'aria-label': 'Cari', oninput: debounce(function (e) { st.q = e.target.value.toLowerCase(); st.hal = 1; gambar(); }, 200) });
  const filters = (o.filter || []).map(function (f) {
    return h('select', { class: 'input', 'aria-label': f.label, onchange: function (e) { st.f[f.kunci] = e.target.value; st.hal = 1; gambar(); } },
      h('option', { value: '' }, f.label), (f.opsi || []).map(function (x) { return h('option', { value: x }, x); }));
  });
  const selPer = h('select', {
    class: 'input',
    'aria-label': 'Jumlah baris per halaman',
    style: { width: 'auto', minWidth: '82px', height: '32px', padding: '0 8px', fontSize: '12.5px' },
    value: String(st.per),
    onchange: function (e) {
      st.per = Number(e.target.value) || 10;
      st.hal = 1;
      gambar();
    }
  }, opsiPer.map(function (n) {
    return h('option', { value: String(n), selected: n === st.per }, n + ' / hal');
  }));
  const tbody = h('tbody');
  const info = h('div', { class: 'sub' }), pager = h('div', { class: 'pager' });
  const el = h('div', null,
    h('div', { class: 'toolbar' }, cari, filters, o.toolbar || null),
    h('div', { class: 'table-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, o.kolom.map(function (k) { return h('th', { class: k.kelas || '' }, k.judul); }))), tbody)),
    h('div', { class: 'tfoot' },
      h('div', { class: 'row wrap', style: { gap: '10px', alignItems: 'center' } }, info, selPer),
      pager
    ));

  function tersaring() {
    return st.rows.filter(function (r) {
      if (st.q && (o.cari ? o.cari(r) : JSON.stringify(r)).toLowerCase().indexOf(st.q) < 0) return false;
      return (o.filter || []).every(function (f) { return !st.f[f.kunci] || f.cocok(r, st.f[f.kunci]); });
    });
  }
  function gambar() {
    const data = tersaring(), total = data.length, hal = Math.max(1, Math.ceil(total / st.per));
    if (st.hal > hal) st.hal = hal;
    const awal = (st.hal - 1) * st.per, potong = data.slice(awal, awal + st.per);
    kosongkan(tbody);
    if (!potong.length) tbody.appendChild(h('tr', null, h('td', { colspan: o.kolom.length }, kosongView(o.kosong || 'Belum ada data.'))));
    potong.forEach(function (r) {
      tbody.appendChild(h('tr', null, o.kolom.map(function (k) { const v = k.render(r); return h('td', { class: k.kelas || '' }, v === undefined || v === null || v === '' ? '—' : v); })));
    });
    info.textContent = total ? 'Menampilkan ' + (awal + 1) + '–' + (awal + potong.length) + ' dari ' + total : '0 data';
    kosongkan(pager);
    if (hal > 1) {
      const mk = function (t, p, dis, on) { return h('button', { type: 'button', class: on ? 'on' : '', disabled: dis, onclick: function () { st.hal = p; gambar(); } }, t); };
      pager.appendChild(mk('‹', st.hal - 1, st.hal === 1));
      let a = Math.max(1, st.hal - 2), b = Math.min(hal, a + 4); a = Math.max(1, b - 4);
      for (let i = a; i <= b; i++) pager.appendChild(mk(String(i), i, false, i === st.hal));
      pager.appendChild(mk('›', st.hal + 1, st.hal === hal));
    }
  }
  gambar();
  return {
    el: el,
    set: function (rows, tetapHalaman) {
      st.rows = rows || [];
      if (!tetapHalaman) st.hal = 1;
      gambar();
    },
    rows: function () { return st.rows; }
  };
}

// ---------- kalender ----------
function petaMarks(daftar) {
  const p = {};
  daftar.forEach(function (x) {
    let d = x.mulai, n = 0;
    while (d && d <= x.sampai && n < 150) { (p[d] = p[d] || []).push(x.status); d = tambahHariISO(d, 1); n++; }
  });
  return p;
}
function Kalender(o) {
  const hari = hariIniISO();
  const st = { y: +hari.slice(0, 4), m: +hari.slice(5, 7) - 1, marks: o.marks || {}, sel: o.dipilih || null };
  const judul = h('h4');
  const grid = h('div', { class: 'cal' });
  function gambar() {
    judul.textContent = BLN_PANJANG[st.m] + ' ' + st.y;
    kosongkan(grid);
    DOW.forEach(function (d) { grid.appendChild(h('div', { class: 'dow' }, d)); });
    const awal = new Date(Date.UTC(st.y, st.m, 1)).getUTCDay(), hr = new Date(Date.UTC(st.y, st.m + 1, 0)).getUTCDate();
    for (let i = 0; i < awal; i++) grid.appendChild(h('div'));
    for (let d = 1; d <= hr; d++) {
      const iso = st.y + '-' + p2(st.m + 1) + '-' + p2(d), ms = st.marks[iso] || [], dots = [];
      if (ms.indexOf('Diajukan') > -1) dots.push(h('i', { class: 'dot amber' }));
      if (ms.indexOf('Sudah Diambil') > -1) dots.push(h('i', { class: 'dot blue' }));
      grid.appendChild(h('button', { type: 'button', class: 'day' + (iso === hari ? ' today' : '') + (iso === st.sel ? ' sel' : ''), 'aria-label': tglPanjang(iso),
        onclick: function () { st.sel = iso; gambar(); if (o.onPilih) o.onPilih(iso); } }, String(d), dots.length ? h('span', { class: 'dots' }, dots) : null));
    }
  }
  const geser = function (n) { st.m += n; if (st.m < 0) { st.m = 11; st.y--; } if (st.m > 11) { st.m = 0; st.y++; } gambar(); };
  const el = h('div', null,
    h('div', { class: 'cal-head' }, h('button', { class: 'btn icon', type: 'button', 'aria-label': 'Bulan sebelumnya', onclick: function () { geser(-1); } }, icon('left')), judul,
      h('button', { class: 'btn icon', type: 'button', 'aria-label': 'Bulan berikutnya', onclick: function () { geser(1); } }, icon('right'))),
    grid,
    h('div', { class: 'legend' }, h('span', null, h('i', { style: { background: 'var(--amber-s)' } }), 'Diajukan'), h('span', null, h('i', { style: { background: 'var(--blue-s)' } }), 'Sudah diambil')));
  gambar();
  return { el: el, setMarks: function (m) { st.marks = m; gambar(); }, pilih: function (iso) { st.sel = iso; gambar(); } };
}
