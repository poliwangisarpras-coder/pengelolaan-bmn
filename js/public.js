'use strict';
/* Halaman publik (tanpa login): form peminjaman, kode+pascode, cek/edit pengajuan, login */

const State = { sukses: null, edit: null, cekPrefill: '' };

function mount(node) { pasang(document.getElementById('app'), node); window.scrollTo(0, 0); }

function PublikShell(aktif, konten) {
  const tautan = function (href, teks) { return h('a', { href: href, class: aktif === href ? 'on' : '' }, teks); };
  const nav = h('nav', null, tautan('#/form', 'Form Peminjaman'), tautan('#/cek', 'Cek / Edit Pengajuan'));
  const burger = h('button', { class: 'burger', 'aria-label': 'Menu', onclick: function () { nav.classList.toggle('open'); } }, icon('menu'));
  return h('div', null,
    h('header', { class: 'pubnav noprint' }, h('div', { class: 'in' },
      h('a', { href: '#/form', class: 'logo', style: { textDecoration: 'none' } }, h('div', { class: 'mark' }, icon('shield', 22)),
        h('div', null, 'Portal Layanan BMN',)),
      burger, nav)),
 h('main', { class: 'pubmain' }, konten));
}

// ============================================================
// FORM PEMINJAMAN — dipakai halaman publik, edit pengajuan, dan operator
// ============================================================
function FormPinjam(o) {
  const init = o.init, nilai = o.nilai || {}, operator = !!o.operator;
  const hariIni = init.hariIni || hariIniISO();
  const daftar = (o.daftarBarang || init.barang).slice();
  (nilai.items || []).forEach(function (it) {
    if (!daftar.some(function (b) { return b.id === it.barangId; })) daftar.push({ id: it.barangId, namaBarang: it.namaBarang, merk: it.merk, nup: it.nup, kondisi: it.kondisiAwal });
  });
  const izin = (nilai.items || []).map(function (i) { return i.barangId; });
  const pilih = new Set(izin);
  const rentang = init.kalender || [];
  let q = '';

const daftarPegawai = (o.pegawai || init.pegawai || []).slice();
  let statusTerpilih = nilai.status || 'NIP';

const inNama = fInput('nama', { value: nilai.nama || '', ph: 'Otomatis terisi saat pegawai dipilih', max: 120 });
  const inNip = fInput('nomorInduk', { value: nilai.nomorInduk || '', ph: 'Otomatis terisi saat pegawai dipilih', mode: 'numeric', max: 24, kelas: 'mono' });

  const daftarUnit = Array.isArray(init.unit) ? init.unit.slice() : [];
  const nilaiUnitAwal = nilai.unitKerja || '';
  if (nilaiUnitAwal && daftarUnit.indexOf(nilaiUnitAwal) < 0) {
    daftarUnit.push(nilaiUnitAwal);
  }
  const inUnit = h('select', { class: 'input', name: 'unitKerja', 'aria-label': 'Unit Kerja / Bagian' },
    h('option', { value: '' }, '— Pilih Unit Kerja / Bagian —'),
    daftarUnit.map(function (u) {
      return h('option', { value: u, selected: u === nilaiUnitAwal }, u);
    })
  );
  if (nilaiUnitAwal) inUnit.value = nilaiUnitAwal;

  const inJabatan = fInput('jabatan', { value: nilai.jabatan || '', ph: 'Otomatis terisi saat pegawai dipilih', max: 150 });

  // Jadikan read-only agar tampil rapi tetapi tidak bisa diubah manual oleh user
  [inNama, inNip, inJabatan].forEach(function (el) {
    el.readOnly = true;
    el.style.background = 'var(--subtle)';
    el.style.cursor = 'default';
  });
  const selPegawai = h('select', {
    class: 'input',
    'aria-label': 'Pilih Data Pegawai',
    onchange: function () {
      const p = daftarPegawai.filter(function (x) { return String(x.id) === String(selPegawai.value); })[0];
      if (!p) {
        statusTerpilih = 'NIP';
        inNama.value = '';
        inNip.value = '';
        inJabatan.value = '';
        return;
      }
      const rawSt = String(p.status || p.statusInduk || 'NIP').trim().toUpperCase();
      statusTerpilih = rawSt.indexOf('PPPK') > -1 ? 'NIPPPK' : (rawSt === 'ID' ? 'ID' : 'NIP');
      inNama.value = p.nama || '';
      inNip.value = String(p.nip || p.nomorInduk || '').replace(/\s+/g, '');
      inJabatan.value = p.jabatan || '';
    }
  },
    h('option', { value: '' }, '— Pilih Nama Pegawai —'),
    daftarPegawai.map(function (p) {
      const nipTampil = p.nip || p.nomorInduk || '';
      return h('option', { value: String(p.id) }, p.nama + (nipTampil ? ' — ' + nipTampil : ''));
    })
  );

  // Jika mode edit pengajuan publik, otomatis pilih pegawai yang cocok pada combobox
  if (nilai.nama) {
    const cocokPeg = daftarPegawai.filter(function (p) {
      const namaSama = String(p.nama || '').trim() === String(nilai.nama || '').trim();
      const nipPeg = String(p.nip || p.nomorInduk || '').replace(/\s+/g, '');
      const nipEdit = String(nilai.nomorInduk || '').replace(/\s+/g, '');
      return nipPeg && nipEdit ? (namaSama && nipPeg === nipEdit) : namaSama;
    })[0];
    if (cocokPeg) selPegawai.value = String(cocokPeg.id);
  }

  const inMulai = fInput('tglPeminjam', { type: 'date', value: nilai.tglPeminjam || '', min: operator ? undefined : hariIni });
  const inSelesai = fInput('rencanaKembali', { type: 'date', value: nilai.rencanaKembali || '', min: nilai.tglPeminjam || (operator ? undefined : hariIni) });
  inMulai.addEventListener('change', function () {
    if (!inSelesai.value || inSelesai.value < inMulai.value) inSelesai.value = inMulai.value;
    inSelesai.min = inMulai.value; segarkan();
  });
  inSelesai.addEventListener('change', segarkan);

  const cariIn = h('input', { class: 'input', placeholder: 'Cari nama barang, merk, atau NUP…', 'aria-label': 'Cari barang', oninput: debounce(function (e) { q = e.target.value.toLowerCase(); gambarDaftar(); }, 150) });
  const daftarEl = h('div', { class: 'picker' });
  const chipsEl = h('div', { class: 'row wrap' });
  const jumlahEl = h('span', { class: 'badge b-teal' });

function statusBentrok(b) {
    if (izin.indexOf(b.id) > -1) return '';
    const m = inMulai.value;
    const s = inSelesai.value || m;
    const aktif = rentang.filter(function (r) {
      if (String(r.barangId) !== String(b.id)) return false;
      if (!m) return true;
      return !(s < r.mulai || m > r.sampai);
    })[0];
    if (aktif) {
      return aktif.status === 'Sudah Diambil' ? 'Sedang Dipinjam' : 'Sudah Diajukan Peminjaman';
    }
    return '';
  }
  function gambarDaftar() {
    kosongkan(daftarEl);
    daftarEl.appendChild(h('div', { class: 'pr ph' }, h('span'), h('span', null, 'Nama Barang'), h('span', { class: 'hm' }, 'Merk / Tipe'), h('span', null, 'NUP'), h('span', null, 'Kondisi')));
    const tampil = daftar.filter(function (b) { return !q || (b.namaBarang + ' ' + b.merk + ' ' + b.nup).toLowerCase().indexOf(q) > -1; });
    if (!tampil.length) daftarEl.appendChild(kosongView('Tidak ada barang tersedia yang cocok.'));
    tampil.forEach(function (b) {
      const ketBentrok = statusBentrok(b);
      const bentrok = !!ketBentrok;
      if (bentrok) pilih.delete(b.id);
      const on = pilih.has(b.id);
      const cb = h('input', { type: 'checkbox', checked: on, disabled: bentrok, 'aria-label': 'Pilih ' + b.namaBarang });
      const row = h('div', { class: 'pr' + (on ? ' sel' : '') + (bentrok ? ' dis' : '') }, cb,
        h('div', null, h('div', { class: 'strong' }, b.namaBarang), bentrok ? badge(ketBentrok, 'b-amber') : null),
        h('div', { class: 'hm muted' }, b.merk || '—'), h('span', { class: 'mono' }, b.nup || '—'), badge(b.kondisi));
      row.addEventListener('click', function () {
        if (bentrok) return;
        if (pilih.has(b.id)) pilih.delete(b.id);
        else { if (pilih.size >= 10) { toast('Maksimal 10 barang per pengajuan.', 'warn'); gambarDaftar(); return; } pilih.add(b.id); }
        gambarDaftar(); gambarChip();
      });
      daftarEl.appendChild(row);
    });
  }
  function gambarChip() {
    kosongkan(chipsEl);
    jumlahEl.textContent = pilih.size + ' unit terpilih';
    daftar.filter(function (b) { return pilih.has(b.id); }).forEach(function (b) {
      chipsEl.appendChild(h('span', { class: 'chip' }, b.namaBarang, h('span', { class: 'mono faint' }, b.nup),
        h('button', { type: 'button', 'aria-label': 'Hapus ' + b.namaBarang, onclick: function () { pilih.delete(b.id); gambarDaftar(); gambarChip(); } }, icon('x', 12))));
    });
    if (!pilih.size) chipsEl.appendChild(h('span', { class: 'muted' }, 'Belum ada barang dipilih.'));
  }
  function segarkan() {
    const sebelum = pilih.size;
    gambarDaftar(); gambarChip();
    if (pilih.size < sebelum) toast('Ada barang yang dilepas karena sudah dipesan pada rentang tanggal tersebut.', 'warn');
  }

const el = h('div', null,
    seksi(1, 'Data Identitas Pegawai Peminjam', 'Pilih nama Anda pada daftar untuk mengisi identitas otomatis'),
    h('div', { class: 'stack' },
      fField('Pilih Data Pegawai', selPegawai, { wajib: true }),
      h('div', { class: 'grid g2' },
        fField('Nama Lengkap', inNama, { wajib: true }),
        fField('NIP / NIPPPK', inNip, { wajib: true })),
      h('div', { class: 'grid g2' },
        fField('Unit Kerja / Bagian', inUnit, { wajib: true }),
        fField('Jabatan', inJabatan, { wajib: true }))),
    h('div', { class: 'divider' }),
    seksi(2, 'Detail Jadwal & Keperluan', 'Tentukan durasi penggunaan dan tujuan peminjaman'),
    h('div', { class: 'stack' },
      h('div', { class: 'grid g2' }, fField('Tanggal Mulai Pinjam', inMulai, { wajib: true }), fField('Rencana Tanggal Pengembalian', inSelesai, { wajib: true })),
      fField('Tujuan / Keperluan Peminjaman', fArea('tujuan', { value: nilai.tujuan, ph: 'Jelaskan agenda dinas, misalnya: workshop rekonsiliasi laporan keuangan di Aula Lt. 4…' }), { wajib: true })),
    h('div', { class: 'divider' }),
    seksi(3, 'Pilih Barang BMN', 'Pilih tanggal lebih dulu agar barang yang sudah dipesan tidak ikut terpilih'),
    h('div', { class: 'stack gap-sm' }, h('div', { class: 'row between wrap' }, h('div', { class: 'grow' }, cariIn), jumlahEl), daftarEl, h('div', { class: 'lbl' }, 'Barang dipilih'), chipsEl));
  gambarDaftar(); gambarChip();

function ambil() {
    const v = ambilNilai(el);
    v.status = statusTerpilih;
    v.nama = inNama.value.trim();
    v.nomorInduk = String(inNip.value || '').replace(/\s+/g, '');
    v.unitKerja = inUnit.value.trim();
    v.jabatan = inJabatan.value.trim();
    v.barangIds = Array.from(pilih);
    return v;
  }
  function validasi() {
    const v = ambil();
    if (!v.nama) return 'Nama lengkap wajib diisi.';
    if (!/^\d{8,20}$/.test(v.nomorInduk)) return 'Nomor Induk harus berupa angka 8–20 digit.';
    if (!v.unitKerja) return 'Unit kerja wajib diisi.';
   
    if (!v.tglPeminjam || !v.rencanaKembali) return 'Tanggal mulai dan rencana pengembalian wajib diisi.';
    if (v.rencanaKembali < v.tglPeminjam) return 'Rencana pengembalian tidak boleh sebelum tanggal mulai.';
    if (!operator && v.tglPeminjam < hariIni) return 'Tanggal mulai tidak boleh sebelum hari ini.';
    if (!v.tujuan) return 'Tujuan peminjaman wajib diisi.';
    if (!v.barangIds.length) return 'Pilih minimal satu barang.';
    return null;
  }
  return { el: el, ambil: ambil, validasi: validasi };
}

// ============================================================
// 1. FORM PEMINJAMAN (publik)
// ============================================================
async function HalamanForm() {
  const konten = h('div', null, skeleton(6));
  mount(PublikShell('#/form', konten));
  let init;
  try { init = await apiGet('publik.init'); } catch (e) { pasang(konten, kartuGalat(e, HalamanForm)); return; }

  const kal = Kalender({ marks: petaMarks(init.kalender), onPilih: tampilJadwal });
  const jadwalEl = h('div', { class: 'stack gap-sm' });
  const jadwalJudul = h('div', { class: 'strong' }, 'Jadwal terisi pada tanggal terpilih');
  function tampilJadwal(iso) {
    jadwalJudul.textContent = 'Jadwal terisi — ' + tglPanjang(iso);
    const ada = init.kalender.filter(function (x) { return x.mulai <= iso && iso <= x.sampai; });
    pasang(jadwalEl, ada.length ? ada.map(function (x) {
      return h('div', { class: 'sched' }, h('div', { class: 'row between' }, h('span', { class: 'nm' }, x.namaBarang), badge(x.status)),
        h('div', { class: 'meta' }, (x.unit || '—') + ' • ' + rentangTgl(x.mulai, x.sampai)));
    }) : h('div', { class: 'muted' }, 'Tidak ada peminjaman pada tanggal ini.'));
  }
  tampilJadwal(init.hariIni || hariIniISO());

  const form = FormPinjam({ init: init });
  const btn = h('button', { class: 'btn primary lg', type: 'button' }, 'Kirim Pengajuan Peminjaman', icon('send', 16));
  btn.addEventListener('click', async function () {
    const err = form.validasi();
    if (err) { toast(err, 'err'); return; }
    const hasil = await jalankan(btn, function () { return api('publik.ajukan', form.ambil()); });
    if (hasil && hasil !== true) { State.sukses = hasil; location.hash = '#/sukses'; }
  });

  const kpi = function (ik, n, label) { return h('div', { class: 'mini' }, h('div', { class: 'ico' }, icon(ik)), h('div', null, h('div', { class: 'n' }, String(n)), h('div', { class: 'sub' }, label))); };
  pasang(konten,
    h('div', { class: 'hero-t' }, h('h1', null, 'Peminjaman Barang Milik Negara'), h('p', null, 'Ajukan peminjaman tanpa login. Anda akan menerima Kode Pengajuan dan Pascode untuk memantau atau mengedit pengajuan.')),
    h('div', { class: 'grid g3 mb' }, kpi('box', init.statistik.asetTersedia, 'Aset publik siap dipinjam'), kpi('calendar', init.statistik.peminjamanAktif, 'Peminjaman sedang berjalan'), kpi('clock', init.statistik.menunggu, 'Menunggu diambil')),
    h('div', { class: 'split' },
      h('div', { class: 'stack' },
        h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Ketersediaan kalender'), h('div', { class: 'mt-sm' }, kal.el)),
        h('div', { class: 'card compact' }, jadwalJudul, h('div', { class: 'mt-sm' }, jadwalEl),
          h('div', { class: 'alert a-blue mt' }, icon('info'), h('div', null, 'Barang yang berstatus “Sudah diambil” tidak dapat dipinjam pada rentang tanggal yang sama.')))),
      h('div', { class: 'card' },
        h('div', { class: 'card-head' }, h('div', null, h('div', { class: 'eyebrow' }, 'Formulir layanan mandiri BMN'), h('h2', { class: 'card-title' }, 'Pengajuan Peminjaman BMN'))),
        init.barang.length ? null : h('div', { class: 'alert a-warn mb' }, icon('alert'), h('div', null, 'Saat ini belum ada barang yang berstatus publik. Hubungi Operator BMN.')),
        form.el, h('div', { class: 'divider' }),
        h('div', { class: 'alert a-info mb' }, icon('key'), h('div', null, h('b', null, 'Token verifikasi otomatis'), 'Kode Pengajuan dan Pascode 6 karakter akan ditampilkan setelah Anda mengirim pengajuan.')),
        h('div', { class: 'row between wrap' }, h('div', { class: 'sub grow' }, 'Dengan mengirim, Anda bertanggung jawab penuh atas keutuhan dan keamanan barang negara yang dipinjam.'), btn))));
}

// ============================================================
// 2. PENGAJUAN BERHASIL
// ============================================================
function HalamanSukses() {
  const s = State.sukses;
  if (!s) { location.hash = '#/form'; return; }
  const g = s.pengajuan;
  const kotak = function (judul, nilai, tombol, soft) {
    return h('div', { class: 'codebox' }, h('div', { class: 'eyebrow' }, judul), h('div', { class: 'val' }, nilai),
      h('button', { class: 'btn ' + (soft ? 'primary' : 'outline') + ' block', type: 'button', onclick: function () { salin(nilai); } }, icon('copy', 16), tombol));
  };
  mount(PublikShell('#/form', h('div', { class: 'mid' },
    h('div', { class: 'card' },
      h('div', { class: 'center mb' }, h('div', { class: 'hero-ic ok' }, icon('check')), h('span', { class: 'tag', style: { background: 'var(--teal-soft)', color: 'var(--teal-t)' } }, 'Pengajuan telah diterima sistem'),
        h('h1', { style: { fontSize: '28px', margin: '12px 0 6px' } }, 'Pengajuan Peminjaman Berhasil Dikirim'),
        h('p', { class: 'muted', style: { margin: 0 } }, 'Simpan Kode Pengajuan dan Pascode di bawah ini untuk melihat status atau mengedit pengajuan.')),
      h('div', { class: 'grid g2' }, kotak('Kode pengajuan (ID)', s.kode, 'Salin Kode', false), kotak('Pascode rahasia (kunci akses)', s.pascode, 'Salin Pascode', true)),
      h('div', { class: 'alert a-warn mt' }, icon('alert'), h('div', null, h('b', null, 'Penting: pascode hanya ditampilkan sekali.'), 'Catat atau salin sekarang. Operator tidak dapat melihat kembali pascode Anda demi keamanan.')),
h('div', { class: 'divider' }),
      h('div', {
        style: {
          maxWidth: '660px',
          margin: '0 auto',
          padding: '22px 24px',
          borderRadius: '14px',
          border: '1px solid var(--border)',
          background: 'var(--subtle)'
        }
      },
        h('div', {
          class: 'row between wrap',
          style: { paddingBottom: '14px', marginBottom: '16px', borderBottom: '1px dashed var(--border)' }
        },
          h('div', null,
            h('div', { class: 'eyebrow' }, 'Bukti Registrasi Layanan Mandiri'),
            h('h3', { style: { margin: '2px 0' } }, 'Ringkasan Data Permohonan'),
            h('div', { class: 'sub' }, 'Rincian pemohon dan barang yang diajukan')
          ),
          badge('Diajukan', 'b-amber')
        ),
        h('div', { class: 'grid g2', style: { gap: '14px 24px', marginBottom: '16px' } },
          h('div', { class: 'stack gap-sm' },
            h('div', null, h('div', { class: 'small muted' }, 'Nama Peminjam'), h('div', { class: 'strong' }, g.nama || '—')),
            h('div', null, h('div', { class: 'small muted' }, g.status || 'NIP'), h('div', { class: 'mono strong' }, g.nomorInduk || '—')),
            h('div', null, h('div', { class: 'small muted' }, 'Jabatan'), h('div', null, g.jabatan || '—'))
          ),
          h('div', { class: 'stack gap-sm' },
            h('div', null, h('div', { class: 'small muted' }, 'Unit Kerja / Bagian'), h('div', { class: 'strong' }, g.unitKerja || '—')),
            h('div', null, h('div', { class: 'small muted' }, 'Jangka Waktu Peminjaman'), h('div', { class: 'strong' }, rentangTgl(g.tglPeminjam, g.rencanaKembali))),
            h('div', null, h('div', { class: 'small muted' }, 'Tujuan / Keperluan'), h('div', null, g.tujuan || '—'))
          )
        ),
        h('div', { style: { paddingTop: '14px', borderTop: '1px solid var(--border)' } },
          h('div', { class: 'lbl mb' }, 'Daftar Barang Diajukan (' + g.items.length + ' unit)'),
          h('div', { class: 'stack gap-sm' }, g.items.map(function (it, idx) {
            return h('div', {
              class: 'itemrow',
              style: { background: '#fff' }
            },
              h('span', { class: 'mono strong muted', style: { minWidth: '20px' } }, (idx + 1) + '.'),
              icon('laptop'),
              h('div', { class: 'grow' },
                h('div', { class: 'nm' }, it.namaBarang),
                h('div', { class: 'meta' }, (it.merk ? it.merk + ' • ' : '') + 'NUP: ' + (it.nup || '—'))
              ),
              badge(it.kondisiAwal)
            );
          }))
        )
      ),
h('div', { class: 'row between wrap mt noprint', style: { marginTop: '24px' } },
        h('button', { class: 'btn ghost', type: 'button', onclick: function () { cetakBuktiPengajuan(s); } }, icon('printer', 16), 'Cetak / Simpan Bukti (PDF)'),
        h('div', { class: 'row wrap' },
          h('button', { class: 'btn outline', type: 'button', onclick: function () { State.sukses = null; location.hash = '#/form'; } }, icon('plus', 16), 'Formulir Baru'),
          h('button', { class: 'btn primary', type: 'button', onclick: function () { State.cekPrefill = s.kode; location.hash = '#/cek'; } }, 'Edit / Cek Pengajuan Ini', icon('right', 16))))))));
}

function cetakBuktiPengajuan(s) {
  const g = s.pengajuan || {};
  const esc = function (v) {
    return String(v == null ? '—' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };
  const barisItem = (g.items || []).map(function (it, idx) {
    return '<tr>' +
      '<td style="text-align:center;">' + (idx + 1) + '</td>' +
      '<td><strong>' + esc(it.namaBarang) + '</strong>' + (it.merk ? '<br><span style="color:#64748b;font-size:11px;">' + esc(it.merk) + '</span>' : '') + '</td>' +
      '<td style="font-family:monospace;">' + esc(it.nup || '—') + '</td>' +
      '<td>' + esc(it.kondisiAwal || 'Baik') + '</td>' +
    '</tr>';
  }).join('');

  const html = '<!doctype html><html><head><meta charset="utf-8">' +
    '<title>Bukti Pengajuan ' + esc(s.kode) + '</title>' +
    '<style>' +
      '@page { size: A4 portrait; margin: 12mm 14mm; }' +
      '* { box-sizing: border-box; }' +
      'html, body { margin: 0; padding: 0; font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; font-size: 12.5px; line-height: 1.45; }' +
      '.wrap { border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px 20px; page-break-inside: avoid; }' +
      '.head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }' +
      '.eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: #0d9488; font-weight: 700; }' +
      'h1 { font-size: 17px; margin: 2px 0; }' +
      '.sub { font-size: 11px; color: #475569; }' +
      '.status { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }' +
      '.codes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }' +
      '.codebox { border: 1px dashed #94a3b8; background: #f8fafc; border-radius: 8px; padding: 10px 14px; text-align: center; }' +
      '.codebox .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 600; }' +
      '.codebox .val { font-family: monospace; font-size: 17px; font-weight: 700; margin-top: 2px; letter-spacing: .04em; }' +
      '.note { background: #fffbeb; border: 1px solid #fde68a; color: #78350f; border-radius: 6px; padding: 7px 10px; font-size: 11px; margin-bottom: 14px; }' +
      '.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; margin-bottom: 14px; }' +
      '.kv { margin-bottom: 6px; }' +
      '.kv .k { font-size: 10.5px; color: #64748b; }' +
      '.kv .v { font-weight: 600; }' +
      'table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; }' +
      'th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }' +
      'th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #334155; }' +
      '.foot { margin-top: 12px; font-size: 10.5px; color: #64748b; text-align: right; }' +
    '</style></head><body>' +
    '<div class="wrap">' +
      '<div class="head">' +
        '<div><div class="eyebrow">Portal Layanan BMN</div><h1>Bukti Registrasi Pengajuan Peminjaman</h1><div class="sub">Simpan bukti ini sebagai referensi pengambilan &amp; pemantauan status</div></div>' +
        '<span class="status">Diajukan</span>' +
      '</div>' +
      '<div class="codes">' +
        '<div class="codebox"><div class="lbl">Kode Pengajuan (ID)</div><div class="val">' + esc(s.kode) + '</div></div>' +
        '<div class="codebox"><div class="lbl">Pascode Rahasia</div><div class="val">' + esc(s.pascode) + '</div></div>' +
      '</div>' +
      '<div class="note"><strong>Penting:</strong> Pascode bersifat rahasia dan hanya ditampilkan saat pengajuan dibuat. Gunakan Kode Pengajuan &amp; Pascode pada menu <em>Cek / Edit Pengajuan</em>.</div>' +
      '<div class="grid">' +
        '<div>' +
          '<div class="kv"><div class="k">Nama Peminjam</div><div class="v">' + esc(g.nama) + '</div></div>' +
          '<div class="kv"><div class="k">' + esc(g.status || 'NIP') + '</div><div class="v" style="font-family:monospace;">' + esc(g.nomorInduk) + '</div></div>' +
          '<div class="kv"><div class="k">Jabatan</div><div class="v">' + esc(g.jabatan) + '</div></div>' +
        '</div>' +
        '<div>' +
          '<div class="kv"><div class="k">Unit Kerja / Bagian</div><div class="v">' + esc(g.unitKerja) + '</div></div>' +
          '<div class="kv"><div class="k">Jangka Waktu Peminjaman</div><div class="v">' + esc(rentangTgl(g.tglPeminjam, g.rencanaKembali)) + '</div></div>' +
          '<div class="kv"><div class="k">Tujuan / Keperluan</div><div class="v">' + esc(g.tujuan) + '</div></div>' +
        '</div>' +
      '</div>' +
      '<div style="font-weight:700;font-size:12px;">Daftar Barang Diajukan (' + (g.items || []).length + ' unit)</div>' +
      '<table><thead><tr><th style="width:34px;text-align:center;">No</th><th>Nama Barang &amp; Merk</th><th style="width:90px;">NUP</th><th style="width:95px;">Kondisi</th></tr></thead><tbody>' + barisItem + '</tbody></table>' +
      '<div class="foot">Dicetak melalui Portal Layanan Mandiri BMN</div>' +
    '</div>' +
    '<script>window.onload=function(){window.focus();window.print();};</script>' +
    '</body></html>';

  const w = window.open('', '_blank', 'width=840,height=920');
  if (!w) {
    toast('Pop-up diblokir browser. Izinkan pop-up untuk mencetak bukti.', 'warn');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

// ============================================================
// 3. AKSES CEK / EDIT PENGAJUAN
// ============================================================
function HalamanCek() {
  const err = h('div', { class: 'alert a-error hide' });
const inKode = fInput('kode', { value: State.cekPrefill, ph: 'XXX/FPB.BMN/TAHUN', kelas: 'mono', max: 40, ac: 'off' });
  const inPas = fInput('pascode', { type: 'password', ph: '6 karakter', kelas: 'mono', max: 12, ac: 'off' });
  const btn = h('button', { class: 'btn primary lg block', type: 'submit' }, 'Buka & Periksa Pengajuan', icon('right', 16));
  const form = h('form', { class: 'stack', novalidate: true }, err,
    fField('Kode Pengajuan', inKode, { hint: 'Format: XXX/FPB.BMN/TAHUN (contoh: 001/FPB.BMN/2026)' }), fField('Pascode Rahasia', inPas), btn);
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    err.classList.add('hide');
    const kode = inKode.value.trim(), pascode = inPas.value.trim();
    if (!kode || !pascode) { pasang(err, icon('alert'), h('div', null, 'Kode pengajuan dan pascode wajib diisi.')); err.classList.remove('hide'); return; }
    btn.disabled = true;
    try {
      const data = await api('publik.cek', { kode: kode, pascode: pascode });
      State.edit = { kode: data.kode, pascode: pascode, data: data }; State.cekPrefill = '';
      location.hash = '#/edit';
    } catch (ex) {
      pasang(err, icon('alert'), h('div', null, h('b', null, 'Gagal membuka pengajuan'), ex.message)); err.classList.remove('hide');
    } finally { btn.disabled = false; }
  });
  mount(PublikShell('#/cek', h('div', { class: 'narrow' }, h('div', { class: 'card' },
    h('div', { class: 'center mb' }, h('div', { class: 'hero-ic' }, icon('lock')), h('h1', { style: { fontSize: '24px' } }, 'Akses Edit & Cek Pengajuan'),
      h('p', { class: 'muted', style: { margin: '6px 0 0' } }, 'Masukkan Kode Pengajuan dan Pascode yang Anda peroleh saat mengirim permohonan.')),
    form,
    h('div', { class: 'divider' }),
    h('p', { class: 'sub center' }, 'Lupa pascode atau pengajuan sudah diambil? Hubungi Operator BMN di unit pengelola aset.'),
    h('div', { class: 'center' }, h('a', { href: '#/form' }, '← Kembali ke Form Peminjaman'))))));
}

// ============================================================
// 4. EDIT PENGAJUAN (bisa diedit / terkunci)
// ============================================================
async function HalamanEdit() {
  const E = State.edit;
  if (!E) { location.hash = '#/cek'; return; }
  const konten = h('div', null, skeleton(6));
  mount(PublikShell('#/cek', konten));
  const g = E.data;

  if (!g.editable) {
    pasang(konten, h('div', { class: 'mid' }, h('div', { class: 'card' },
      h('div', { class: 'row between wrap mb' }, h('div', null, h('div', { class: 'eyebrow' }, 'Pengajuan ' + g.kode), h('h2', { class: 'card-title' }, 'Pengajuan Terkunci')), badge(g.statusPeminjaman)),
      h('div', { class: 'alert a-blue mb' }, icon('lock'), h('div', null, h('b', null, 'Pengeditan terkunci otomatis'), 'Barang sudah diambil oleh peminjam, sehingga data tidak dapat diubah lagi dari halaman publik. Hubungi Operator BMN bila ada koreksi.')),
      h('dl', { class: 'kv' }, h('dt', null, 'Nama peminjam'), h('dd', null, g.nama), h('dt', null, g.status), h('dd', { class: 'mono' }, g.nomorInduk),
        h('dt', null, 'Unit kerja'), h('dd', null, g.unitKerja), h('dt', null, 'Jangka waktu'), h('dd', null, rentangTgl(g.tglPeminjam, g.rencanaKembali)), h('dt', null, 'Keperluan'), h('dd', null, g.tujuan)),
      h('div', { class: 'lbl mt' }, 'Daftar barang'),
      h('div', { class: 'stack gap-sm mt-sm' }, g.items.map(function (it) {
        return h('div', { class: 'itemrow' }, icon('lock', 16), h('div', { class: 'grow' }, h('div', { class: 'nm' }, it.namaBarang), h('div', { class: 'meta' }, 'NUP: ' + (it.nup || '—'))), badge(it.statusPeminjaman));
      })),
      h('div', { class: 'row mt noprint', style: { marginTop: '24px' } }, h('a', { class: 'btn outline', href: '#/form' }, '← Kembali ke Form'),
        h('button', { class: 'btn ghost', type: 'button', onclick: function () { window.print(); } }, icon('printer', 16), 'Cetak bukti')))));
    return;
  }

  let init;
  try { init = await apiGet('publik.init'); } catch (e) { pasang(konten, kartuGalat(e, HalamanEdit)); return; }
  const form = FormPinjam({ init: init, nilai: g });
  const simpan = h('button', { class: 'btn primary', type: 'button' }, icon('check', 16), 'Simpan Perubahan');
  simpan.addEventListener('click', async function () {
    const err = form.validasi();
    if (err) { toast(err, 'err'); return; }
    const r = await jalankan(simpan, function () { return api('publik.ubah', { kode: E.kode, pascode: E.pascode, data: form.ambil() }); }, 'Perubahan disimpan.');
    if (r && r !== true) { E.data = r; HalamanEdit(); }
  });
  pasang(konten, h('div', { class: 'mid' }, h('div', { class: 'card' },
    h('div', { class: 'row between wrap mb' }, h('div', null, h('div', { class: 'eyebrow' }, 'Pengajuan ' + g.kode), h('h2', { class: 'card-title' }, 'Edit Pengajuan Peminjaman')), badge('Diajukan (bisa diedit)', 'b-amber')),
    h('div', { class: 'alert a-warn mb' }, icon('info'), h('div', null, h('b', null, 'Pengeditan masih diizinkan'), 'Barang belum diambil oleh Operator BMN. Setelah diambil, pengajuan ini akan terkunci.')),
    form.el, h('div', { class: 'divider' }),
    h('div', { class: 'row between wrap' }, h('a', { class: 'btn ghost', href: '#/cek' }, 'Batalkan perubahan'), simpan))));
}

// ============================================================
// 5. LOGIN OPERATOR
// ============================================================
function HalamanLogin() {
  if (Sesi.ambil()) { location.hash = '#/app/dashboard'; return; }
  const err = h('div', { class: 'alert a-error hide' });
  const inU = fInput('username', { ph: 'Username operator', max: 30, ac: 'username' });
  const inP = h('input', { class: 'input', type: 'password', name: 'password', placeholder: '••••••••', autocomplete: 'current-password' });
  const ingat = h('input', { type: 'checkbox', id: 'ingat' });
  const btn = h('button', { class: 'btn primary lg block', type: 'submit' }, 'Masuk ke Dashboard BMN', icon('right', 16));
  const form = h('form', { class: 'stack', novalidate: true }, err, fField('Username', inU), fField('Kata Sandi', inP),
    h('label', { class: 'row sub', for: 'ingat', style: { cursor: 'pointer' } }, ingat, 'Ingat saya di perangkat ini'), btn);
  form.addEventListener('submit', async function (e) {
    e.preventDefault(); err.classList.add('hide');
    if (!inU.value.trim() || !inP.value) { pasang(err, icon('alert'), h('div', null, 'Username dan kata sandi wajib diisi.')); err.classList.remove('hide'); return; }
    btn.disabled = true;
    try {
      const d = await api('auth.login', { username: inU.value.trim(), password: inP.value });
      Sesi.simpan(d.token, d.me, ingat.checked);
      location.hash = '#/app/dashboard';
    } catch (ex) { pasang(err, icon('alert'), h('div', null, ex.message)); err.classList.remove('hide'); inP.value = ''; }
    finally { btn.disabled = false; }
  });
  mount(h('div', { class: 'login-wrap' }, h('div', { class: 'login' },
    h('div', { class: 'l' },
      h('div', { class: 'hero-ic' }, icon('shield')),
      h('h2', null, 'Sistem Informasi Tata Kelola BMN '),

    ),
    h('div', { class: 'r' },
      h('div', null,
        h('h1', { style: { fontSize: '26px' } }, 'Masuk ke Akun Operator'),
        h('p', { class: 'muted', style: { margin: '4px 0 0' } }, 'Masukkan kredensial resmi Anda.')
      ),
      form
    )
  )));
  inU.focus();
}
