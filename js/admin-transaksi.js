'use strict';
/* Halaman transaksi operator: peminjaman, pemindahan, pengembalian, penggunaan,
   pengambilan barang, dan pengembalian barang. */

// ---------- detail transaksi generik (modal) ----------
function urutkanBarangBMN(list) {
  if (!Array.isArray(list)) return [];
  return list.slice().sort(function (a, b) {
    const objA = (a && a.barang) ? a.barang : (a || {});
    const objB = (b && b.barang) ? b.barang : (b || {});
    const kodeA = String(objA.kodeBarang || a.kodeBarang || '').trim();
    const kodeB = String(objB.kodeBarang || b.kodeBarang || '').trim();
    const cmpKode = kodeA.localeCompare(kodeB, undefined, { numeric: true, sensitivity: 'base' });
    if (cmpKode !== 0) return cmpKode;
    const nupA = String(objA.nupBaru || objA.nupLama || objA.nup || a.nupBaru || a.nupLama || a.nup || '').trim();
    const nupB = String(objB.nupBaru || objB.nupLama || objB.nup || b.nupBaru || b.nupLama || b.nup || '').trim();
    return nupA.localeCompare(nupB, undefined, { numeric: true, sensitivity: 'base' });
  });
}

function segarkanDiamDiam() {
  if (typeof window._bmnSegarkanAktif === 'function') {
    return window._bmnSegarkanAktif();
  }
  return AdminRender();
}

function DetailTransaksi(o) {
  let d;
const hapus = o.sembunyiHapus ? null : h('button', { class: 'btn danger', type: 'button' }, icon('trash', 16), 'Hapus');
if (hapus) {
  hapus.addEventListener('click', async function () {
    const ya = await konfirmasi({ judul: 'Hapus transaksi?', pesan: o.pesanHapus || 'Transaksi ' + o.kode + ' akan dihapus permanen.', bahaya: true, ya: 'Ya, hapus' });
    if (!ya) return;
    const r = await jalankan(hapus, function () { return api(o.hapusAksi, { kode: o.kode }); }, 'Transaksi dihapus.');
    if (r) { d.tutup(); segarkanDiamDiam(); }
  });}

const arsip = h('button', { class: 'btn outline', type: 'button', onclick: function () { ModalArsipUnggah({ jenis: o.jenis, kode: o.kode, onSelesai: function () { d.tutup(); segarkanDiamDiam(); } }); } }, icon('upload', 16), 'Unggah Scan'); const isi = h('div', { class: 'stack' },
    h('div', { class: 'row between wrap' }, h('div', { class: 'mono strong', style: { fontSize: '16px' } }, o.kode), h('div', { class: 'row wrap' }, o.badges || [])),
    o.kontenAtas ? o.kontenAtas : kv(o.kv),
    h('div', null, h('div', { class: 'lbl mb' }, 'Daftar barang (' + o.jumlah + ' unit)'), h('div', { class: 'stack gap-sm' }, o.items)),
    o.sembunyiInfoLembar ? null : infoLembar(o.jumlah),
    o.tambahan || null
  );
const daftarAksi = (hapus ? [hapus] : []).concat(o.sembunyiArsip ? [] : [arsip], o.aksi || [], o.sembunyiCetak ? [] : tombolCetak(o.jenis, o.kode));
  d = bukaDialog({ judul: o.judul, sub: o.sub, lebar: 'wide', isi: isi, aksi: daftarAksi });
  return d;
}
function barisBarang(namaB, nup, meta, kanan) {
  return h('div', { class: 'itemrow' }, icon('laptop'), h('div', { class: 'grow' }, h('div', { class: 'nm' }, namaB), h('div', { class: 'meta' }, 'NUP: ' + (nup || '—') + (meta ? ' · ' + meta : ''))), kanan || null);
}
function kartuTabel(tabel, judul, sub) {
  return h('div', { class: 'card flush' }, judul ? h('div', { style: { padding: '20px 24px 4px' } }, h('h2', { class: 'card-title' }, judul), sub ? h('div', { class: 'sub' }, sub) : null) : null, tabel.el);
}
const iconAksi = function (ik, judul, fn, bad) { return h('button', { class: 'btn icon' + (bad ? ' bad' : ''), type: 'button', title: judul, 'aria-label': judul, onclick: fn }, icon(ik, 16)); };
const mini = function (ik, n, label) { return h('div', { class: 'mini' }, h('div', { class: 'ico' }, icon(ik)), h('div', null, h('div', { class: 'n' }, String(n)), h('div', { class: 'sub' }, label))); };
if (!window._bmnTutupMenuTitik) {
  window._bmnTutupMenuTitik = true;
  document.addEventListener('click', function () {
    document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
  });
}
function tidakKosong(v, pesan) { if (!String(v || '').trim()) throw new Error(pesan); return String(v).trim(); }
function kunciKlikLuarDialog(d) {
  const tahan = function (e) {
    if (!d || !d.el || !document.body.contains(d.el)) {
      ['pointerdown', 'mousedown', 'click'].forEach(function (ev) {
        document.removeEventListener(ev, tahan, true);
      });
      return;
    }
    if (!d.el.contains(e.target)) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  };
  ['pointerdown', 'mousedown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, tahan, true);
  });
}

async function ModalSettingPimpinan(jenis, labelJudul) {
  let pegawai = [], tersimpan = {};
  try {
    const r = await denganLayar('Memuat pengaturan pimpinan...', function () {
      return Promise.all([muatMaster('DaftarPegawai'), api('pengaturan.pimpinan', { jenis: jenis })]);
    });
    pegawai = r[0] || [];
    tersimpan = r[1] || {};
  } catch (e) {
    toast(e.message, 'err');
    return;
  }

  const sel = h('select', { class: 'input', 'aria-label': 'Pilih Pimpinan' },
    h('option', { value: '' }, '— Pilih pimpinan dari daftar pegawai —'),
    pegawai.map(function (p, idx) {
      return h('option', { value: String(idx) }, p.nama + (p.jabatan ? ' — ' + p.jabatan : ''));
    })
  );

  // Helper untuk membaca NIP / Nomor Induk dari objek DaftarPegawai apa pun nama kolomnya
  const ambilNipPeg = function (p) {
    return String(p.nomorInduk || p.nip || p.nomor_induk || p.idPegawai || '').trim();
  };
  const ambilStatusPeg = function (p) {
    return String(p.status || p.statusInduk || 'NIP').trim() || 'NIP';
  };

  const inNama = fInput('pimpNama', { ph: 'Otomatis terisi saat pegawai dipilih', value: tersimpan.nama || '', disabled: true });
  const inStatus = h('select', { class: 'input', disabled: true }, ['NIP', 'NIPPPK', 'ID'].map(function (s) {
    return h('option', { value: s, selected: s === (tersimpan.status || 'NIP') }, s);
  }));
  const inNip = fInput('pimpNip', { ph: 'Otomatis terisi saat pegawai dipilih', value: tersimpan.nomorInduk || '', disabled: true });
  const inJab = fInput('pimpJab', { ph: 'Otomatis terisi saat pegawai dipilih', value: tersimpan.jabatan || '', disabled: true });

  const idxCocok = pegawai.findIndex(function (p) {
    return String(p.nama || '').trim() === String(tersimpan.nama || '').trim() &&
           ambilNipPeg(p) === String(tersimpan.nomorInduk || '').trim();
  });
  if (idxCocok > -1) sel.value = String(idxCocok);

  sel.addEventListener('change', function () {
    if (sel.value === '') {
      inNama.value = '';
      inStatus.value = 'NIP';
      inNip.value = '';
      inJab.value = '';
      return;
    }
    const p = pegawai[Number(sel.value)];
    if (!p) return;
    inNama.value = p.nama || '';
    inStatus.value = ambilStatusPeg(p);
    inNip.value = ambilNipPeg(p);
    inJab.value = p.jabatan || '';
  });

  const simpan = h('button', { class: 'btn primary', type: 'button' }, icon('check', 16), 'Simpan Pimpinan');
  const d = bukaDialog({
    judul: 'Setting Pimpinan — ' + labelJudul,
    sub: 'Penandatangan khusus untuk dokumen ' + labelJudul,
    isi: h('div', { class: 'stack' },
      fField('Pilih dari Daftar Pegawai', sel),
      h('div', { class: 'grid g2' }, fField('Nama Pimpinan', inNama, { wajib: true }), fField('Jabatan', inJab)),
      h('div', { class: 'grid g2' }, fField('Jenis Nomor Induk', inStatus), fField('NIP / Nomor Induk', inNip)),
      h('div', { class: 'alert a-info' }, icon('info'), h('div', null, 'Gunakan placeholder {{PIMPINAN_NAMA}}, {{PIMPINAN_NIP}}, dan {{PIMPINAN_JABATAN}} pada blangko Google Docs ' + labelJudul + '.'))
    ),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan]
  });

  simpan.addEventListener('click', async function () {
    const r = await jalankan(simpan, function () {
      return api('pengaturan.pimpinanSet', {
        jenis: jenis,
        nama: inNama.value.trim(),
        status: inStatus.value,
        nomorInduk: inNip.value.trim(),
        jabatan: inJab.value.trim()
      });
    }, 'Pengaturan pimpinan ' + labelJudul + ' disimpan.');
    if (r) d.tutup();
  });
}

// ============================================================
// PEMINJAMAN
// ============================================================
async function HalPeminjaman(konten) {
  let data;
  try { data = await api('peminjaman.list', { semua: true }); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const terfilter = data;
  const hi = hariIniISO();
  const hitungTelat = function (g) {
    if (g.statusPeminjaman !== 'Sudah Diambil' || !g.rencanaKembali || g.rencanaKembali >= hi) return 0;
    const t1 = new Date(g.rencanaKembali + 'T00:00:00');
    const t2 = new Date(hi + 'T00:00:00');
    return Math.max(1, Math.round((t2 - t1) / 86400000));
  };
  const rentang = [];
  data.forEach(function (g) { if (g.statusPeminjaman !== 'Dikembalikan') g.items.forEach(function (i) { rentang.push({ mulai: g.tglPeminjam, sampai: g.rencanaKembali, status: g.statusPeminjaman, g: g, i: i }); }); });
  const detailTgl = h('div', { class: 'stack gap-sm' });
  const judulTgl = h('div', { class: 'strong' });
  function tampilTgl(iso) {
    judulTgl.textContent = 'Rincian terpilih — ' + tglPanjang(iso);
    const ada = rentang.filter(function (x) { return x.mulai <= iso && iso <= x.sampai; });
    pasang(detailTgl, ada.length ? ada.map(function (x) {
      return h('div', { class: 'sched', style: { cursor: 'pointer' }, onclick: function () { DetailPeminjaman(x.g); } }, h('div', { class: 'row between' }, h('span', { class: 'nm' }, x.i.namaBarang), badge(x.status)),
        h('div', { class: 'meta' }, x.g.nama + ' • ' + x.g.unitKerja));
    }) : h('div', { class: 'muted' }, 'Tidak ada peminjaman aktif pada tanggal ini.'));
  }
  const kal = Kalender({ marks: petaMarks(rentang), onPilih: tampilTgl });
  tampilTgl(hariIniISO());

  const tahunList = Array.from(new Set(terfilter.map(function (g) { return String(g.tglPeminjam || '').slice(0, 4); }).filter(function (y) { return /^\d{4}$/.test(y); }))).sort().reverse();
  const tabel = TabelData({
    kosong: 'Belum ada transaksi peminjaman pada periode ini.', cariPh: 'Cari kode, nama, unit, merk, NUP, atau barang…',
    cari: function (g) { return g.kode + ' ' + g.nama + ' ' + g.nomorInduk + ' ' + (g.unitKerja || '') + ' ' + (g.tujuan || '') + ' ' + g.items.map(function (i) { return i.namaBarang + ' ' + (i.merk || '') + ' ' + (i.nup || ''); }).join(' '); },filter: [
      { kunci: 't', label: 'Semua tahun', opsi: tahunList, cocok: function (g, v) { return String(g.tglPeminjam || '').slice(0, 4) === v; } },
      { kunci: 's', label: 'Semua status', opsi: ['Diajukan', 'Sudah Diambil', 'Dikembalikan'], cocok: function (g, v) { return g.statusPeminjaman === v; } }
    ],
    kolom: [
      { judul: 'Kode', kelas: 'code', render: function (g) {
          return h('span', { style: { whiteSpace: 'nowrap' } }, g.kode);
        }
      },
      { judul: 'Peminjam', render: function (g) {
          return h('div', null,
            h('div', { class: 'strong' }, g.nama),
            h('div', { class: 'small mono' }, g.nomorInduk)
          );
        }
      },
      { judul: 'Barang, Merk & NUP', render: function (g) {
          const daftar = urutkanBarangBMN(g.items || []);
          const tampil = daftar.slice(0, 2);
          const sisa = daftar.length - tampil.length;
          return h('div', { class: 'stack', style: { gap: '4px' } },
            tampil.map(function (i) {
              const infoMerk = i.merk || '—';
              const infoNup = i.nup ? 'NUP: ' + i.nup : '';
              const subDetail = [infoMerk, infoNup].filter(Boolean).join(' · ');
              return h('div', { style: { lineHeight: '1.3' } },
                h('div', { class: 'strong', style: { fontSize: '13px' } }, i.namaBarang),
                h('div', { class: 'small muted' }, subDetail)
              );
            }),
            sisa > 0
              ? h('div', {
                  class: 'small strong',
                  style: { color: 'var(--teal)', cursor: 'pointer' },
                  title: 'Klik untuk melihat seluruh ' + daftar.length + ' barang',
                  onclick: function () { DetailPeminjaman(g); }
                }, '+' + sisa + ' barang lainnya (' + daftar.length + ' unit)')
              : null
          );
        }
      },
      { judul: 'Tanggal', render: function (g) {
          return h('div', { style: { whiteSpace: 'nowrap', fontSize: '12.5px', lineHeight: '1.35' } },
            h('div', null, tglPendek(g.tglPeminjam)),
            h('div', { class: 'small muted' }, 's.d. ' + tglPendek(g.rencanaKembali))
          );
        }
      },
      { judul: 'Status', render: function (g) {
          const telat = hitungTelat(g);
          return h('div', null,
            badge(g.statusPeminjaman),
            telat > 0 ? h('div', { class: 'mt-sm' }, badge('Terlambat ' + telat + ' hari', 'b-red')) : null
          );
        }
      },
{ judul: 'Aksi', kelas: 'right', render: function (g) {
          const sudahKembali = g.statusPeminjaman === 'Dikembalikan' || g.items.some(function (i) { return i.statusPeminjaman === 'Dikembalikan'; });
          const adaScan = !!(g.arsip && g.arsip.length);

          const wrap = h('div', { style: { position: 'relative', display: 'inline-block' } });
          const menu = h('div', {
            className: 'menu-titik-bmn',
            style: {
              display: 'none',
              position: 'absolute',
              right: '0',
              top: 'calc(100% + 4px)',
              minWidth: '175px',
              background: '#fff',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              boxShadow: '0 10px 25px rgba(15,23,42,.12)',
              padding: '6px',
              zIndex: '50',
              textAlign: 'left'
            }
          });

          const buatItem = function (ik, teks, fn, opsiItem) {
            opsiItem = opsiItem || {};
            return h('button', {
              type: 'button',
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '7px 10px',
                border: 'none',
                background: 'transparent',
                borderRadius: '7px',
                fontSize: '13px',
                cursor: opsiItem.disabled ? 'not-allowed' : 'pointer',
                opacity: opsiItem.disabled ? '0.45' : '1',
                color: opsiItem.bahaya ? '#dc2626' : (opsiItem.warna || 'var(--text)')
              },
              onmouseenter: function (e) { if (!opsiItem.disabled) e.currentTarget.style.background = 'var(--subtle)'; },
              onmouseleave: function (e) { e.currentTarget.style.background = 'transparent'; },
              onclick: function (e) {
                e.stopPropagation();
                menu.style.display = 'none';
                fn();
              }
            }, icon(ik, 15), h('span', null, teks));
          };

          menu.appendChild(buatItem(
            'edit',
            sudahKembali ? 'Edit (Terkunci)' : 'Edit Peminjaman',
            function () {
              if (sudahKembali) {
                toast('Transaksi sudah dikembalikan dan terkunci. Hapus data pengembalian terlebih dahulu untuk mengedit.', 'warn');
              } else {
                FormPeminjamanManual(g);
              }
            },
            { disabled: sudahKembali }
          ));

          if (adaScan) {
            menu.appendChild(buatItem(
              'file',
              'Lihat Scan PDF',
              function () { bukaArsipTabBaru(g.arsip[0]); },
              { warna: 'var(--teal)' }
            ));
          }

         menu.appendChild(h('div', { style: { height: '1px', background: 'var(--border)', margin: '4px 0' } }));
          menu.appendChild(buatItem(
            'trash',
            sudahKembali ? 'Hapus (Terkunci)' : 'Hapus Transaksi',
            function () {
              if (sudahKembali) {
                toast('Data tidak dapat dihapus karena sudah dikembalikan. Hapus data pada menu Pengembalian terlebih dahulu.', 'warn');
              } else {
                HapusCepat('peminjaman.hapus', g.kode);
              }
            },
            { bahaya: !sudahKembali, disabled: sudahKembali }
          ));

          const btnTitik = h('button', {
            class: 'btn icon',
            type: 'button',
            title: 'Menu lainnya (Edit, Scan, Hapus)',
            'aria-label': 'Menu lainnya',
            style: { fontWeight: '700', fontSize: '16px', lineHeight: '1' },
            onclick: function (e) {
              e.stopPropagation();
              const terbuka = menu.style.display === 'block';
              document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
              menu.style.display = terbuka ? 'none' : 'block';
            }
          }, '⋮');

          if (!window._bmnTutupMenuTitik) {
            window._bmnTutupMenuTitik = true;
            document.addEventListener('click', function () {
              document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
            });
          }

          wrap.appendChild(btnTitik);
          wrap.appendChild(menu);

          return h('div', { class: 'acts', style: { justifyContent: 'flex-end', gap: '4px', flexWrap: 'nowrap' } },
            iconAksi('eye', 'Detail', function () { DetailPeminjaman(g); }),
            iconAksi('printer', 'Preview & Cetak surat (PDF)', function () { pratinjauDokumen('peminjaman', g.kode); }),
            wrap
          );
        }
      }]
  });
tabel.set(terfilter);

  const wadahKpiPinjam = h('div');
  const kartuPinjam = kartuTabel(tabel, 'Tabel Data Peminjaman', 'Total ' + data.length + ' transaksi peminjaman');
  function renderKpiPinjam() {
    const hit = function (s) { return terfilter.filter(function (g) { return g.statusPeminjaman === s; }).length; };
    pasang(wadahKpiPinjam, h('div', { class: 'kpis' },
      mini('clip', terfilter.length, 'Total pengajuan'),
      mini('clock', hit('Diajukan'), 'Menunggu diambil'),
      mini('box', hit('Sudah Diambil'), 'Sedang dipinjam'),
      mini('check', hit('Dikembalikan'), 'Telah dikembalikan')
    ));
    const subEl = kartuPinjam.querySelector('.sub');
    if (subEl) subEl.textContent = 'Total ' + terfilter.length + ' transaksi peminjaman';
  }
  renderKpiPinjam();

  window._bmnSegarkanAktif = async function () {
    try {
      const baru = await api('peminjaman.list', { semua: true });
      terfilter.splice(0, terfilter.length, ...baru);
      rentang.length = 0;
      baru.forEach(function (g) {
        if (g.statusPeminjaman !== 'Dikembalikan') {
          g.items.forEach(function (i) { rentang.push({ mulai: g.tglPeminjam, sampai: g.rencanaKembali, status: g.statusPeminjaman, g: g, i: i }); });
        }
      });
      kal.setMarks(petaMarks(rentang));
      tampilTgl(hariIniISO());
      renderKpiPinjam();
      tabel.set(terfilter, true);
    } catch (e) { /* abaikan */ }
  };

  pasang(konten,
    kepalaHalaman('Daftar Transaksi Peminjaman BMN', 'Kelola alur peminjaman, verifikasi fisik inventaris, dan penerbitan surat resmi. Menampilkan seluruh riwayat.', [
      h('button', { class: 'btn outline', type: 'button', onclick: function () { ModalSettingPimpinan('peminjaman', 'Peminjaman BMN'); } }, icon('shield', 16), 'Setting Pimpinan'),
      h('button', { class: 'btn light', type: 'button', onclick: function () { ModalLaporan('peminjaman'); } }, icon('printer', 16), 'Cetak Laporan'),
      h('button', { class: 'btn primary', type: 'button', onclick: function () { FormPeminjamanManual(); } }, icon('plus', 16), 'Tambah Peminjaman Manual')]),
    wadahKpiPinjam,
    h('div', { class: 'two' },
      h('div', { class: 'stack' }, h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Jadwal reservasi'), h('div', { class: 'mt-sm' }, kal.el)), h('div', { class: 'card compact' }, judulTgl, h('div', { class: 'mt-sm' }, detailTgl))),
      kartuPinjam));

  if (Admin.autoBuka) {
    const ab = Admin.autoBuka; Admin.autoBuka = null;
    if (ab.tambah) FormPeminjamanManual();
    else if (ab.kode) { const g = data.filter(function (x) { return x.kode === ab.kode; })[0]; if (g) DetailPeminjaman(g); }
  }
}

async function HapusCepat(aksi, kode) {
  const ya = await konfirmasi({ judul: 'Hapus transaksi?', pesan: 'Transaksi ' + kode + ' akan dihapus permanen.', bahaya: true, ya: 'Ya, hapus' });
  if (!ya) return;
  try { 
    await denganLayar('Menghapus transaksi ' + kode + '…', function () {
      return api(aksi, { kode: kode });
    });
    toast('Transaksi dihapus.', 'ok'); 
    segarkanDiamDiam(); 
  } catch (e) { 
    toast(e.message, 'err'); 
  }}

function DetailPeminjaman(g) {
  let d;
  const sudahKembali = g.statusPeminjaman === 'Dikembalikan' || g.items.some(function (i) { return i.statusPeminjaman === 'Dikembalikan'; });

  const aksi = [];
if (sudahKembali) {
    aksi.push(h('button', {
      class: 'btn outline',
      type: 'button',
      onclick: function () { ModalArsipUnggah({ jenis: 'peminjaman', kode: g.kode, onSelesai: function () { d.tutup(); segarkanDiamDiam(); } }); }
    }, icon('upload', 16), 'Unggah Scan'));
  }
  if (g.statusPeminjaman === 'Diajukan') {
    aksi.push(h('button', { class: 'btn navy', type: 'button', onclick: function () { d.tutup(); AmbilModal(g); } }, icon('check', 16), 'Konfirmasi Barang Diambil'));
  }
  if (g.statusPeminjaman === 'Sudah Diambil') {
    aksi.push(h('button', { class: 'btn navy', type: 'button', onclick: function () { d.tutup(); FormPengembalian({ sumber: 'Peminjaman', refKode: g.kode }); } }, icon('undo', 16), 'Catat Pengembalian'));
  }
  tombolCetak('peminjaman', g.kode).forEach(function (b) { aksi.push(b); });

  const nilaiPascode = g.pascode
    ? h('div', { class: 'row wrap', style: { gap: '8px' } },
        h('span', { class: 'strong mono' }, g.pascode),
        h('button', {
          class: 'btn sm outline',
          type: 'button',
          style: { padding: '2px 8px', height: '24px', fontSize: '12px' },
          onclick: function () { salin(g.pascode); }
        }, icon('copy', 12), 'Salin')
      )
    : '—';

  // Susun 2 kolom sejajar: Kiri = Identitas Peminjam, Kanan = Rincian Peminjaman
  const kolomKiri = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Identitas Peminjam'),
    kv([
      ['Nama peminjam', g.nama],
      [g.status || 'NIP', g.nomorInduk, true],
      ['Jabatan', g.jabatan],
      ['Unit kerja', g.unitKerja]
    ])
  );

  const kolomKanan = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Rincian Peminjaman'),
    kv([
      ['Pascode akses', nilaiPascode],
      ['Jangka waktu', rentangTgl(g.tglPeminjam, g.rencanaKembali)],
      ['Tanggal cetak surat', g.tglCetak ? tglPanjang(g.tglCetak) : tglPanjang(hariIniISO())],
      ['Tujuan', g.tujuan],
      ['Catatan petugas', g.catatan],
      ['Dikembalikan', g.tanggalPengembalian ? tglPanjang(g.tanggalPengembalian) : '']
    ])
  );

  // Arsip scan dengan tampilan netral dan bersih
  const wadahArsip = h('div');
  function renderArsipList(daftar) {
    if (!daftar || !daftar.length) {
      pasang(wadahArsip);
      return;
    }
    pasang(wadahArsip,
      h('div', null,
        h('div', { class: 'lbl mb' }, 'Arsip Scan Surat Bertanda Tangan (' + daftar.length + ' berkas)'),
        h('div', { class: 'stack gap-sm' }, daftar.map(function (a) {
          return h('div', {
            class: 'itemrow',
            style: { cursor: 'pointer', background: 'var(--subtle)' },
            title: 'Klik untuk membuka file di tab baru',
            onclick: function () { bukaArsipTabBaru(a); }
          },
            icon('file'),
            h('div', { class: 'grow' },
              h('div', { class: 'nm' }, a.namaFile),
              h('div', { class: 'meta' }, 'Diunggah: ' + (a.tglUnggah || '—') + (a.oleh ? ' · oleh ' + a.oleh : ''))
            ),
            h('span', { class: 'small strong', style: { color: 'var(--teal)' } }, 'Buka PDF ↗')
          );
        }))
      )
    );
  }

  renderArsipList(g.arsip || []);
  api('arsip.list', { jenis: 'peminjaman' }).then(function (semua) {
    const cocok = (semua || []).filter(function (x) { return String(x.kodeTransaksi || '').trim() === String(g.kode || '').trim(); });
    g.arsip = cocok;
    renderArsipList(cocok);
  }).catch(function () {});

  // Daftar barang dengan tampilan bersih (tanpa badge warna-warni berlapis)
  const daftarBarangEl = h('div', { class: 'stack gap-sm' }, urutkanBarangBMN(g.items).map(function (i) {
    const infoKondisi = i.kondisiAkhir || i.kondisiAwal || 'Baik';
    return barisBarang(
      i.namaBarang,
      i.nup,
      i.merk,
      h('div', { style: { textAlign: 'right', fontSize: '12px', lineHeight: '1.5' } },
        h('div', { class: 'strong' }, i.statusPeminjaman),
        h('div', { class: 'muted' }, 'Kondisi: ' + infoKondisi)
      )
    );
  }));

  const infoKunci = g.statusPeminjaman === 'Diajukan'
    ? h('div', { class: 'sub', style: { padding: '10px 14px', borderRadius: '8px', background: 'var(--subtle)', border: '1px solid var(--border)' } },
        'Catatan: Pegawai masih dapat mengedit pengajuan ini. Setelah barang dikonfirmasi diambil, pengeditan terkunci otomatis.'
      )
    : null;

const isi = h('div', { class: 'stack' },
    h('div', { class: 'row between wrap' },
      h('div', { class: 'mono strong', style: { fontSize: '16px' } }, g.kode),
      badge(g.statusPeminjaman)
    ),
    h('div', { class: 'grid g2' }, kolomKiri, kolomKanan),
    h('div', null,
      h('div', { class: 'lbl mb' }, 'Daftar barang (' + g.items.length + ' unit)'),
      daftarBarangEl
    ),
    wadahArsip,
    infoKunci
  );
  d = bukaDialog({
    judul: 'Detail Peminjaman',
    sub: 'Surat peminjaman dibuat dari template di Google Drive',
    lebar: 'wide',
    isi: isi,
    aksi: aksi
  });
}
function AmbilModal(g, selesai) {
  const baris = urutkanBarangBMN(g.items).map(function (i) {
    const cb = h('input', { type: 'checkbox', style: { width: '18px', height: '18px', accentColor: 'var(--teal)' }, 'aria-label': 'Terverifikasi ' + i.namaBarang });
    const s = h('select', { class: 'input', 'aria-label': 'Kondisi ' + i.namaBarang, style: { width: '150px' } }, KONDISI_LIST.map(function (k) { return h('option', { value: k, selected: k === i.kondisiAwal }, k); }));
    s.value = i.kondisiAwal || 'Baik';
    cb.addEventListener('change', segar);
    return { i: i, cb: cb, s: s, el: h('div', { class: 'itemrow' }, cb, h('div', { class: 'grow' }, h('div', { class: 'nm' }, i.namaBarang), h('div', { class: 'meta' }, 'NUP: ' + (i.nup || '—'))), h('div', { class: 'sub' }, 'Kondisi fisik:'), s) };
  });
  const tglCetakAmbil = fInput('tglCetak', { type: 'date', value: g.tglCetak || hariIniISO() });
  const catatan = fArea('catatan', { ph: 'Catatan petugas, misalnya: lengkap dengan tas dan adaptor' });
  const ok = h('button', { class: 'btn primary', type: 'button', disabled: true }, icon('check', 16), 'Konfirmasi: Ubah Status ke Sudah Diambil');
  function segar() { ok.disabled = !baris.every(function (b) { return b.cb.checked; }); }
  const d = bukaDialog({
    judul: 'Verifikasi Penyerahan Fisik', sub: g.kode + ' — ' + g.nama,
    isi: h('div', { class: 'stack' }, h('div', { class: 'alert a-info' }, icon('info'), h('div', null, 'Periksa fisik perangkat dan nomor seri sebelum menyerahkan aset. Tombol konfirmasi aktif setelah semua barang ditandai terverifikasi.')),
      h('div', { class: 'stack gap-sm' }, baris.map(function (b) { return b.el; })),
      fField('Tanggal cetak surat', tglCetakAmbil, { wajib: true, hint: 'Terhubung ke {{TANGGAL_CETAK}} pada template surat' }),
      fField('Catatan petugas', catatan),
      h('div', { class: 'alert a-warn' }, icon('lock'), h('div', null, 'Setelah dikonfirmasi, pegawai tidak dapat lagi mengedit pengajuan ini.'))),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), ok]
  });
ok.addEventListener('click', async function () {
    const r = await jalankan(ok, function () {
      return api('peminjaman.ambil', { kode: g.kode, tglCetak: tglCetakAmbil.value, catatan: catatan.value.trim(), items: baris.map(function (b) { return { barangId: b.i.barangId, kondisiAwal: b.s.value }; }) });
    }, 'Barang tercatat sudah diambil.');
    if (r) {
      d.tutup();
      if (selesai) selesai();
      else segarkanDiamDiam();
      pratinjauDokumen('peminjaman', g.kode);
    }
  });
}


async function FormPeminjamanManual(editData) {
  const isEdit = !!(editData && editData.kode);
  let barang, daftarUnit, pegawai, daftarPinjam;
  try { 
    const r = await denganLayar('Memuat data pegawai & peminjaman...', async function() {
      return Promise.all([
        muatBarangOperator(),
        muatMaster('Unit'),
        muatMaster('DaftarPegawai'),
        api('peminjaman.list', { semua: true })
      ]);
    });
    barang = r[0]; 
    daftarUnit = (r[1] || []).map(function (u) { return u.nama; }).filter(Boolean);
    pegawai = r[2] || [];
    daftarPinjam = r[3] || [];
  } catch (e) { 
    toast(e.message, 'err'); 
    return; 
  }

  const izinIds = isEdit ? editData.items.map(function (i) { return String(i.barangId); }) : [];
  const tersedia = barang.filter(function (b) {
    return (!b.dipakai && b.kondisi !== 'Rusak Berat') || izinIds.indexOf(String(b.id)) > -1;
  });

  // Bangun daftar peminjaman aktif (Diajukan & Sudah Diambil) secara real-time tanpa cache 2 menit
  // Kecualikan transaksi yang sedang diedit agar barang miliknya sendiri tetap bisa diubah
  const kalenderEdit = [];
  daftarPinjam.forEach(function (g) {
    if (g.statusPeminjaman === 'Dikembalikan') return;
    if (isEdit && g.kode === editData.kode) return;
    (g.items || []).forEach(function (it) {
      if (it.statusPeminjaman !== 'Dikembalikan') {
        kalenderEdit.push({
          barangId: it.barangId,
          namaBarang: it.namaBarang,
          unit: g.unitKerja,
          mulai: g.tglPeminjam,
          sampai: g.rencanaKembali,
          status: it.statusPeminjaman || g.statusPeminjaman
        });
      }
    });
  });

const form = FormPinjam({
    init: { hariIni: hariIniISO(), unit: daftarUnit, kalender: kalenderEdit, barang: [] },
    daftarBarang: tersedia,
    nilai: isEdit ? editData : null,
    operator: true
  });
  // 1. Sembunyikan blok "Status Kepegawaian" & "Pilih Data Pegawai" bawaan FormPinjam
  form.el.querySelectorAll('.field, div').forEach(function (el) {
    const lbl = el.querySelector(':scope > .lbl, :scope > label');
    if (lbl && (/status kepegawaian/i.test(lbl.textContent) || /pilih data pegawai/i.test(lbl.textContent))) {
      el.style.display = 'none';
    }
  });

  // 2. Buat combobox Status (NIP / NIPPPK / ID) dan letakkan persis di sebelah kolom Nama (grid 2 kolom)
  const selStatus = h('select', { class: 'input', name: 'status', 'aria-label': 'Status Kepegawaian' },
    ['NIP', 'NIPPPK', 'ID'].map(function (s) {
      return h('option', { value: s }, s);
    })
  );

// Kunci input Nama, Nomor Induk, dan Jabatan agar tidak diubah manual (wajib lewat combobox Nama Pegawai)
  ['[name="nama"]', '[name="nomorInduk"]', '[name="jabatan"]'].forEach(function (sel) {
    const el = form.el.querySelector(sel);
    if (el) el.disabled = true;
  });
  selStatus.disabled = true;

  const inNamaEl = form.el.querySelector('[name="nama"]');
  if (inNamaEl) {
    const fieldNama = inNamaEl.closest('.field') || inNamaEl.parentElement;
    if (fieldNama && fieldNama.parentNode) {
      const barisNamaStatus = h('div', { class: 'grid g2' });
      fieldNama.parentNode.insertBefore(barisNamaStatus, fieldNama);
      barisNamaStatus.appendChild(fieldNama);
      barisNamaStatus.appendChild(fField('Status', selStatus, { wajib: true }));
    }
  }

// Pastikan field Unit Bagian / Kerja berbentuk combobox (<select>) & tetap sinkron dengan referensi internal FormPinjam
  let elUnitAsli = form.el.querySelector('[name="unitKerja"], [name="unit"]');
  let selUnitAktif = null;
  if (elUnitAsli) {
    if (elUnitAsli.tagName === 'SELECT') {
      selUnitAktif = elUnitAsli;
      if (selUnitAktif.options.length <= 1 && daftarUnit.length) {
        daftarUnit.forEach(function (u) {
          selUnitAktif.appendChild(h('option', { value: u }, u));
        });
      }
    } else {
      selUnitAktif = h('select', {
        class: 'input',
        'aria-label': 'Unit Bagian / Kerja',
        onchange: function () {
          elUnitAsli.value = selUnitAktif.value;
          elUnitAsli.dispatchEvent(new Event('input', { bubbles: true }));
          elUnitAsli.dispatchEvent(new Event('change', { bubbles: true }));
        }
      },
        h('option', { value: '' }, '— Pilih Unit Bagian / Kerja —'),
        daftarUnit.map(function (u) { return h('option', { value: u }, u); })
      );
      elUnitAsli.style.display = 'none';
      elUnitAsli.parentNode.insertBefore(selUnitAktif, elUnitAsli);
    }

    if (isEdit && editData.unitKerja) {
      if (daftarUnit.indexOf(editData.unitKerja) < 0) {
        selUnitAktif.appendChild(h('option', { value: editData.unitKerja }, editData.unitKerja));
      }
      selUnitAktif.value = editData.unitKerja;
      if (elUnitAsli !== selUnitAktif) {
        elUnitAsli.value = editData.unitKerja;
        elUnitAsli.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }

  // 3. Dropdown "Nama Pegawai" di bagian atas yang otomatis mengisi Nama, Status, Nomor Induk, & Jabatan (Unit tetap diisi manual oleh user)
  const selPegawai = h('select', {
    class: 'input',
    'aria-label': 'Pilih dari Daftar Pegawai',
    onchange: function () {
      const p = pegawai.filter(function (x) { return String(x.id) === String(selPegawai.value); })[0];
      const inNama = form.el.querySelector('[name="nama"]');
      const inNip = form.el.querySelector('[name="nomorInduk"]');
      const inJab = form.el.querySelector('[name="jabatan"]');

      if (!p) {
        if (inNama) inNama.value = '';
        selStatus.value = 'NIP';
        if (inNip) inNip.value = '';
        if (inJab) inJab.value = '';
        return;
      }

      if (inNama) {
        inNama.value = p.nama || '';
        inNama.dispatchEvent(new Event('input', { bubbles: true }));
      }

      const rawStatus = String(p.status || p.statusInduk || p.jenisNomorInduk || 'NIP').trim().toUpperCase();
      const statusValid = rawStatus.indexOf('PPPK') > -1 ? 'NIPPPK' : (rawStatus === 'ID' ? 'ID' : 'NIP');
      selStatus.value = statusValid;
      selStatus.dispatchEvent(new Event('change', { bubbles: true }));

      if (inNip) {
        inNip.value = String(p.nip || p.nomorInduk || '').replace(/\s+/g, '');
        inNip.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (inJab) {
        inJab.value = p.jabatan || '';
        inJab.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  },
    h('option', { value: '' }, '— Pilih Nama Pegawai dari Daftar Pegawai —'),
    pegawai.map(function (p) {
      const nipTampil = p.nip || p.nomorInduk || '';
      return h('option', { value: String(p.id) }, p.nama + (nipTampil ? ' — ' + nipTampil : ''));
    })
  );

  const blokPilihPegawai = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    fField('Nama Pegawai (Isi Otomatis)', selPegawai, { hint: 'Pilih pegawai untuk mengisi Nama, Status, Nomor Induk, dan Jabatan secara otomatis.' })
  );

const tglCetak = fInput('tglCetak', { type: 'date', value: (isEdit && editData.tglCetak) ? editData.tglCetak : hariIniISO() });
  const blokTglCetak = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    fField('Tanggal cetak surat', tglCetak, { wajib: true, hint: 'Terhubung ke {{TANGGAL_CETAK}} pada template surat (default hari ini, dapat diubah).' })
  );

const langsung = h('input', { type: 'checkbox', id: 'lgs', checked: isEdit && editData.statusPeminjaman === 'Sudah Diambil' });
  const simpan = h('button', { class: 'btn primary', type: 'button' }, icon('check', 16), isEdit ? 'Simpan Perubahan' : 'Simpan');
const d = bukaDialog({
    judul: isEdit ? 'Edit Peminjaman (' + editData.kode + ')' : 'Tambah Peminjaman Manual',
    sub: isEdit ? 'Perbarui data peminjaman barang BMN' : 'Catat peminjaman atas nama pegawai',
    drawer: true, lebar: 'xl',
    isi: h('div', { class: 'stack' }, blokPilihPegawai, form.el, blokTglCetak, h('label', { class: 'row', for: 'lgs', style: { cursor: 'pointer' } }, langsung, 'Barang langsung diserahkan (status Sudah Diambil)')),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan]
  });
  d.el.style.width = 'min(760px,100%)';
  kunciKlikLuarDialog(d);

  // Pastikan seluruh input form & combobox status langsung terisi saat mode Edit
  if (isEdit) {
    const isiInput = function (sel, val) {
      const el = form.el.querySelector(sel);
      if (el && val !== undefined && val !== null) {
        el.value = val;
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      }
    };
    isiInput('[name="nama"]', editData.nama);
    const rawSt = String(editData.status || 'NIP').trim().toUpperCase();
    selStatus.value = rawSt.indexOf('PPPK') > -1 ? 'NIPPPK' : (rawSt === 'ID' ? 'ID' : 'NIP');
    isiInput('[name="nomorInduk"]', editData.nomorInduk);
    isiInput('[name="jabatan"]', editData.jabatan);
    isiInput('[name="unit"], [name="unitKerja"]', editData.unitKerja);
    isiInput('[name="tujuan"]', editData.tujuan);
    isiInput('[name="tglPeminjam"]', editData.tglPeminjam);
    isiInput('[name="rencanaKembali"]', editData.rencanaKembali);

    const pegCocok = pegawai.filter(function (p) {
      const namaSama = String(p.nama || '').trim() === String(editData.nama || '').trim();
      const nipPeg = String(p.nip || p.nomorInduk || '').replace(/\s+/g, '');
      const nipEdit = String(editData.nomorInduk || '').replace(/\s+/g, '');
      return nipPeg && nipEdit ? (namaSama && nipPeg === nipEdit) : namaSama;
    })[0];
    if (pegCocok) selPegawai.value = String(pegCocok.id);
  }

simpan.addEventListener('click', async function () {
    if (elUnitAsli && selUnitAktif && elUnitAsli !== selUnitAktif) {
      elUnitAsli.value = selUnitAktif.value;
    }
    const err = form.validasi();
    if (err) { toast(err, 'err'); return; }
    const payload = Object.assign(form.ambil(), {
      tglCetak: tglCetak.value,
      unitKerja: selUnitAktif ? selUnitAktif.value : '',
      status: selStatus.value,
      langsungDiambil: langsung.checked
    });
    if (isEdit) payload.kode = editData.kode;

    const aksiApi = isEdit ? 'peminjaman.ubah' : 'peminjaman.tambah';
    const pesanOk = isEdit ? 'Perubahan peminjaman berhasil disimpan.' : '';

    const r = await jalankan(simpan, function () { return api(aksiApi, payload); }, pesanOk);
    if (r && r !== true) {
      d.tutup();
      if (isEdit) {
        segarkanDiamDiam();
        if (langsung.checked) pratinjauDokumen('peminjaman', editData.kode);
      } else {
        const dd = bukaDialog({
          judul: 'Peminjaman Tersimpan',
          isi: h('div', { class: 'stack' },
            h('div', { class: 'alert a-warn' }, icon('alert'), h('div', null, 'Berikan kode berikut kepada pegawai. Pascode hanya tampil sekali ini.')),
            h('div', { class: 'grid g2' },
              h('div', { class: 'codebox' }, h('div', { class: 'eyebrow' }, 'Kode pengajuan'), h('div', { class: 'val' }, r.kode)),
              h('div', { class: 'codebox' }, h('div', { class: 'eyebrow' }, 'Pascode'), h('div', { class: 'val' }, r.pascode))
            )
          ),
          aksi: [h('button', { class: 'btn primary', type: 'button', onclick: function () { dd.tutup(); } }, 'Selesai')],
          onTutup: AdminRender
        });
        if (langsung.checked) pratinjauDokumen('peminjaman', r.kode);
      }
    }
  });
}

// ============================================================
// PEMINDAHAN
// ============================================================
async function HalPemindahan(konten) {
  let data;
  try { data = await api('pemindahan.list', { semua: true }); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const tahunList = Array.from(new Set(data.map(function (g) { return String(g.tglPindah || '').slice(0, 4); }).filter(function (y) { return /^\d{4}$/.test(y); }))).sort().reverse();
  const tabel = TabelData({
    kosong: 'Belum ada transaksi pemindahan pada periode ini.', cariPh: 'Cari kode, pihak, merk, NUP, atau barang…',
    cari: function (g) { return g.kode + ' ' + g.nama1 + ' ' + g.nama2 + ' ' + g.items.map(function (i) { return i.namaBarang + ' ' + (i.merkTipe || i.merk || '') + ' ' + (i.nup || '') + ' ' + i.lokasiPindah; }).join(' '); },
    filter: [
      { kunci: 't', label: 'Semua tahun', opsi: tahunList, cocok: function (g, v) { return String(g.tglPindah || '').slice(0, 4) === v; } }
    ],    kolom: [
      { judul: 'Kode', kelas: 'code', render: function (g) {
          return h('span', { style: { whiteSpace: 'nowrap' } }, g.kode);
        }
      },
      { judul: 'Tgl Pindah', render: function (g) {
          return h('span', { style: { whiteSpace: 'nowrap', fontSize: '12.5px' } }, tglPendek(g.tglPindah));
        }
      },
      { judul: 'Pihak 1 → Pihak 2', render: function (g) {
          return h('div', { style: { lineHeight: '1.35' } },
            h('div', { class: 'strong' }, g.nama1),
            h('div', { class: 'small muted' }, '→ ' + g.nama2)
          );
        }
      },
      { judul: 'Lokasi', render: function (g) {
          const tujuanUnik = Array.from(new Set(g.items.map(function (i) { return i.lokasiPindah; }).filter(Boolean)));
          const teksTujuan = tujuanUnik.length > 1
            ? tujuanUnik[0] + ' (+' + (tujuanUnik.length - 1) + ' lokasi lainnya)'
            : (tujuanUnik[0] || '—');
          return h('div', { style: { lineHeight: '1.35' } },
            h('div', { class: 'small muted' }, (g.items[0].lokasiAsal || '—') + (g.items.length > 1 ? ' (dst.)' : '')),
            h('div', { class: 'strong', style: { fontSize: '12.5px' } }, '→ ' + teksTujuan)
          );
        }
      },
      { judul: 'Barang, Merk & NUP', render: function (g) {
          const daftar = urutkanBarangBMN(g.items || []);
          const tampil = daftar.slice(0, 2);
          const sisa = daftar.length - tampil.length;
          return h('div', { class: 'stack', style: { gap: '4px' } },
            tampil.map(function (i) {
              const infoMerk = i.merkTipe || i.merk || '—';
              const infoNup = i.nup ? 'NUP: ' + i.nup : '';
              const subDetail = [infoMerk, infoNup].filter(Boolean).join(' · ');
              return h('div', { style: { lineHeight: '1.3' } },
                h('div', { class: 'strong', style: { fontSize: '13px' } }, i.namaBarang),
                h('div', { class: 'small muted' }, subDetail)
              );
            }),
            sisa > 0
              ? h('div', {
                  class: 'small strong',
                  style: { color: 'var(--teal)', cursor: 'pointer' },
                  title: 'Klik untuk melihat seluruh ' + daftar.length + ' barang',
                  onclick: function () { DetailPemindahan(g); }
                }, '+' + sisa + ' barang lainnya (' + daftar.length + ' unit)')
              : null
          );
        }
      },
      { judul: 'Aksi', kelas: 'right', render: function (g) {
          const adaScan = !!(g.arsip && g.arsip.length);

          const wrap = h('div', { style: { position: 'relative', display: 'inline-block' } });
          const menu = h('div', {
            className: 'menu-titik-bmn',
            style: {
              display: 'none',
              position: 'absolute',
              right: '0',
              top: 'calc(100% + 4px)',
              minWidth: '175px',
              background: '#fff',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              boxShadow: '0 10px 25px rgba(15,23,42,.12)',
              padding: '6px',
              zIndex: '50',
              textAlign: 'left'
            }
          });

          const buatItem = function (ik, teks, fn, opsiItem) {
            opsiItem = opsiItem || {};
            return h('button', {
              type: 'button',
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '7px 10px',
                border: 'none',
                background: 'transparent',
                borderRadius: '7px',
                fontSize: '13px',
                cursor: 'pointer',
                color: opsiItem.bahaya ? '#dc2626' : (opsiItem.warna || 'var(--text)')
              },
              onmouseenter: function (e) { e.currentTarget.style.background = 'var(--subtle)'; },
              onmouseleave: function (e) { e.currentTarget.style.background = 'transparent'; },
              onclick: function (e) {
                e.stopPropagation();
                menu.style.display = 'none';
                fn();
              }
            }, icon(ik, 15), h('span', null, teks));
          };

          menu.appendChild(buatItem(
            'edit',
            'Ubah Pemindahan',
            function () { FormPemindahan(g); }
          ));

          if (adaScan) {
            menu.appendChild(buatItem(
              'file',
              'Lihat Scan PDF',
              function () { bukaArsipTabBaru(g.arsip[0]); },
              { warna: 'var(--teal)' }
            ));
          }

          menu.appendChild(h('div', { style: { height: '1px', background: 'var(--border)', margin: '4px 0' } }));
          menu.appendChild(buatItem(
            'trash',
            'Hapus Transaksi',
            function () { HapusCepat('pemindahan.hapus', g.kode); },
            { bahaya: true }
          ));

          const btnTitik = h('button', {
            class: 'btn icon',
            type: 'button',
            title: 'Menu lainnya (Ubah, Scan, Hapus)',
            'aria-label': 'Menu lainnya',
            style: { fontWeight: '700', fontSize: '16px', lineHeight: '1' },
            onclick: function (e) {
              e.stopPropagation();
              const terbuka = menu.style.display === 'block';
              document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
              menu.style.display = terbuka ? 'none' : 'block';
            }
          }, '⋮');

          if (!window._bmnTutupMenuTitik) {
            window._bmnTutupMenuTitik = true;
            document.addEventListener('click', function () {
              document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
            });
          }

          wrap.appendChild(btnTitik);
          wrap.appendChild(menu);

          return h('div', { class: 'acts', style: { justifyContent: 'flex-end', gap: '4px', flexWrap: 'nowrap' } },
            iconAksi('eye', 'Detail', function () { DetailPemindahan(g); }),
            iconAksi('printer', 'Preview & Cetak berita acara', function () { pratinjauDokumen('pemindahan', g.kode); }),
            wrap
          );
        }
      }]
  });
  tabel.set(data);
  const wadahKpiPindah = h('div');
  function renderKpiPindah() {
    pasang(wadahKpiPindah, h('div', { class: 'kpis' },
      mini('swap', data.length, 'Transaksi pemindahan'),
      mini('box', data.reduce(function (a, g) { return a + g.items.length; }, 0), 'Barang dipindahkan')
    ));
  }
  renderKpiPindah();

  window._bmnSegarkanAktif = async function () {
    try {
      const baru = await api('pemindahan.list', { semua: true });
      data.splice(0, data.length, ...baru);
      renderKpiPindah();
      tabel.set(data, true);
    } catch (e) { /* abaikan */ }
  };

 pasang(konten,
    kepalaHalaman('Pemindahan Barang BMN', 'Pencatatan perpindahan barang antar ruangan atau antar gedung, lengkap dengan berita acara. Menampilkan seluruh riwayat.', [h('button', { class: 'btn light', type: 'button', onclick: function () { ModalLaporan('pemindahan'); } }, icon('printer', 16), 'Cetak Laporan'),
      h('button', { class: 'btn primary', type: 'button', onclick: function () { FormPemindahan(); } }, icon('plus', 16), 'Tambah Pemindahan')]),
    wadahKpiPindah,
    kartuTabel(tabel, 'Daftar Pemindahan', 'Setelah tersimpan, lokasi barang di Data Barang BMN ikut diperbarui otomatis'));
}

function DetailPemindahan(g) {
  const wadahArsip = h('div');
  function renderArsipList(daftar) {
    if (!daftar || !daftar.length) {
      pasang(wadahArsip);
      return;
    }
    pasang(wadahArsip,
      h('div', null,
        h('div', { class: 'lbl mb' }, 'Arsip Scan Surat Bertanda Tangan (' + daftar.length + ' berkas)'),
        h('div', { class: 'stack gap-sm' }, daftar.map(function (a) {
          return h('div', {
            class: 'itemrow',
            style: { cursor: 'pointer', borderColor: 'var(--teal)' },
            title: 'Klik untuk membuka file di tab baru',
            onclick: function () { bukaArsipTabBaru(a); }
          },
            icon('file'),
            h('div', { class: 'grow' },
              h('div', { class: 'nm', style: { color: 'var(--teal)', textDecoration: 'underline' } }, a.namaFile),
              h('div', { class: 'meta' }, 'Diunggah: ' + (a.tglUnggah || '—') + (a.oleh ? ' · oleh ' + a.oleh : ''))
            ),
            h('span', { class: 'badge b-teal' }, 'Buka PDF ↗')
          );
        }))
      )
    );
  }

  renderArsipList(g.arsip || []);
  api('arsip.list', { jenis: 'pemindahan' }).then(function (semua) {
    const cocok = (semua || []).filter(function (x) { return String(x.kodeTransaksi || '').trim() === String(g.kode || '').trim(); });
    g.arsip = cocok;
    renderArsipList(cocok);
  }).catch(function () {});

  // Susun 2 sisi sejajar: Kiri = Pihak 1 (Menyerahkan), Kanan = Pihak 2 (Menerima)
  const kolomPihak1 = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Pihak 1 (Yang Menyerahkan)'),
    kv([
      ['Nama', g.nama1],
      [g.status1 || 'NIP', g.nomorInduk1, true],
      ['Jabatan', g.jabatan1],
      ['Unit kerja', g.unit1]
    ])
  );

  const kolomPihak2 = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Pihak 2 (Yang Menerima)'),
    kv([
      ['Nama', g.nama2],
      [g.status2 || 'NIP', g.nomorInduk2, true],
      ['Jabatan', g.jabatan2],
      ['Unit kerja', g.unit2]
    ])
  );

  const blokKeterangan = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    kv([
      ['Tanggal pemindahan', tglPanjang(g.tglPindah)],
      ['Tanggal cetak surat', g.tglCetak ? tglPanjang(g.tglCetak) : tglPanjang(hariIniISO())],
      g.keterangan ? ['Keterangan', g.keterangan] : null
    ].filter(Boolean))
  );
  const kontenDuaSisi = h('div', { class: 'stack' },
    h('div', { class: 'grid g2' }, kolomPihak1, kolomPihak2),
    blokKeterangan
  );

  const d = DetailTransaksi({
    jenis: 'pemindahan',
    kode: g.kode,
    sembunyiHapus: true,
    sembunyiInfoLembar: true,
    judul: 'Detail Pemindahan',
    sub: 'Berita acara pemindahan barang',
    badges: [badge(tglPendek(g.tglPindah), 'b-gray')],
    jumlah: g.items.length,
    aksi: [],
    kontenAtas: kontenDuaSisi,
    items: urutkanBarangBMN(g.items).map(function (i) {
      return barisBarang(
        i.namaBarang,
        i.nup,
        i.merkTipe || i.merk,
        h('div', { style: { textAlign: 'right', fontSize: '12px', lineHeight: '1.5' } },
          h('div', { class: 'muted' }, 'Asal: ', h('span', { style: { color: 'var(--text)' } }, i.lokasiAsal || '—')),
          h('div', { style: { color: 'var(--teal)', fontWeight: '600' } }, 'Tujuan: ' + (i.lokasiPindah || '—'))
        )
      );
    }),
    tambahan: wadahArsip
  });
}
async function FormPemindahan(editData) {
  const isEdit = !!(editData && editData.kode);
  let m;
  try { 
    m = await denganLayar('Memuat data ruangan & barang...', async function() {
      const r = await Promise.all([muatMaster('DaftarPegawai'), muatMaster('Unit'), muatMaster('Gedung'), muatMaster('Ruang'), muatBarangOperator()]); 
      return { pegawai: r[0], unit: r[1].map(function (u) { return u.nama; }), gedung: r[2], ruang: r[3], barang: r[4] };
    });
  } catch (e) { 
    toast(e.message, 'err'); 
    return; 
  }

  const tgl = fInput('tglPindah', { type: 'date', value: isEdit ? editData.tglPindah : hariIniISO() });
  const tglCetak = fInput('tglCetak', { type: 'date', value: (isEdit && editData.tglCetak) ? editData.tglCetak : hariIniISO() });
  const p1 = BlokPegawai({ pegawai: m.pegawai, unit: m.unit, tampilUnit: true });
  const p2 = BlokPegawai({ pegawai: m.pegawai, unit: m.unit, tampilUnit: true });

  // Kunci field Nama, Status, Nomor Induk, dan Jabatan menjadi read-only (wajib via pilihan pegawai)
  const kunciIdentitasPegawai = function (blok) {
    ['[name="nama"]', '[name="status"]', '[name="nomorInduk"]', '[name="jabatan"]'].forEach(function (sel) {
      const el = blok.el.querySelector(sel);
      if (!el) return;
      if (el.tagName === 'SELECT') {
        el.disabled = true;
      } else {
        el.readOnly = true;
      }
      el.style.background = 'var(--subtle)';
      el.style.cursor = 'not-allowed';
    });
  };
  kunciIdentitasPegawai(p1);
  kunciIdentitasPegawai(p2);

  // Helper isi otomatis Pihak 1 & Pihak 2 saat mode Edit
  const isiBlokPegawai = function (blok, nama, status, nomorInduk, jabatan, unit) {
    const elSelPeg = blok.el.querySelector('select:not([name="status"]):not([name="unit"])');
    const elNama = blok.el.querySelector('[name="nama"]');
    const elStatus = blok.el.querySelector('[name="status"]');
    const elNip = blok.el.querySelector('[name="nomorInduk"]');
    const elJab = blok.el.querySelector('[name="jabatan"]');
    const elUnit = blok.el.querySelector('[name="unit"]');

    if (elSelPeg) {
      const cocok = m.pegawai.filter(function (p) {
        const namaSama = String(p.nama || '').trim() === String(nama || '').trim();
        const nipPeg = String(p.nip || p.nomorInduk || '').replace(/\s+/g, '');
        const nipEdit = String(nomorInduk || '').replace(/\s+/g, '');
        return nipPeg && nipEdit ? (namaSama && nipPeg === nipEdit) : namaSama;
      })[0];
      if (cocok) elSelPeg.value = String(cocok.id);
    }
    if (elNama) elNama.value = nama || '';
    if (elStatus) elStatus.value = status || 'NIP';
    if (elNip) elNip.value = nomorInduk || '';
    if (elJab) elJab.value = jabatan || '';
    if (elUnit) elUnit.value = unit || '';
    kunciIdentitasPegawai(blok);
  };

  if (isEdit) {
    isiBlokPegawai(p1, editData.nama1, editData.status1, editData.nomorInduk1, editData.jabatan1, editData.unit1);
    isiBlokPegawai(p2, editData.nama2, editData.status2, editData.nomorInduk2, editData.jabatan2, editData.unit2);
  }

  // Peta item lama berdasarkan barangId agar lokasi asal & tujuan sebelumnya langsung terisi saat Edit
  const petaLama = {};
  const izinIds = [];
  if (isEdit && Array.isArray(editData.items)) {
    editData.items.forEach(function (it) {
      petaLama[String(it.barangId)] = it;
      izinIds.push(String(it.barangId));
    });
  }

  // Pemilih barang bergaya Peminjaman / Penggunaan (Cari & Tambah ke daftar terpilih + Gedung & Ruang Tujuan per barang)
  const pilih = (function () {
    const terpilihMap = {};

    function buatEntryBarang(b) {
      const itemLama = petaLama[String(b.id)];
      const lokasiAwal = itemLama
        ? (itemLama.lokasiAsal || 'Belum diatur')
        : ([b.lokasiGedung, b.lokasiRuang].filter(Boolean).join(' / ') || 'Belum diatur');

      const selRuang = h('select', { class: 'input', 'aria-label': 'Ruang tujuan ' + b.namaBarang },
        h('option', { value: '' }, 'Pilih ruang (opsional)')
      );
      const isiOpsiRuang = function (namaGedung) {
        kosongkan(selRuang);
        selRuang.appendChild(h('option', { value: '' }, 'Pilih ruang (opsional)'));
        m.ruang.filter(function (r) { return r.namaGedung === namaGedung; }).forEach(function (r) {
          selRuang.appendChild(h('option', { value: r.namaRuangan }, r.namaRuangan));
        });
      };

      const selGedung = h('select', {
        class: 'input',
        'aria-label': 'Gedung tujuan ' + b.namaBarang,
        onchange: function () { isiOpsiRuang(selGedung.value); }
      },
        h('option', { value: '' }, 'Pilih gedung tujuan *'),
        m.gedung.map(function (g) { return h('option', { value: g.nama }, g.nama); })
      );

      if (itemLama && itemLama.lokasiPindah) {
        const bagian = String(itemLama.lokasiPindah).split(' / ');
        const gedLama = bagian[0] || '';
        const rngLama = bagian[1] || '';
        if (gedLama) {
          selGedung.value = gedLama;
          isiOpsiRuang(gedLama);
          if (rngLama) selRuang.value = rngLama;
        }
      }

      return {
        barang: b,
        lokasiAwal: lokasiAwal,
        selGedung: selGedung,
        selRuang: selRuang
      };
    }

    izinIds.forEach(function (id) {
      const b = m.barang.filter(function (x) { return String(x.id) === id; })[0];
      if (b) terpilihMap[id] = buatEntryBarang(b);
    });

    const inputCari = h('input', {
      class: 'input',
      type: 'search',
      placeholder: 'Ketik nama barang, merk, kode barang, atau NUP untuk menambahkan…',
      'aria-label': 'Cari aset BMN'
    });
    const hasilCari = h('div', {
      class: 'stack gap-sm',
      style: {
        maxHeight: '220px',
        overflowY: 'auto',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        padding: '8px',
        background: '#fff'
      }
    });
    const wadahTerpilih = h('div', { class: 'stack gap-sm' });
    const labelTerpilih = h('div', { class: 'lbl' });

    function cekStatusBlok(b) {
      if (b.dipakai) return 'Sedang digunakan pegawai';
      if (b.dipinjam) return 'Sedang dipinjam / dipesan';
      return '';
    }

    function urutkanKeysPindah() {
      return Object.keys(terpilihMap).sort(function (idA, idB) {
        const bA = terpilihMap[idA].barang || {};
        const bB = terpilihMap[idB].barang || {};
        const kodeA = String(bA.kodeBarang || '').trim();
        const kodeB = String(bB.kodeBarang || '').trim();
        const cmpKode = kodeA.localeCompare(kodeB, undefined, { numeric: true, sensitivity: 'base' });
        if (cmpKode !== 0) return cmpKode;
        const nupA = String(bA.nupBaru || bA.nupLama || bA.nup || '').trim();
        const nupB = String(bB.nupBaru || bB.nupLama || bB.nup || '').trim();
        return nupA.localeCompare(nupB, undefined, { numeric: true, sensitivity: 'base' });
      });
    }

    function renderTerpilih() {
      const keys = urutkanKeysPindah();
      labelTerpilih.textContent = 'Barang dialokasikan (' + keys.length + ' / 30 unit)';
      kosongkan(wadahTerpilih);

      if (!keys.length) {
        wadahTerpilih.appendChild(h('div', {
          class: 'sub',
          style: {
            padding: '14px',
            textAlign: 'center',
            border: '1px dashed var(--border)',
            borderRadius: '10px',
            background: 'var(--subtle)'
          }
        }, 'Belum ada barang dipilih. Cari dan pilih aset BMN pada kolom di atas.'));
        return;
      }

      keys.forEach(function (id) {
        const entry = terpilihMap[id];
        const b = entry.barang;
        const merk = b.merk || b.merkTipe || '';
        const nup = b.nupBaru || b.nupLama || b.nup || '';
        const meta = [merk, nup ? 'NUP: ' + nup : '', b.kodeBarang ? 'Kode: ' + b.kodeBarang : ''].filter(Boolean).join(' · ');

        const btnHapus = h('button', {
          class: 'btn icon bad',
          type: 'button',
          title: 'Hapus dari daftar',
          'aria-label': 'Hapus ' + b.namaBarang,
          onclick: function () {
            delete terpilihMap[id];
            renderTerpilih();
            renderHasilCari();
          }
        }, icon('x', 15));

        wadahTerpilih.appendChild(h('div', {
          class: 'itemrow',
          style: { flexWrap: 'wrap', background: 'var(--subtle)', borderColor: 'var(--teal)' }
        },
          icon('laptop'),
          h('div', { class: 'grow' },
            h('div', { class: 'nm' }, b.namaBarang),
            h('div', { class: 'meta' }, meta || '—')
          ),
          btnHapus,
          h('div', {
            style: {
              flexBasis: '100%',
              marginTop: '6px',
              paddingTop: '8px',
              borderTop: '1px dashed var(--border)'
            }
          },
            h('div', { class: 'small mb', style: { color: 'var(--muted)' } },
              'Lokasi awal: ', h('strong', { style: { color: 'var(--text)' } }, entry.lokasiAwal)
            ),
            h('div', { class: 'grid g2' },
              fField('Gedung Tujuan', entry.selGedung, { wajib: true }),
              fField('Ruang Tujuan', entry.selRuang)
            )
          )
        ));
      });
    }

    function renderHasilCari() {
      const q = inputCari.value.toLowerCase().trim();
      kosongkan(hasilCari);

      const cocok = m.barang.filter(function (b) {
        if (!q) return true;
        const teks = [b.namaBarang, b.merk, b.merkTipe, b.nupBaru, b.nupLama, b.nup, b.kodeBarang].join(' ').toLowerCase();
        return teks.indexOf(q) > -1;
      }).slice(0, 30);

      if (!cocok.length) {
        hasilCari.appendChild(h('div', { class: 'sub', style: { padding: '8px', textAlign: 'center' } }, 'Barang tidak ditemukan.'));
        return;
      }

      cocok.forEach(function (b) {
        const id = String(b.id);
        const sudahAda = !!terpilihMap[id];
        const alasan = izinIds.indexOf(id) > -1 ? '' : cekStatusBlok(b);
        const merk = b.merk || b.merkTipe || '';
        const nup = b.nupBaru || b.nupLama || b.nup || '';
        const meta = [merk, nup ? 'NUP: ' + nup : ''].filter(Boolean).join(' · ');

        const kanan = sudahAda
          ? badge('Terpilih', 'b-teal')
          : (alasan
              ? badge(alasan, 'b-gray')
              : h('button', {
                  class: 'btn sm outline',
                  type: 'button',
                  onclick: function () {
                    if (Object.keys(terpilihMap).length >= 30) {
                      toast('Maksimal 30 barang per transaksi pemindahan.', 'err');
                      return;
                    }
                    terpilihMap[id] = buatEntryBarang(b);
                    renderTerpilih();
                    renderHasilCari();
                  }
                }, icon('plus', 14), 'Pilih'));

        hasilCari.appendChild(h('div', {
          class: 'row between',
          style: {
            padding: '7px 10px',
            borderRadius: '8px',
            background: sudahAda ? 'var(--subtle)' : 'transparent',
            opacity: alasan ? '0.55' : '1',
            gap: '8px'
          }
        },
          h('div', { class: 'grow', style: { minWidth: 0 } },
            h('div', { class: 'strong', style: { fontSize: '13px' } }, b.namaBarang),
            h('div', { class: 'small muted' }, meta || '—')
          ),
          kanan
        ));
      });
    }

    inputCari.addEventListener('input', renderHasilCari);
    renderTerpilih();
    renderHasilCari();

    return {
      el: h('div', { class: 'stack gap-sm' },
        inputCari,
        hasilCari,
        labelTerpilih,
        wadahTerpilih
      ),
      ambil: function () {
        return urutkanKeysPindah().map(function (id) {
          const entry = terpilihMap[id];
          return {
            barangId: id,
            namaBarang: entry.barang.namaBarang,
            gedung: entry.selGedung.value,
            ruang: entry.selRuang.value
          };
        });
      }
    };
  })();

  const ket = fArea('keterangan', {
    ph: 'Alasan atau catatan pemindahan',
    value: isEdit ? (editData.keterangan || '') : ''
  });
  const simpan = h('button', { class: 'btn outline', type: 'button' }, isEdit ? 'Simpan Perubahan' : 'Simpan');
  const cetak = h('button', { class: 'btn primary', type: 'button' }, icon('printer', 16), isEdit ? 'Simpan & Cetak Berita Acara' : 'Simpan & Cetak Berita Acara');

  const d = bukaDialog({
    judul: isEdit ? 'Edit Pemindahan Barang (' + editData.kode + ')' : 'Tambah Pemindahan Barang',
    sub: 'Berita acara pemindahan (lokasi tujuan dapat diatur per barang)',
    drawer: true,
    lebar: 'xl',
    isi: h('div', { class: 'stack' },
      h('div', { class: 'grid g2' },
        fField('Tanggal pemindahan', tgl, { wajib: true }),
        fField('Tanggal cetak surat', tglCetak, { wajib: true, hint: 'Terhubung ke {{TANGGAL_CETAK}} pada template surat' })
      ),
      h('div', null, h('h3', { class: 'mb' }, 'Pihak 1 (yang menyerahkan)'), p1.el),
      h('div', null, h('h3', { class: 'mb' }, 'Pihak 2 (yang menerima)'), p2.el),
      h('div', null, h('h3', { class: 'mb' }, 'Barang yang dipindahkan & lokasi tujuan'), pilih.el),
      fField('Keterangan', ket)
    ),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan, cetak]
  });
  d.el.style.width = 'min(760px, 100%)';
  kunciKlikLuarDialog(d);

  async function kirim(btn, sambil) {
    const items = pilih.ambil();
    if (!items.length) { toast('Pilih minimal satu barang.', 'err'); return; }
    const belumGedung = items.filter(function (x) { return !x.gedung; })[0];
    if (belumGedung) {
      toast('Pilih Gedung Tujuan untuk barang: ' + belumGedung.namaBarang, 'err');
      return;
    }
    const payload = {
      tglPindah: tgl.value,
      tglCetak: tglCetak.value,
      pihak1: p1.ambil(),
      pihak2: p2.ambil(),
      items: items.map(function (x) {
        return { barangId: x.barangId, gedung: x.gedung, ruang: x.ruang };
      }),
      keterangan: ket.value
    };
    if (isEdit) payload.kode = editData.kode;

    const aksiApi = isEdit ? 'pemindahan.ubah' : 'pemindahan.simpan';
    const pesanOk = isEdit ? 'Perubahan pemindahan disimpan.' : 'Pemindahan tersimpan.';

    const r = await jalankan(btn, function () { return api(aksiApi, payload); }, pesanOk);
    if (r && r !== true) { d.tutup(); segarkanDiamDiam(); if (sambil) pratinjauDokumen('pemindahan', r.kode); }
  }
  simpan.addEventListener('click', function () { kirim(simpan, false); });
  cetak.addEventListener('click', function () { kirim(cetak, true); });
}

// ============================================================
// PENGEMBALIAN
// ============================================================
async function HalPengembalian(konten) {
  let data;
  try { data = await api('pengembalian.list', { semua: true }); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const tahunList = Array.from(new Set(data.map(function (g) { return String(g.tglPengembalian || '').slice(0, 4); }).filter(function (y) { return /^\d{4}$/.test(y); }))).sort().reverse();
  const tabel = TabelData({
    kosong: 'Belum ada transaksi pengembalian pada periode ini.', cariPh: 'Cari kode, nama, merk, NUP, atau barang…',
    cari: function (g) {
      return g.kode + ' ' + g.nama + ' ' + (g.nomorInduk || '') + ' ' + g.refKode + ' ' + g.items.map(function (i) { return i.namaBarang + ' ' + (i.merk || '') + ' ' + (i.nup || ''); }).join(' ');
    },
    filter: [
      { kunci: 't', label: 'Semua tahun', opsi: tahunList, cocok: function (g, v) { return String(g.tglPengembalian || '').slice(0, 4) === v; } },
      { kunci: 's', label: 'Semua sumber', opsi: ['Peminjaman', 'Penggunaan', 'BAST / Lainnya'], cocok: function (g, v) { return g.sumber === v; } }
    ],
    kolom: [
      { judul: 'Kode', kelas: 'code', render: function (g) {
          return h('span', { style: { whiteSpace: 'nowrap' } }, g.kode);
        }
      },
      { judul: 'Tgl', render: function (g) {
          return h('span', { style: { whiteSpace: 'nowrap', fontSize: '12.5px' } }, tglPendek(g.tglPengembalian));
        }
      },
      { judul: 'Pengembali', render: function (g) {
          return h('div', { style: { lineHeight: '1.35' } },
            h('div', { class: 'strong' }, g.nama),
            h('div', { class: 'small mono muted' }, g.nomorInduk || '—')
          );
        }
      },
      { judul: 'Barang, Merk & NUP', render: function (g) {
          const daftar = urutkanBarangBMN(g.items || []);
          const tampil = daftar.slice(0, 2);
          const sisa = daftar.length - tampil.length;
          return h('div', { class: 'stack', style: { gap: '4px' } },
            tampil.map(function (i) {
              const infoMerk = i.merk || '—';
              const infoNup = i.nup ? 'NUP: ' + i.nup : '';
              const subDetail = [infoMerk, infoNup].filter(Boolean).join(' · ');
              return h('div', { style: { lineHeight: '1.3' } },
                h('div', { class: 'strong', style: { fontSize: '13px' } }, i.namaBarang),
                h('div', { class: 'small muted' }, subDetail)
              );
            }),
            sisa > 0
              ? h('div', {
                  class: 'small strong',
                  style: { color: 'var(--teal)', cursor: 'pointer' },
                  title: 'Klik untuk melihat seluruh ' + daftar.length + ' barang',
                  onclick: function () { DetailPengembalian(g); }
                }, '+' + sisa + ' barang lainnya (' + daftar.length + ' unit)')
              : null
          );
        }
      },
      { judul: 'Sumber', render: function (g) {
          const bClass = g.sumber === 'Penggunaan' ? 'b-indigo' : (g.sumber === 'BAST / Lainnya' ? 'b-teal' : 'b-blue');
          return h('div', { style: { whiteSpace: 'nowrap' } },
            badge(g.sumber, bClass),
            g.sumber !== 'BAST / Lainnya' ? h('div', { class: 'small code mt-sm' }, g.refKode) : null
          );
        }
      },
      { judul: 'Kondisi', render: function (g) {
          return h('div', { class: 'row wrap', style: { gap: '4px' } }, g.items.map(function (i) { return badge(i.kondisi); }));
        }
      },
      { judul: 'Aksi', kelas: 'right', render: function (g) {
          const adaScan = !!(g.arsip && g.arsip.length);

          const wrap = h('div', { style: { position: 'relative', display: 'inline-block' } });
          const menu = h('div', {
            className: 'menu-titik-bmn',
            style: {
              display: 'none',
              position: 'absolute',
              right: '0',
              top: 'calc(100% + 4px)',
              minWidth: '175px',
              background: '#fff',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              boxShadow: '0 10px 25px rgba(15,23,42,.12)',
              padding: '6px',
              zIndex: '50',
              textAlign: 'left'
            }
          });

          const buatItem = function (ik, teks, fn, opsiItem) {
            opsiItem = opsiItem || {};
            return h('button', {
              type: 'button',
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '7px 10px',
                border: 'none',
                background: 'transparent',
                borderRadius: '7px',
                fontSize: '13px',
                cursor: 'pointer',
                color: opsiItem.bahaya ? '#dc2626' : (opsiItem.warna || 'var(--text)')
              },
              onmouseenter: function (e) { e.currentTarget.style.background = 'var(--subtle)'; },
              onmouseleave: function (e) { e.currentTarget.style.background = 'transparent'; },
              onclick: function (e) {
                e.stopPropagation();
                menu.style.display = 'none';
                fn();
              }
            }, icon(ik, 15), h('span', null, teks));
          };

          menu.appendChild(buatItem(
            'edit',
            'Ubah Pengembalian',
            function () { FormPengembalian({ editData: g }); }
          ));

          if (adaScan) {
            menu.appendChild(buatItem(
              'file',
              'Lihat Scan PDF',
              function () { bukaArsipTabBaru(g.arsip[0]); },
              { warna: 'var(--teal)' }
            ));
          }

          menu.appendChild(h('div', { style: { height: '1px', background: 'var(--border)', margin: '4px 0' } }));
          menu.appendChild(buatItem(
            'trash',
            'Hapus Transaksi',
            function () { HapusCepat('pengembalian.hapus', g.kode); },
            { bahaya: true }
          ));

          const btnTitik = h('button', {
            class: 'btn icon',
            type: 'button',
            title: 'Menu lainnya (Ubah, Scan, Hapus)',
            'aria-label': 'Menu lainnya',
            style: { fontWeight: '700', fontSize: '16px', lineHeight: '1' },
            onclick: function (e) {
              e.stopPropagation();
              const terbuka = menu.style.display === 'block';
              document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
              menu.style.display = terbuka ? 'none' : 'block';
            }
          }, '⋮');

          wrap.appendChild(btnTitik);
          wrap.appendChild(menu);

          return h('div', { class: 'acts', style: { justifyContent: 'flex-end', gap: '4px', flexWrap: 'nowrap' } },
            iconAksi('eye', 'Detail', function () { DetailPengembalian(g); }),
            g.sumber !== 'Peminjaman' ? iconAksi('printer', 'Preview & Cetak berita acara', function () { pratinjauDokumen('pengembalian', g.kode); }) : null,
            wrap
          );
        }
      }]
  });
 tabel.set(data);
  const wadahKpiKembali = h('div');
  function renderKpiKembali() {
    const cnt = function (k) { return data.reduce(function (a, g) { return a + g.items.filter(function (i) { return i.kondisi === k; }).length; }, 0); };
    pasang(wadahKpiKembali, h('div', { class: 'kpis' },
      mini('checksq', data.length, 'Transaksi pengembalian'),
      mini('check', cnt('Baik'), 'Kondisi baik'),
      mini('alert', cnt('Rusak Ringan'), 'Rusak ringan'),
      mini('x', cnt('Rusak Berat'), 'Rusak berat')
    ));
  }
  renderKpiKembali();

  window._bmnSegarkanAktif = async function () {
    try {
      const baru = await api('pengembalian.list', { semua: true });
      data.splice(0, data.length, ...baru);
      renderKpiKembali();
      tabel.set(data, true);
    } catch (e) { /* abaikan */ }
  };

  pasang(konten,
    kepalaHalaman('Pengembalian Barang BMN', 'Berita acara pengembalian dari peminjaman, penggunaan jangka panjang, maupun BAST / Lainnya. Menampilkan seluruh riwayat.', [
      h('button', { class: 'btn outline', type: 'button', onclick: function () { ModalSettingPimpinan('pengembalian', 'Pengembalian BMN'); } }, icon('shield', 16), 'Setting Pimpinan'),
      h('button', { class: 'btn light', type: 'button', onclick: function () { ModalLaporan('pengembalian'); } }, icon('printer', 16), 'Cetak Laporan'),
      h('button', { class: 'btn primary', type: 'button', onclick: function () { FormPengembalian({}); } }, icon('plus', 16), 'Tambah Pengembalian')]),
    wadahKpiKembali,
    kartuTabel(tabel, 'Daftar Pengembalian'));
}

function DetailPengembalian(g) {
  const wadahArsip = h('div');
  function renderArsipList(daftar) {
    if (!daftar || !daftar.length) {
      pasang(wadahArsip);
      return;
    }
    pasang(wadahArsip,
      h('div', null,
        h('div', { class: 'lbl mb' }, 'Arsip Scan Surat Bertanda Tangan (' + daftar.length + ' berkas)'),
        h('div', { class: 'stack gap-sm' }, daftar.map(function (a) {
          return h('div', {
            class: 'itemrow',
            style: { cursor: 'pointer', background: 'var(--subtle)' },
            title: 'Klik untuk membuka file di tab baru',
            onclick: function () { bukaArsipTabBaru(a); }
          },
            icon('file'),
            h('div', { class: 'grow' },
              h('div', { class: 'nm' }, a.namaFile),
              h('div', { class: 'meta' }, 'Diunggah: ' + (a.tglUnggah || '—') + (a.oleh ? ' · oleh ' + a.oleh : ''))
            ),
            h('span', { class: 'small strong', style: { color: 'var(--teal)' } }, 'Buka PDF ↗')
          );
        }))
      )
    );
  }

  renderArsipList(g.arsip || []);
  api('arsip.list', { jenis: 'pengembalian' }).then(function (semua) {
    const cocok = (semua || []).filter(function (x) { return String(x.kodeTransaksi || '').trim() === String(g.kode || '').trim(); });
    g.arsip = cocok;
    renderArsipList(cocok);
  }).catch(function () {});

  const isBast = g.sumber === 'BAST / Lainnya';
  const kolomKiri = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, isBast ? 'Identitas Yang Mengembalikan (Pihak 2)' : 'Identitas Pengembali'),
    kv([
      ['Nama', g.nama],
      [g.status || 'NIP', g.nomorInduk, true],
      ['Jabatan', g.jabatan]
    ])
  );
  const kolomKanan = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Rincian Pengembalian'),
    kv([
      ['Tanggal kembali', tglPanjang(g.tglPengembalian)],
      g.sumber !== 'Peminjaman' ? ['Tanggal cetak surat', g.tglCetak ? tglPanjang(g.tglCetak) : tglPanjang(hariIniISO())] : null,
      ['Sumber transaksi', g.sumber],
      !isBast ? ['Kode referensi', g.refKode, true] : null,
      isBast ? ['Keterangan', g.alasan || '—'] : ['Alasan', g.alasan]
    ].filter(Boolean))
  );
  const kontenAtas = h('div', { class: 'grid g2' }, kolomKiri, kolomKanan);

  const dariPinjam = g.sumber === 'Peminjaman';
  const bClass = g.sumber === 'Penggunaan' ? 'b-indigo' : (isBast ? 'b-teal' : 'b-blue');
  DetailTransaksi({
    jenis: 'pengembalian',
    kode: g.kode,
    sembunyiHapus: true,
    sembunyiInfoLembar: true,
    sembunyiCetak: dariPinjam,
    sembunyiArsip: dariPinjam,
    judul: 'Detail Pengembalian',
    sub: 'Berita acara pengembalian barang',
    badges: [badge(g.sumber, bClass)],
    jumlah: g.items.length,
    aksi: [],
    kontenAtas: kontenAtas,
    items: urutkanBarangBMN(g.items).map(function (i) {
      const catBersih = String(i.catatan || '').replace(/\[(Asal|KondisiAwal):[^\]]*\]/g, '').trim();
      const metaBarang = [i.merk, catBersih ? 'Catatan: ' + catBersih : ''].filter(Boolean).join(' · ');
      return barisBarang(i.namaBarang, i.nup, metaBarang, badge(i.kondisi));
    }),
    tambahan: wadahArsip
  });
}

async function FormPengembalian(opsi) {
  opsi = opsi || {};
  const editData = opsi.editData || null;
  const isEdit = !!(editData && editData.kode);

  let sumber = isEdit ? editData.sumber : (opsi.sumber || 'Peminjaman'), daftar = [], terpilih = null, rows = [];
  const tgl = fInput('tglPengembalian', { type: 'date', value: isEdit ? editData.tglPengembalian : hariIniISO() });
  const tglCetak = fInput('tglCetak', { type: 'date', value: (isEdit && editData.tglCetak) ? editData.tglCetak : hariIniISO() });
  const alasan = h('select', { class: 'input', 'aria-label': 'Alasan pengembalian' }, h('option', { value: '' }, 'Pilih alasan'), ALASAN_LIST.map(function (a) { return h('option', { value: a }, a); }));
  if (isEdit && editData.alasan && editData.sumber === 'Penggunaan') alasan.value = editData.alasan;

  const tglCetakWrap = fField('Tanggal cetak surat', tglCetak, { wajib: true, hint: 'Terhubung ke {{TANGGAL_CETAK}} pada template surat' });
  const alasanWrap = fField('Alasan penutupan izin', alasan, { wajib: true });
  const wadahSumber = h('div'), wadahItem = h('div', { class: 'stack gap-sm' }), wadahIdn = h('div'), wadahBast = h('div');

  let bastState = null;

  async function initBastMode() {
    if (!bastState) {
      let pegawaiList = [], barangList = [];
      try {
        const res = await denganLayar('Memuat data pegawai & barang...', function () {
          return Promise.all([muatMaster('DaftarPegawai'), muatBarangOperator()]);
        });
        pegawaiList = res[0] || [];
        barangList = res[1] || [];
      } catch (e) {
        toast(e.message, 'err');
        return;
      }

      const kunciIdentitas = function (blok) {
        ['[name="nama"]', '[name="status"]', '[name="nomorInduk"]', '[name="jabatan"]'].forEach(function (sel) {
          const el = blok.el.querySelector(sel);
          if (!el) return;
          if (el.tagName === 'SELECT') el.disabled = true;
          else el.readOnly = true;
          el.style.background = 'var(--subtle)';
          el.style.cursor = 'not-allowed';
        });
      };

      const pengembali = BlokPegawai({ pegawai: pegawaiList, tampilUnit: false });
      kunciIdentitas(pengembali);

      if (isEdit && editData.sumber === 'BAST / Lainnya') {
        const elSel = pengembali.el.querySelector('select:not([name="status"]):not([name="unit"])');
        const elNama = pengembali.el.querySelector('[name="nama"]');
        const elStatus = pengembali.el.querySelector('[name="status"]');
        const elNip = pengembali.el.querySelector('[name="nomorInduk"]');
        const elJab = pengembali.el.querySelector('[name="jabatan"]');
        if (elSel) {
          const cocok = pegawaiList.filter(function (p) {
            const namaSama = String(p.nama || '').trim() === String(editData.nama || '').trim();
            const nipP = String(p.nip || p.nomorInduk || '').replace(/\s+/g, '');
            const nipE = String(editData.nomorInduk || '').replace(/\s+/g, '');
            return nipP && nipE ? (namaSama && nipP === nipE) : namaSama;
          })[0];
          if (cocok) elSel.value = String(cocok.id);
        }
        if (elNama) elNama.value = editData.nama || '';
        if (elStatus) elStatus.value = editData.status || 'NIP';
        if (elNip) elNip.value = editData.nomorInduk || '';
        if (elJab) elJab.value = editData.jabatan || '';
        kunciIdentitas(pengembali);
      }

      const terpilihMap = {};
      if (isEdit && editData.sumber === 'BAST / Lainnya' && Array.isArray(editData.items)) {
        editData.items.forEach(function (it) {
          const b = barangList.filter(function (x) { return String(x.id) === String(it.barangId); })[0] || {
            id: it.barangId, namaBarang: it.namaBarang, merk: it.merk, nupBaru: it.nup, kondisi: it.kondisi
          };
          terpilihMap[String(b.id)] = { barang: b, kondisi: it.kondisi || b.kondisi || 'Baik', catatan: it.catatan || '' };
        });
      }

      const inputCari = h('input', {
        class: 'input',
        type: 'search',
        placeholder: 'Ketik nama barang, merk, kode barang, atau NUP untuk menambahkan…',
        'aria-label': 'Cari aset BMN'
      });
      const hasilCari = h('div', {
        class: 'stack gap-sm',
        style: { maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '10px', padding: '8px', background: '#fff' }
      });
      const labelTerpilih = h('div', { class: 'lbl' });
      const wadahTerpilih = h('div', { class: 'stack gap-sm' });

      function urutkanKeysBast() {
        return Object.keys(terpilihMap).sort(function (idA, idB) {
          const bA = terpilihMap[idA].barang || {};
          const bB = terpilihMap[idB].barang || {};
          const kodeA = String(bA.kodeBarang || '').trim();
          const kodeB = String(bB.kodeBarang || '').trim();
          const cmpKode = kodeA.localeCompare(kodeB, undefined, { numeric: true, sensitivity: 'base' });
          if (cmpKode !== 0) return cmpKode;
          const nupA = String(bA.nupBaru || bA.nupLama || bA.nup || '').trim();
          const nupB = String(bB.nupBaru || bB.nupLama || bB.nup || '').trim();
          return nupA.localeCompare(nupB, undefined, { numeric: true, sensitivity: 'base' });
        });
      }

      function renderTerpilihBast() {
        const keys = urutkanKeysBast();
        labelTerpilih.textContent = 'Barang dikembalikan (' + keys.length + ' unit) — Kondisi dapat diubah per barang';
        kosongkan(wadahTerpilih);

        if (!keys.length) {
          wadahTerpilih.appendChild(h('div', {
            class: 'sub',
            style: { padding: '14px', textAlign: 'center', border: '1px dashed var(--border)', borderRadius: '10px', background: 'var(--subtle)' }
          }, 'Belum ada barang dipilih. Cari dan pilih aset BMN pada kolom di atas.'));
          return;
        }

        keys.forEach(function (id) {
          const entry = terpilihMap[id];
          const b = entry.barang;
          const merk = b.merk || b.merkTipe || '';
          const nup = b.nupBaru || b.nupLama || b.nup || '';
          const meta = [merk, nup ? 'NUP: ' + nup : '', b.kodeBarang ? 'Kode: ' + b.kodeBarang : ''].filter(Boolean).join(' · ');

          const selKondisi = h('select', {
            class: 'input',
            style: { width: '150px', height: '34px', fontSize: '13px' },
            'aria-label': 'Kondisi ' + b.namaBarang,
            onchange: function () { entry.kondisi = selKondisi.value; }
          }, KONDISI_LIST.map(function (k) {
            return h('option', { value: k, selected: k === entry.kondisi }, k);
          }));

          const btnHapus = h('button', {
            class: 'btn icon bad',
            type: 'button',
            title: 'Hapus dari daftar',
            onclick: function () {
              delete terpilihMap[id];
              renderTerpilihBast();
              renderHasilCariBast();
            }
          }, icon('x', 15));

          wadahTerpilih.appendChild(h('div', {
            class: 'itemrow',
            style: { flexWrap: 'wrap', background: 'var(--subtle)', borderColor: 'var(--teal)' }
          },
            icon('laptop'),
            h('div', { class: 'grow' },
              h('div', { class: 'nm' }, b.namaBarang),
              h('div', { class: 'meta' }, meta || '—')
            ),
            h('div', { class: 'row', style: { gap: '8px', flexWrap: 'nowrap' } }, selKondisi, btnHapus)
          ));
        });
      }

      function renderHasilCariBast() {
        const q = inputCari.value.toLowerCase().trim();
        kosongkan(hasilCari);
        const cocok = barangList.filter(function (b) {
          if (!q) return true;
          const teks = [b.namaBarang, b.merk, b.merkTipe, b.nupBaru, b.nupLama, b.nup, b.kodeBarang].join(' ').toLowerCase();
          return teks.indexOf(q) > -1;
        }).slice(0, 30);

        if (!cocok.length) {
          hasilCari.appendChild(h('div', { class: 'sub', style: { padding: '8px', textAlign: 'center' } }, 'Barang tidak ditemukan.'));
          return;
        }

        cocok.forEach(function (b) {
          const id = String(b.id);
          const sudahAda = !!terpilihMap[id];
          const merk = b.merk || b.merkTipe || '';
          const nup = b.nupBaru || b.nupLama || b.nup || '';
          const meta = [merk, nup ? 'NUP: ' + nup : ''].filter(Boolean).join(' · ');

          const kanan = sudahAda
            ? badge('Terpilih', 'b-teal')
            : h('button', {
                class: 'btn sm outline',
                type: 'button',
                onclick: function () {
                  terpilihMap[id] = { barang: b, kondisi: b.kondisi || 'Baik', catatan: '' };
                  renderTerpilihBast();
                  renderHasilCariBast();
                }
              }, icon('plus', 14), 'Pilih');

          hasilCari.appendChild(h('div', {
            class: 'row between',
            style: { padding: '7px 10px', borderRadius: '8px', background: sudahAda ? 'var(--subtle)' : 'transparent', gap: '8px' }
          },
            h('div', { class: 'grow', style: { minWidth: 0 } },
              h('div', { class: 'strong', style: { fontSize: '13px' } }, b.namaBarang),
              h('div', { class: 'small muted' }, meta || '—')
            ),
            kanan
          ));
        });
      }

      inputCari.addEventListener('input', renderHasilCariBast);
      renderTerpilihBast();
      renderHasilCariBast();

      const ketInput = fArea('keteranganBast', {
        ph: 'Keterangan pengembalian / nomor BAST (opsional)',
        value: (isEdit && editData.sumber === 'BAST / Lainnya') ? (editData.keterangan || editData.alasan || '') : ''
      });

      bastState = {
        pengembali: pengembali,
        terpilihMap: terpilihMap,
        ketInput: ketInput,
        el: h('div', { class: 'stack' },
          h('div', null,
            h('h3', { class: 'mb' }, 'Identitas Yang Mengembalikan (Pihak 2)'),
            pengembali.el,
            h('div', { class: 'small muted mt-sm' }, 'Pihak 1 (Penerima) pada berita acara otomatis menggunakan data pimpinan yang diatur di menu Setting Pimpinan.')
          ),
          h('div', { class: 'stack gap-sm' },
            h('h3', { class: 'mb' }, 'Pilih Barang BMN (Bisa lebih dari 1)'),
            inputCari,
            hasilCari,
            labelTerpilih,
            wadahTerpilih
          ),
          fField('Keterangan (Opsional)', ketInput)
        )
      };
    }
    pasang(wadahBast, bastState.el);
  }

  // Panel Lokasi & Unit Penyimpanan Kembali (khusus sumber Penggunaan)
  const selGedungKembali = h('select', { class: 'input', 'aria-label': 'Gedung penyimpanan kembali' },
    h('option', { value: '' }, '— Tetap / tidak diubah —')
  );
  const selRuangKembali = h('select', { class: 'input', 'aria-label': 'Ruang penyimpanan kembali' },
    h('option', { value: '' }, 'Pilih ruang (opsional)')
  );
  const selUnitKembali = h('select', { class: 'input', 'aria-label': 'Unit pengelola kembali' },
    h('option', { value: '' }, '— Tetap / tidak diubah —')
  );
  let masterRuangKembali = [];

  function isiOpsiRuangKembali(namaGedung) {
    kosongkan(selRuangKembali);
    selRuangKembali.appendChild(h('option', { value: '' }, 'Pilih ruang (opsional)'));
    masterRuangKembali.filter(function (r) { return r.namaGedung === namaGedung; }).forEach(function (r) {
      selRuangKembali.appendChild(h('option', { value: r.namaRuangan }, r.namaRuangan));
    });
  }

  selGedungKembali.addEventListener('change', function () {
    isiOpsiRuangKembali(selGedungKembali.value);
  });

  selRuangKembali.addEventListener('change', function () {
    const cocok = masterRuangKembali.filter(function (r) {
      return r.namaGedung === selGedungKembali.value && r.namaRuangan === selRuangKembali.value;
    })[0];
    if (cocok && cocok.unit) {
      selUnitKembali.value = cocok.unit;
    }
  });

  Promise.all([muatMaster('Gedung'), muatMaster('Ruang'), muatMaster('Unit')]).then(function (resM) {
    (resM[0] || []).forEach(function (g) {
      selGedungKembali.appendChild(h('option', { value: g.nama }, g.nama));
    });
    masterRuangKembali = resM[1] || [];
    (resM[2] || []).forEach(function (u) {
      selUnitKembali.appendChild(h('option', { value: u.nama }, u.nama));
    });
  }).catch(function () {});

  const panelLokasiKembali = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Pembaruan Lokasi & Unit di Master Data Barang (Opsional)'),
    h('div', { class: 'grid g2' },
      fField('Gedung Penyimpanan Baru', selGedungKembali),
      fField('Ruang Penyimpanan Baru', selRuangKembali)
    ),
    fField('Unit Pengelola Baru', selUnitKembali, {
      hint: 'Otomatis terisi sesuai unit ruangan jika tersedia di Data Master Ruang. Kosongkan jika lokasi/unit tidak berubah.'
    })
  );

  const simpan = h('button', { class: 'btn outline', type: 'button' }, isEdit ? 'Simpan Perubahan' : 'Simpan');
  const cetak = h('button', { class: 'btn primary', type: 'button' }, icon('printer', 16), isEdit ? 'Simpan & Cetak Berita Acara' : 'Simpan & Cetak Berita Acara');

  function aturTombolAksi() {
    const dariPinjam = sumber === 'Peminjaman';
    const dariGuna = sumber === 'Penggunaan';
    cetak.classList.toggle('hide', dariPinjam);
    simpan.className = dariPinjam ? 'btn primary' : 'btn outline';
    panelLokasiKembali.classList.toggle('hide', !dariGuna);
    tglCetakWrap.classList.toggle('hide', dariPinjam);
    alasanWrap.classList.toggle('hide', !dariGuna);
  }
  aturTombolAksi();

  async function muatSumber() {
    aturTombolAksi();
    if (sumber === 'BAST / Lainnya') {
      pasang(wadahSumber);
      pasang(wadahIdn);
      pasang(wadahItem);
      await initBastMode();
      return;
    }
    pasang(wadahBast);

    if (isEdit) {
      pasang(wadahSumber, fField('Transaksi sumber (terkunci saat edit)', h('input', { class: 'input', value: editData.refKode + ' (' + editData.sumber + ')', disabled: true })));

      let sisaItems = [];
      try {
        const aktifList = await api('pengembalian.sumber', { sumber: sumber });
        const cocok = aktifList.filter(function (g) { return g.kode === editData.refKode; })[0];
        if (cocok) sisaItems = cocok.items.filter(function (x) { return !editData.items.some(function (y) { return y.barangId === x.barangId; }); });
      } catch (e) { /* abaikan */ }

      const gabunganItems = editData.items.map(function (i) {
        return Object.assign({}, i, { _tercentang: true });
      }).concat(sisaItems.map(function (i) {
        return Object.assign({}, i, { _tercentang: false });
      }));

      terpilih = {
        kode: editData.refKode,
        nama: editData.nama,
        status: editData.status,
        nomorInduk: editData.nomorInduk,
        jabatan: editData.jabatan,
        items: gabunganItems
      };
      tampilkanDetailTerpilih();
      return;
    }

    pasang(wadahSumber, h('div', { class: 'skel', style: { height: '42px' } }));
    try { daftar = await api('pengembalian.sumber', { sumber: sumber }); } catch (e) { pasang(wadahSumber, h('div', { class: 'alert a-error' }, icon('alert'), e.message)); return; }
    const sel = h('select', { class: 'input', 'aria-label': 'Pilih transaksi sumber' }, h('option', { value: '' }, daftar.length ? 'Pilih transaksi ' + (sumber === 'Penggunaan' ? 'penggunaan aktif' : 'peminjaman') : 'Tidak ada transaksi yang bisa dikembalikan'),
      daftar.map(function (g) { return h('option', { value: g.kode }, g.kode + ' — ' + g.nama + ' (' + g.items.length + ' unit)'); }));
    sel.addEventListener('change', function () { pilihKode(sel.value); });
    pasang(wadahSumber, fField(sumber === 'Penggunaan' ? 'Transaksi penggunaan aktif' : 'Transaksi peminjaman yang sedang berjalan', sel, { wajib: true }));
    if (opsi.refKode && daftar.some(function (g) { return g.kode === opsi.refKode; })) { sel.value = opsi.refKode; pilihKode(opsi.refKode); opsi.refKode = null; } else pilihKode('');
  }

  function pilihKode(kode) {
    terpilih = daftar.filter(function (g) { return g.kode === kode; })[0] || null;
    tampilkanDetailTerpilih();
  }

  function tampilkanDetailTerpilih() {
    rows = [];
    if (!terpilih) { pasang(wadahIdn); pasang(wadahItem); return; }
    pasang(wadahIdn, h('div', { class: 'card compact', style: { background: 'var(--subtle)', boxShadow: 'none' } }, h('div', { class: 'eyebrow' }, 'Identitas pemegang terdaftar'), h('div', { class: 'mt-sm' }, kv([['Nama', terpilih.nama], [terpilih.status, terpilih.nomorInduk, true], ['Jabatan', terpilih.jabatan]]))));
    pasang(wadahItem, h('div', { class: 'lbl' }, 'Daftar barang & verifikasi fisik'));
    urutkanBarangBMN(terpilih.items).forEach(function (i) {
      const checked = isEdit ? !!i._tercentang : true;
      const cb = h('input', { type: 'checkbox', checked: checked, style: { width: '18px', height: '18px', accentColor: 'var(--teal)' }, 'aria-label': 'Kembalikan ' + i.namaBarang });
      const kondisiAwal = i.kondisi || i.kondisiAwal || 'Baik';
      const s = h('select', { class: 'input', 'aria-label': 'Kondisi ' + i.namaBarang, style: { width: '150px' } }, KONDISI_LIST.map(function (k) { return h('option', { value: k, selected: k === kondisiAwal }, k); }));
      s.value = kondisiAwal;
      const cat = h('input', { class: 'input', value: isEdit ? (i.catatan || '') : '', placeholder: 'Catatan fisik (opsional)', 'aria-label': 'Catatan ' + i.namaBarang });
      rows.push({ i: i, cb: cb, s: s, cat: cat });
      wadahItem.appendChild(h('div', { class: 'itemrow', style: { flexWrap: 'wrap' } }, cb, h('div', { class: 'grow' }, h('div', { class: 'nm' }, i.namaBarang), h('div', { class: 'meta' }, 'NUP: ' + (i.nup || '—'))), s, h('div', { style: { flexBasis: '100%' } }, cat)));
    });
  }

  const blokSumber = isEdit ? null : h('div', null, h('div', { class: 'lbl mb' }, 'Sumber transaksi pengembalian'),
    segmen([
      { v: 'Peminjaman', t: 'Dari Peminjaman', ik: 'clock' },
      { v: 'Penggunaan', t: 'Dari Penggunaan Aktif', ik: 'shield' },
      { v: 'BAST / Lainnya', t: 'BAST / Lainnya', ik: 'file' }
    ], sumber, function (v) { sumber = v; muatSumber(); }));

  const d = bukaDialog({
    judul: isEdit ? 'Edit Pengembalian Barang BMN (' + editData.kode + ')' : 'Pencatatan Pengembalian Barang BMN',
    sub: 'Penerimaan kembali aset setelah peminjaman, penggunaan jangka panjang, atau BAST / Lainnya',
    drawer: true,
    lebar: 'xl',
    isi: h('div', { class: 'stack' },
      blokSumber,
      h('div', { class: 'grid g2' },
        fField('Tanggal pengembalian', tgl, { wajib: true }),
        tglCetakWrap
      ),
      wadahSumber,
      wadahIdn,
      alasanWrap,
      panelLokasiKembali,
      wadahItem,
      wadahBast,
      h('div', { class: 'alert a-info' }, icon('info'), h('div', null,
        isEdit
          ? 'Perubahan tanggal, identitas, kondisi, atau item barang akan otomatis disinkronkan dengan Master Data Barang BMN.'
          : 'Kondisi barang pada Data Barang BMN akan otomatis diperbarui sesuai hasil pemeriksaan pengembalian.'
      ))
    ),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan, cetak]
  });
  d.el.style.width = 'min(760px, 100%)';
  kunciKlikLuarDialog(d);

  async function kirim(btn, sambil) {
    if (sumber === 'BAST / Lainnya') {
      if (!bastState) return;
      const idnVal = bastState.pengembali.ambil();
      if (!idnVal.nama || !idnVal.nomorInduk) { toast('Pilih pegawai yang mengembalikan terlebih dulu.', 'err'); return; }
      const keys = Object.keys(bastState.terpilihMap).sort(function (idA, idB) {
        const bA = bastState.terpilihMap[idA].barang || {};
        const bB = bastState.terpilihMap[idB].barang || {};
        const kodeA = String(bA.kodeBarang || '').trim();
        const kodeB = String(bB.kodeBarang || '').trim();
        const cmpKode = kodeA.localeCompare(kodeB, undefined, { numeric: true, sensitivity: 'base' });
        if (cmpKode !== 0) return cmpKode;
        const nupA = String(bA.nupBaru || bA.nupLama || bA.nup || '').trim();
        const nupB = String(bB.nupBaru || bB.nupLama || bB.nup || '').trim();
        return nupA.localeCompare(nupB, undefined, { numeric: true, sensitivity: 'base' });
      });
      if (!keys.length) { toast('Pilih minimal satu barang BMN.', 'err'); return; }

      let statusBersih = String(idnVal.status || 'NIP').trim().toUpperCase();
      if (statusBersih.indexOf('PPPK') > -1 || statusBersih === 'NIPPK') statusBersih = 'NIPPPK';
      if (['NIP', 'NIPPPK', 'ID'].indexOf(statusBersih) < 0) statusBersih = 'NIP';

      const payload = {
        sumber: 'BAST / Lainnya',
        tglPengembalian: tgl.value,
        tglCetak: tglCetak.value,
        nama: idnVal.nama,
        status: statusBersih,
        nomorInduk: idnVal.nomorInduk,
        jabatan: idnVal.jabatan,
        keterangan: bastState.ketInput.value.trim(),
        items: keys.map(function (id) {
          return { barangId: id, kondisi: bastState.terpilihMap[id].kondisi, catatan: '' };
        })
      };
      if (isEdit) payload.kode = editData.kode;

      const aksiApi = isEdit ? 'pengembalian.ubah' : 'pengembalian.simpan';
      const pesanOk = isEdit ? 'Perubahan pengembalian disimpan.' : 'Pengembalian BAST / Lainnya tercatat.';
     const r = await jalankan(btn, function () { return api(aksiApi, payload); }, pesanOk);
      if (r && r !== true) { d.tutup(); segarkanDiamDiam(); if (sambil) pratinjauDokumen('pengembalian', r.kode); }
      return;
    }

    if (!terpilih) { toast('Pilih transaksi sumber terlebih dulu.', 'err'); return; }
    const dipilih = rows.filter(function (r) { return r.cb.checked; });
    if (!dipilih.length) { toast('Pilih minimal satu barang yang dikembalikan.', 'err'); return; }
    if (sumber === 'Penggunaan' && !alasan.value) { toast('Pilih alasan penutupan izin.', 'err'); return; }

    const payload = {
      tglPengembalian: tgl.value,
      tglCetak: sumber === 'Penggunaan' ? tglCetak.value : '',
      alasan: alasan.value,
      lokasiGedung: sumber === 'Penggunaan' ? selGedungKembali.value : '',
      lokasiRuang: sumber === 'Penggunaan' ? selRuangKembali.value : '',
      unitKembali: sumber === 'Penggunaan' ? selUnitKembali.value : '',
      items: dipilih.map(function (x) { return { barangId: x.i.barangId, kondisi: x.s.value, catatan: x.cat.value.trim() }; })
    };
    if (isEdit) {
      payload.kode = editData.kode;
    } else {
      payload.sumber = sumber;
      payload.refKode = terpilih.kode;
    }

    const aksiApi = isEdit ? 'pengembalian.ubah' : 'pengembalian.simpan';
    const pesanOk = isEdit ? 'Perubahan pengembalian disimpan.' : 'Pengembalian tercatat.';

    const r = await jalankan(btn, function () { return api(aksiApi, payload); }, pesanOk);
    if (r && r !== true) { d.tutup(); segarkanDiamDiam(); if (sambil) pratinjauDokumen('pengembalian', r.kode); }
  }
  simpan.addEventListener('click', function () { kirim(simpan, false); });
  cetak.addEventListener('click', function () { kirim(cetak, true); });
  muatSumber();
}
const ALASAN_LIST = ['Pensiun', 'Tidak Menjabat Lagi', 'Lainnya'];
// ============================================================
// PENGGUNAAN (jangka panjang)
// ============================================================
async function bukaArsipTabBaru(item) {
  try {
    const res = await denganLayar('Membuka file scan ' + item.namaFile + '…', function () {
      return api('arsip.unduh', { id: item.id });
    });
    if (res && res.base64) {
      const mime = res.mime || 'application/pdf';
      const b64 = String(res.base64).replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: mime });
      const url = URL.createObjectURL(blob);
      const tab = window.open(url, '_blank');
      if (!tab) {
        toast('Pop-up diblokir browser. Izinkan pop-up untuk membuka file.', 'warn');
      } else {
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      }
    }
  } catch (e) {
    toast(e.message, 'err');
  }
}

async function HalPenggunaan(konten) {
  let data;
  try { data = await api('penggunaan.list', { semua: true }); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const aktif = data.filter(function (g) { return g.statusPenggunaan === 'Aktif'; });
  const thn = String(Admin.periode.tahun);
  const unitList = Array.from(new Set(data.map(function (g) { return g.unit; }).filter(Boolean)));
  const tahunList = Array.from(new Set(data.map(function (g) { return String(g.tgl || '').slice(0, 4); }).filter(function (y) { return /^\d{4}$/.test(y); }))).sort().reverse();
  const tabel = TabelData({
    kosong: 'Belum ada penggunaan barang.', cariPh: 'Cari kode, nama, NIP, merk, NUP, atau barang…',
    cari: function (g) { return g.kode + ' ' + g.nama + ' ' + g.nomorInduk + ' ' + g.items.map(function (i) { return i.namaBarang + ' ' + (i.merk || '') + ' ' + (i.nup || ''); }).join(' '); },
    filter: [
      { kunci: 't', label: 'Semua tahun', opsi: tahunList, cocok: function (g, v) { return String(g.tgl || '').slice(0, 4) === v; } },
      { kunci: 's', label: 'Semua status', opsi: ['Aktif', 'Dikembalikan'], cocok: function (g, v) { return g.statusPenggunaan === v; } },
      { kunci: 'u', label: 'Semua unit', opsi: unitList, cocok: function (g, v) { return g.unit === v; } }
    ],
    kolom: [
      { judul: 'Kode', kelas: 'code', render: function (g) {
          return h('span', { style: { whiteSpace: 'nowrap' } }, g.kode);
        }
      },
      { judul: 'Tgl Mulai', render: function (g) {
          return h('span', { style: { whiteSpace: 'nowrap', fontSize: '12.5px' } }, tglPendek(g.tgl));
        }
      },
      { judul: 'Pengguna', render: function (g) {
          return h('div', { style: { lineHeight: '1.35' } },
            h('div', { class: 'strong' }, g.nama),
            h('div', { class: 'small mono muted' }, g.nomorInduk)
          );
        }
      },
      { judul: 'Barang, Merk & NUP', render: function (g) {
          const daftar = urutkanBarangBMN(g.items || []);
          const tampil = daftar.slice(0, 2);
          const sisa = daftar.length - tampil.length;
          return h('div', { class: 'stack', style: { gap: '4px' } },
            tampil.map(function (i) {
              const infoMerk = i.merk || '—';
              const infoNup = i.nup ? 'NUP: ' + i.nup : '';
              const subDetail = [infoMerk, infoNup].filter(Boolean).join(' · ');
              return h('div', { style: { lineHeight: '1.3' } },
                h('div', { class: 'strong', style: { fontSize: '13px' } }, i.namaBarang),
                h('div', { class: 'small muted' }, subDetail)
              );
            }),
            sisa > 0
              ? h('div', {
                  class: 'small strong',
                  style: { color: 'var(--teal)', cursor: 'pointer' },
                  title: 'Klik untuk melihat seluruh ' + daftar.length + ' barang',
                  onclick: function () { DetailPenggunaan(g); }
                }, '+' + sisa + ' barang lainnya (' + daftar.length + ' unit)')
              : null
          );
        }
      },
      { judul: 'Status', render: function (g) {
          return h('div', null,
            badge(g.statusPenggunaan),
            g.tglDikembalikan ? h('div', { class: 'small mt-sm' }, 'Kembali: ' + tglPendek(g.tglDikembalikan) + (g.alasanPengembalian ? ' (' + g.alasanPengembalian + ')' : '')) : null
          );
        }
      },
      { judul: 'Aksi', kelas: 'right', render: function (g) {
          const adaKembali = g.statusPenggunaan === 'Dikembalikan' || g.items.some(function (i) { return i.statusPenggunaan === 'Dikembalikan'; });
          const adaScan = !!(g.arsip && g.arsip.length);

          const wrap = h('div', { style: { position: 'relative', display: 'inline-block' } });
          const menu = h('div', {
            className: 'menu-titik-bmn',
            style: {
              display: 'none',
              position: 'absolute',
              right: '0',
              top: 'calc(100% + 4px)',
              minWidth: '175px',
              background: '#fff',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              boxShadow: '0 10px 25px rgba(15,23,42,.12)',
              padding: '6px',
              zIndex: '50',
              textAlign: 'left'
            }
          });

          const buatItem = function (ik, teks, fn, opsiItem) {
            opsiItem = opsiItem || {};
            return h('button', {
              type: 'button',
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '7px 10px',
                border: 'none',
                background: 'transparent',
                borderRadius: '7px',
                fontSize: '13px',
                cursor: opsiItem.disabled ? 'not-allowed' : 'pointer',
                opacity: opsiItem.disabled ? '0.45' : '1',
                color: opsiItem.bahaya ? '#dc2626' : (opsiItem.warna || 'var(--text)')
              },
              onmouseenter: function (e) { if (!opsiItem.disabled) e.currentTarget.style.background = 'var(--subtle)'; },
              onmouseleave: function (e) { e.currentTarget.style.background = 'transparent'; },
              onclick: function (e) {
                e.stopPropagation();
                menu.style.display = 'none';
                fn();
              }
            }, icon(ik, 15), h('span', null, teks));
          };

          menu.appendChild(buatItem(
            'edit',
            adaKembali ? 'Edit (Terkunci)' : 'Ubah Penggunaan',
            function () {
              if (adaKembali) {
                toast('Transaksi sudah dikembalikan dan terkunci. Hapus data pengembalian terlebih dahulu untuk mengedit.', 'warn');
              } else {
                FormPenggunaan(g);
              }
            },
            { disabled: adaKembali }
          ));

          if (adaScan) {
            menu.appendChild(buatItem(
              'file',
              'Lihat Scan PDF',
              function () { bukaArsipTabBaru(g.arsip[0]); },
              { warna: 'var(--teal)' }
            ));
          }

          menu.appendChild(h('div', { style: { height: '1px', background: 'var(--border)', margin: '4px 0' } }));
          menu.appendChild(buatItem(
            'trash',
            adaKembali ? 'Hapus (Terkunci)' : 'Hapus Transaksi',
            function () {
              if (adaKembali) {
                toast('Data tidak dapat dihapus karena sudah dikembalikan. Hapus data pada menu Pengembalian terlebih dahulu.', 'warn');
              } else {
                HapusCepat('penggunaan.hapus', g.kode);
              }
            },
            { bahaya: !adaKembali, disabled: adaKembali }
          ));

          const btnTitik = h('button', {
            class: 'btn icon',
            type: 'button',
            title: 'Menu lainnya (Ubah, Scan, Hapus)',
            'aria-label': 'Menu lainnya',
            style: { fontWeight: '700', fontSize: '16px', lineHeight: '1' },
            onclick: function (e) {
              e.stopPropagation();
              const terbuka = menu.style.display === 'block';
              document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
              menu.style.display = terbuka ? 'none' : 'block';
            }
          }, '⋮');

          if (!window._bmnTutupMenuTitik) {
            window._bmnTutupMenuTitik = true;
            document.addEventListener('click', function () {
              document.querySelectorAll('.menu-titik-bmn').forEach(function (el) { el.style.display = 'none'; });
            });
          }

          wrap.appendChild(btnTitik);
          wrap.appendChild(menu);

          return h('div', { class: 'acts', style: { justifyContent: 'flex-end', gap: '4px', flexWrap: 'nowrap' } },
            iconAksi('eye', 'Detail', function () { DetailPenggunaan(g); }),
            iconAksi('printer', 'Preview & Cetak surat izin', function () { pratinjauDokumen('penggunaan', g.kode); }),
            wrap
          );
        }
      }
    ]
  });
  tabel.set(data);
  const wadahKpiGuna = h('div');
  function renderKpiGuna() {
    const aktifNow = data.filter(function (g) { return g.statusPenggunaan === 'Aktif'; });
    pasang(wadahKpiGuna, h('div', { class: 'kpis' },
      mini('laptop', aktifNow.length, 'Penggunaan aktif'),
      mini('check', data.filter(function (g) { return g.statusPenggunaan === 'Dikembalikan' && String(g.tglDikembalikan).slice(0, 4) === thn; }).length, 'Dikembalikan tahun ' + thn),
      mini('box', aktifNow.reduce(function (a, g) { return a + g.items.filter(function (i) { return i.statusPenggunaan === 'Aktif'; }).length; }, 0), 'Total barang digunakan')
    ));
  }
  renderKpiGuna();

  window._bmnSegarkanAktif = async function () {
    try {
      const baru = await api('penggunaan.list', { semua: true });
      data.splice(0, data.length, ...baru);
      renderKpiGuna();
      tabel.set(data, true);
    } catch (e) { /* abaikan */ }
  };

  pasang(konten,
    kepalaHalaman('Penggunaan Barang BMN', 'Pemakaian aset bergerak jangka panjang oleh pegawai hingga pensiun atau tidak menjabat lagi. Menampilkan seluruh riwayat.', [
      h('button', { class: 'btn outline', type: 'button', onclick: function () { ModalSettingPimpinan('penggunaan', 'Penggunaan BMN'); } }, icon('shield', 16), 'Setting Pimpinan'),
      h('button', { class: 'btn light', type: 'button', onclick: function () { ModalLaporan('penggunaan'); } }, icon('printer', 16), 'Cetak Laporan'),
      h('button', { class: 'btn primary', type: 'button', onclick: function () { FormPenggunaan(); } }, icon('plus', 16), 'Tambah Penggunaan')]),
    wadahKpiGuna,
    kartuTabel(tabel, 'Daftar Transaksi Penggunaan'),
    h('div', { class: 'note' }, icon('file'), h('div', null, 'Aturan penerbitan dokumen: satu barang menghasilkan 1 lembar surat izin; lebih dari satu barang menghasilkan 2 lembar (halaman 1 data pengguna, halaman 2 lampiran rincian NUP).')));
}

function DetailPenggunaan(g) {
  const aksi = [];
  if (g.statusPenggunaan === 'Aktif') {
    aksi.push(h('button', { class: 'btn navy', type: 'button', onclick: function () { d.tutup(); FormPengembalian({ sumber: 'Penggunaan', refKode: g.kode }); } }, icon('undo', 16), 'Catat Pengembalian Barang'));
  }

  const wadahArsip = h('div');
  function renderArsipList(daftar) {
    if (!daftar || !daftar.length) {
      pasang(wadahArsip);
      return;
    }
    pasang(wadahArsip,
      h('div', null,
        h('div', { class: 'lbl mb' }, 'Arsip Scan Surat Bertanda Tangan (' + daftar.length + ' berkas)'),
        h('div', { class: 'stack gap-sm' }, daftar.map(function (a) {
          return h('div', {
            class: 'itemrow',
            style: { cursor: 'pointer', background: 'var(--subtle)' },
            title: 'Klik untuk membuka file di tab baru',
            onclick: function () { bukaArsipTabBaru(a); }
          },
            icon('file'),
            h('div', { class: 'grow' },
              h('div', { class: 'nm' }, a.namaFile),
              h('div', { class: 'meta' }, 'Diunggah: ' + (a.tglUnggah || '—') + (a.oleh ? ' · oleh ' + a.oleh : ''))
            ),
            h('span', { class: 'small strong', style: { color: 'var(--teal)' } }, 'Buka PDF ↗')
          );
        }))
      )
    );
  }

  // Tampilkan data arsip awal & segarkan dari server agar unggahan baru langsung terlihat
  renderArsipList(g.arsip || []);
  api('arsip.list', { jenis: 'penggunaan' }).then(function (semua) {
    const cocok = (semua || []).filter(function (x) { return String(x.kodeTransaksi || '').trim() === String(g.kode || '').trim(); });
    g.arsip = cocok;
    renderArsipList(cocok);
  }).catch(function () {});

  // Susun 2 sisi sejajar: Kiri = Identitas Pengguna, Kanan = Rincian Penggunaan
  const kolomKiri = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Identitas Pengguna'),
    kv([
      ['Nama pengguna', g.nama],
      [g.status || 'NIP', g.nomorInduk, true],
      ['Jabatan', g.jabatan],
      ['Unit kerja', g.unit]
    ])
  );

const kolomKanan = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'eyebrow mb' }, 'Rincian Penggunaan'),
    kv([
      ['Mulai digunakan', tglPanjang(g.tgl)],
      ['Tanggal cetak surat', g.tglCetak ? tglPanjang(g.tglCetak) : tglPanjang(hariIniISO())],
      ['Catatan', g.catatan],
      ['Dikembalikan', g.tglDikembalikan ? tglPanjang(g.tglDikembalikan) : ''],
      ['Alasan', g.alasanPengembalian]
    ])
  );

  const kontenDuaSisi = h('div', { class: 'grid g2' }, kolomKiri, kolomKanan);

  const d = DetailTransaksi({
    jenis: 'penggunaan',
    kode: g.kode,
    sembunyiHapus: true,
    sembunyiInfoLembar: true,
    judul: 'Detail Penggunaan',
    sub: 'Surat izin penggunaan barang milik negara',
    badges: [badge(g.statusPenggunaan)],
    jumlah: g.items.length,
    aksi: aksi,
    kontenAtas: kontenDuaSisi,
    items: urutkanBarangBMN(g.items).map(function (i) {
      return barisBarang(
        i.namaBarang,
        i.nup,
        i.merk,
        h('div', { style: { textAlign: 'right', fontSize: '12px', lineHeight: '1.5' } },
          h('div', { class: 'strong' }, i.statusPenggunaan),
          h('div', { class: 'muted' }, 'Kondisi: ' + (i.kondisi || 'Baik'))
        )
      );
    }),
    tambahan: h('div', { class: 'stack' },
      wadahArsip,
      g.statusPenggunaan === 'Aktif' ? h('div', { class: 'alert a-warn' }, icon('info'), h('div', null, 'Gunakan tombol “Catat Pengembalian Barang” saat pegawai pensiun atau tidak menjabat lagi.')) : null
    )
  });
}

async function FormPenggunaan(editData) {
  const isEdit = !!(editData && editData.kode);
  let m;
  try {
    m = await denganLayar('Memuat form penggunaan...', async function () {
      const r = await Promise.all([
        muatMaster('DaftarPegawai'),
        muatMaster('Unit'),
        muatBarangOperator()
      ]);
      return {
        pegawai: r[0],
        unit: r[1].map(function (u) { return u.nama; }),
        barang: r[2]
      };
    });
  } catch (e) {
    toast(e.message, 'err');
    return;
  }

const tgl = fInput('tgl', { type: 'date', value: isEdit ? editData.tgl : hariIniISO() });
  const tglCetak = fInput('tglCetak', { type: 'date', value: (isEdit && editData.tglCetak) ? editData.tglCetak : hariIniISO() });
  const peg = BlokPegawai({ pegawai: m.pegawai, unit: m.unit, tampilUnit: true });

  // Kunci field Nama, Status, Nomor Induk, dan Jabatan menjadi read-only (wajib via pilihan pegawai)
  const kunciIdentitasPegawai = function () {
    ['[name="nama"]', '[name="status"]', '[name="nomorInduk"]', '[name="jabatan"]'].forEach(function (sel) {
      const el = peg.el.querySelector(sel);
      if (!el) return;
      if (el.tagName === 'SELECT') {
        el.disabled = true;
      } else {
        el.readOnly = true;
      }
      el.style.background = 'var(--subtle)';
      el.style.cursor = 'not-allowed';
    });
  };
  kunciIdentitasPegawai();

  // Isi otomatis data pegawai jika sedang mode Edit
  if (isEdit) {
    const elSelPeg = peg.el.querySelector('select:not([name="status"]):not([name="unit"])');
    const elNama = peg.el.querySelector('[name="nama"]');
    const elStatus = peg.el.querySelector('[name="status"]');
    const elNip = peg.el.querySelector('[name="nomorInduk"]');
    const elJab = peg.el.querySelector('[name="jabatan"]');
    const elUnit = peg.el.querySelector('[name="unit"]');

    if (elSelPeg) {
      const cocok = m.pegawai.filter(function (p) {
        const namaSama = String(p.nama || '').trim() === String(editData.nama || '').trim();
        const nipPeg = String(p.nip || p.nomorInduk || '').replace(/\s+/g, '');
        const nipEdit = String(editData.nomorInduk || '').replace(/\s+/g, '');
        return nipPeg && nipEdit ? (namaSama && nipPeg === nipEdit) : namaSama;
      })[0];
      if (cocok) elSelPeg.value = String(cocok.id);
    }
    if (elNama) elNama.value = editData.nama || '';
    if (elStatus) elStatus.value = editData.status || 'NIP';
    if (elNip) elNip.value = editData.nomorInduk || '';
    if (elJab) elJab.value = editData.jabatan || '';
    if (elUnit) elUnit.value = editData.unit || '';
    kunciIdentitasPegawai();
  }

const izinIds = isEdit ? editData.items.map(function (i) { return String(i.barangId); }) : [];

  // 1. Siapkan katalog barang & buka blokir barang milik transaksi ini saat mode Edit
  const daftarBarang = m.barang
    .filter(function (b) { return b.kondisi !== 'Rusak Berat' || izinIds.indexOf(String(b.id)) > -1; })
    .map(function (b) {
      const salinan = Object.assign({}, b);
      if (izinIds.indexOf(String(b.id)) > -1) {
        salinan.dipakai = false;
        const itemLama = editData.items.filter(function (x) { return String(x.barangId) === String(b.id); })[0];
        if (itemLama && itemLama.kondisi) salinan.kondisi = itemLama.kondisi;
      }
      return salinan;
    });

  // 2. Pemilih barang bergaya Peminjaman (Cari & Tambah ke daftar terpilih + Kondisi per barang)
  const pilih = (function () {
    const terpilihMap = {};
    izinIds.forEach(function (id) {
      const b = daftarBarang.filter(function (x) { return String(x.id) === id; })[0];
      if (b) {
        terpilihMap[id] = { barang: b, kondisi: b.kondisi || 'Baik' };
      }
    });

    const inputCari = h('input', {
      class: 'input',
      type: 'search',
      placeholder: 'Ketik nama barang, merk, kode barang, atau NUP untuk menambahkan…',
      'aria-label': 'Cari aset BMN'
    });
    const hasilCari = h('div', {
      class: 'stack gap-sm',
      style: {
        maxHeight: '220px',
        overflowY: 'auto',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        padding: '8px',
        background: '#fff'
      }
    });
    const wadahTerpilih = h('div', { class: 'stack gap-sm' });
    const labelTerpilih = h('div', { class: 'lbl' });

    function cekStatusBlok(b) {
      if (b.dipakai) return 'Sedang digunakan pegawai lain';
      if (b.dipinjam) return 'Sedang dipinjam / dipesan';
      if (b.kondisi === 'Rusak Berat') return 'Rusak berat';
      return '';
    }

    function urutkanKeysGuna() {
      return Object.keys(terpilihMap).sort(function (idA, idB) {
        const bA = terpilihMap[idA].barang || {};
        const bB = terpilihMap[idB].barang || {};
        const kodeA = String(bA.kodeBarang || '').trim();
        const kodeB = String(bB.kodeBarang || '').trim();
        const cmpKode = kodeA.localeCompare(kodeB, undefined, { numeric: true, sensitivity: 'base' });
        if (cmpKode !== 0) return cmpKode;
        const nupA = String(bA.nupBaru || bA.nupLama || bA.nup || '').trim();
        const nupB = String(bB.nupBaru || bB.nupLama || bB.nup || '').trim();
        return nupA.localeCompare(nupB, undefined, { numeric: true, sensitivity: 'base' });
      });
    }

    function renderTerpilih() {
      const keys = urutkanKeysGuna();
      labelTerpilih.textContent = 'Barang dialokasikan (' + keys.length + ' / 20 unit)';
      kosongkan(wadahTerpilih);

      if (!keys.length) {
        wadahTerpilih.appendChild(h('div', {
          class: 'sub',
          style: {
            padding: '14px',
            textAlign: 'center',
            border: '1px dashed var(--border)',
            borderRadius: '10px',
            background: 'var(--subtle)'
          }
        }, 'Belum ada barang dipilih. Cari dan pilih aset BMN pada kolom di atas.'));
        return;
      }

      keys.forEach(function (id) {
        const entry = terpilihMap[id];
        const b = entry.barang;
        const merk = b.merk || b.merkTipe || '';
        const nup = b.nupBaru || b.nupLama || b.nup || '';
        const meta = [merk, nup ? 'NUP: ' + nup : '', b.kodeBarang ? 'Kode: ' + b.kodeBarang : ''].filter(Boolean).join(' · ');

        const selKondisi = h('select', {
          class: 'input',
          style: { width: '140px', height: '34px', fontSize: '13px' },
          'aria-label': 'Kondisi ' + b.namaBarang,
          onchange: function () { entry.kondisi = selKondisi.value; }
        }, ['Baik', 'Rusak Ringan'].map(function (k) {
          return h('option', { value: k, selected: k === entry.kondisi }, k);
        }));

        const btnHapus = h('button', {
          class: 'btn icon bad',
          type: 'button',
          title: 'Hapus dari daftar',
          'aria-label': 'Hapus ' + b.namaBarang,
          onclick: function () {
            delete terpilihMap[id];
            renderTerpilih();
            renderHasilCari();
          }
        }, icon('x', 15));

        wadahTerpilih.appendChild(h('div', {
          class: 'itemrow',
          style: { background: 'var(--subtle)', borderColor: 'var(--teal)' }
        },
          icon('laptop'),
          h('div', { class: 'grow' },
            h('div', { class: 'nm' }, b.namaBarang),
            h('div', { class: 'meta' }, meta || '—')
          ),
          h('div', { class: 'row', style: { gap: '8px', flexWrap: 'nowrap' } },
            selKondisi,
            btnHapus
          )
        ));
      });
    }

    function renderHasilCari() {
      const q = inputCari.value.toLowerCase().trim();
      kosongkan(hasilCari);

      const cocok = daftarBarang.filter(function (b) {
        if (!q) return true;
        const teks = [b.namaBarang, b.merk, b.merkTipe, b.nupBaru, b.nupLama, b.nup, b.kodeBarang].join(' ').toLowerCase();
        return teks.indexOf(q) > -1;
      }).slice(0, 30);

      if (!cocok.length) {
        hasilCari.appendChild(h('div', { class: 'sub', style: { padding: '8px', textAlign: 'center' } }, 'Barang tidak ditemukan.'));
        return;
      }

      cocok.forEach(function (b) {
        const id = String(b.id);
        const sudahAda = !!terpilihMap[id];
        const alasan = cekStatusBlok(b);
        const tidakBisa = sudahAda || !!alasan;
        const merk = b.merk || b.merkTipe || '';
        const nup = b.nupBaru || b.nupLama || b.nup || '';
        const meta = [merk, nup ? 'NUP: ' + nup : ''].filter(Boolean).join(' · ');

        const kanan = sudahAda
          ? badge('Terpilih', 'b-teal')
          : (alasan
              ? badge(alasan, 'b-gray')
              : h('button', {
                  class: 'btn sm outline',
                  type: 'button',
                  onclick: function () {
                    if (Object.keys(terpilihMap).length >= 20) {
                      toast('Maksimal 20 barang per transaksi penggunaan.', 'err');
                      return;
                    }
                    terpilihMap[id] = { barang: b, kondisi: b.kondisi || 'Baik' };
                    renderTerpilih();
                    renderHasilCari();
                  }
                }, icon('plus', 14), 'Pilih'));

        hasilCari.appendChild(h('div', {
          class: 'row between',
          style: {
            padding: '7px 10px',
            borderRadius: '8px',
            background: sudahAda ? 'var(--subtle)' : 'transparent',
            opacity: alasan ? '0.55' : '1',
            gap: '8px'
          }
        },
          h('div', { class: 'grow', style: { minWidth: 0 } },
            h('div', { class: 'strong', style: { fontSize: '13px' } }, b.namaBarang),
            h('div', { class: 'small muted' }, meta || '—')
          ),
          kanan
        ));
      });
    }

    inputCari.addEventListener('input', renderHasilCari);
    renderTerpilih();
    renderHasilCari();

    return {
      el: h('div', { class: 'stack gap-sm' },
        inputCari,
        hasilCari,
        labelTerpilih,
        wadahTerpilih
      ),
      ambil: function () {
        return urutkanKeysGuna().map(function (id) {
          return { barangId: id, kondisi: terpilihMap[id].kondisi };
        });
      }
    };
  })();

  const cat = fArea('catatan', {
    ph: 'Catatan, misalnya: beserta charger dan tas',
    value: isEdit ? (editData.catatan || '') : ''
  });
  const simpan = h('button', { class: 'btn outline', type: 'button' }, isEdit ? 'Simpan Perubahan' : 'Simpan');
  const cetak = h('button', { class: 'btn primary', type: 'button' }, icon('printer', 16), isEdit ? 'Simpan & Preview Surat' : 'Simpan & Cetak Surat Izin');

const d = bukaDialog({
    judul: isEdit ? 'Edit Penggunaan Barang BMN (' + editData.kode + ')' : 'Pencatatan Penggunaan Barang BMN',
    sub: 'Izin pemakaian barang bergerak jangka panjang',
    drawer: true,
    lebar: 'xl',
    isi: h('div', { class: 'stack' },
      h('div', null, h('h3', { class: 'mb' }, 'Bagian 1: Data pegawai pemakai'), peg.el),
      h('div', { class: 'grid g2' },
        fField('Tanggal mulai penggunaan', tgl, { wajib: true }),
        fField('Tanggal cetak surat', tglCetak, { wajib: true, hint: 'Terhubung ke {{TANGGAL_CETAK}} pada template surat' })
      ),
      h('div', null, h('h3', { class: 'mb' }, 'Bagian 2: Alokasi aset BMN'), pilih.el),
      fField('Catatan', cat),
      h('div', { class: 'alert a-info' }, icon('info'), h('div', null,
        isEdit
          ? 'Perubahan data akan otomatis disinkronkan dengan Master Data Barang BMN.'
          : 'Barang yang disimpan berstatus Aktif dan tidak bisa dipinjam pihak lain.'
      ))
    ),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan, cetak]
  });
d.el.style.width = 'min(760px, 100%)';
  kunciKlikLuarDialog(d);

  async function kirim(btn, sambil) {
    const barang = pilih.ambil();
    if (!barang.length) { toast('Pilih minimal satu barang.', 'err'); return; }

    const payload = Object.assign(peg.ambil(), { tgl: tgl.value, tglCetak: tglCetak.value, catatan: cat.value, barang: barang });
    if (isEdit) payload.kode = editData.kode;

    const aksiApi = isEdit ? 'penggunaan.ubah' : 'penggunaan.simpan';
    const pesanOk = isEdit ? 'Perubahan penggunaan disimpan.' : 'Penggunaan tersimpan.';

    const r = await jalankan(btn, function () { return api(aksiApi, payload); }, pesanOk);
    if (r && r !== true) {
      d.tutup();
      segarkanDiamDiam();
      if (sambil) pratinjauDokumen('penggunaan', r.kode);
    }
  }
  simpan.addEventListener('click', function () { kirim(simpan, false); });
  cetak.addEventListener('click', function () { kirim(cetak, true); });
}

// ============================================================
// OPERASIONAL: PENGAMBILAN & PENGEMBALIAN BARANG
// ============================================================
async function HalPengambilan(konten) {
  let data;
  try { data = (await api('peminjaman.list', {})).filter(function (g) { return g.statusPeminjaman === 'Diajukan'; }); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const cari = h('input', { class: 'input', placeholder: 'Cari Kode Pengajuan atau Nama Peminjam…', 'aria-label': 'Cari pengajuan', style: { height: '48px', fontSize: '15px' }, oninput: debounce(gambar, 150) });
  const daftar = h('div', { class: 'stack' });
  function gambar() {
    const q = cari.value.toLowerCase().trim();
    const tampil = data.filter(function (g) { return !q || (g.kode + ' ' + g.nama).toLowerCase().indexOf(q) > -1; });
    pasang(daftar, tampil.length ? tampil.map(function (g) {
      return h('div', { class: 'card compact' }, h('div', { class: 'row between wrap' }, h('div', null, h('div', { class: 'mono strong' }, g.kode), h('div', { class: 'strong mt-sm' }, g.nama), h('div', { class: 'sub' }, g.unitKerja + ' • ' + rentangTgl(g.tglPeminjam, g.rencanaKembali))),
        h('div', { class: 'row' }, badge('Diajukan'), h('button', { class: 'btn primary', type: 'button', onclick: function () { AmbilModal(g); } }, icon('check', 16), 'Proses Pengambilan'))),
        h('div', { class: 'row wrap mt-sm' }, urutkanBarangBMN(g.items).map(function (i) { return h('span', { class: 'chip', style: { padding: '4px 12px' } }, i.namaBarang, h('span', { class: 'mono faint' }, i.nup)); }))); }) : h('div', { class: 'card' }, kosongView(q ? 'Pengajuan tidak ditemukan.' : 'Tidak ada pengajuan yang menunggu diambil.', 'box')));
  }
  pasang(konten, kepalaHalaman('Pengambilan Barang', 'Verifikasi fisik dan konfirmasi penyerahan barang kepada peminjam. Setelah dikonfirmasi, pengajuan terkunci dari pengeditan.'),
    h('div', { class: 'card' }, cari, h('div', { class: 'sub mt-sm' }, data.length + ' pengajuan menunggu diambil')), daftar);
  gambar();
}

async function HalKembaliBarang(konten) {
  let pj, gn;
  try { const r = await Promise.all([api('pengembalian.sumber', { sumber: 'Peminjaman' }), api('pengembalian.sumber', { sumber: 'Penggunaan' })]); pj = r[0]; gn = r[1]; } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const hi = hariIniISO();
  const buat = function (sumber, data, judul, sub) {
    const t = TabelData({
      kosong: 'Tidak ada barang yang perlu dikembalikan.', cariPh: 'Cari kode, nama, atau barang…', perHalaman: 8,
      cari: function (g) { return g.kode + ' ' + g.nama + ' ' + g.items.map(function (i) { return i.namaBarang; }).join(' '); },
      kolom: [
        { judul: 'Kode', kelas: 'code', render: function (g) { return g.kode; } },
        { judul: sumber === 'Penggunaan' ? 'Pengguna' : 'Peminjam', render: function (g) { return h('div', null, h('div', { class: 'strong' }, g.nama), h('div', { class: 'small' }, g.jabatan)); } },
        { judul: 'Barang', render: function (g) { return g.items.length + ' unit — ' + urutkanBarangBMN(g.items).map(function (i) { return i.namaBarang; }).join(', '); } },{ judul: sumber === 'Penggunaan' ? 'Mulai' : 'Jatuh Tempo', render: function (g) { return sumber === 'Penggunaan' ? tglPendek(g.tanggal) : h('div', null, tglPendek(g.rencanaKembali), g.rencanaKembali < hi ? h('div', null, badge('Terlambat', 'b-red')) : null); } },
        { judul: '', kelas: 'right', render: function (g) { return h('button', { class: 'btn sm primary', type: 'button', onclick: function () { FormPengembalian({ sumber: sumber, refKode: g.kode }); } }, icon('undo', 14), 'Proses'); } }
      ]
    });
    t.set(data);
    return kartuTabel(t, judul, sub);
  };
  pasang(konten, kepalaHalaman('Pengembalian Barang', 'Proses barang yang kembali ke pengelola BMN, baik dari peminjaman maupun dari penggunaan jangka panjang.'),
    buat('Peminjaman', pj, 'Sedang Dipinjam (' + pj.length + ')', 'Peminjaman dengan status Sudah Diambil'),
    buat('Penggunaan', gn, 'Penggunaan Aktif (' + gn.length + ')', 'Barang yang digunakan pegawai hingga purnatugas'));
}
