'use strict';
/* Halaman data: Data Barang BMN, Data Master, Arsip Dokumen, Kelola User + Template Dokumen */

window._bmnSegarkanAktif = null;
function segarkanDiamDiam() {
  if (typeof window._bmnSegarkanAktif === 'function') {
    return window._bmnSegarkanAktif();
  }
  return AdminRender();
}

(function () {
  function pasangPembungkusArsip() {
    if (typeof ModalArsipUnggah === 'function' && !ModalArsipUnggah._dibungkusDiam) {
      const asli = ModalArsipUnggah;
      window.ModalArsipUnggah = function (o) {
        o = Object.assign({}, o || {});
        const cbAsli = o.onSelesai;
        let sudahSegar = false;
        const jalankanSegar = function (r) {
          if (sudahSegar) return;
          sudahSegar = true;
          if (typeof cbAsli === 'function') cbAsli(r);
          else segarkanDiamDiam();
        };
        o.onSelesai = jalankanSegar;

        const renderAsli = window.AdminRender;
        if (typeof renderAsli === 'function' && typeof window._bmnSegarkanAktif === 'function') {
          window.AdminRender = function () {
            window.AdminRender = renderAsli;
            return jalankanSegar();
          };
          setTimeout(function () {
            if (window.AdminRender !== renderAsli) window.AdminRender = renderAsli;
          }, 120000);
        }

        return asli.call(this, o);
      };
      window.ModalArsipUnggah._dibungkusDiam = true;
    }
  }
  pasangPembungkusArsip();
  window.addEventListener('DOMContentLoaded', pasangPembungkusArsip);
})();
function saklar(aktif, onKlik, label) {
  const b = h('button', { type: 'button', class: 'switch' + (aktif ? ' on' : ''), role: 'switch', 'aria-checked': aktif ? 'true' : 'false', 'aria-label': label || 'Ubah status' });
  b.addEventListener('click', function () { onKlik(b); });
  return b;
}
async function simpanMaster(nama, data) { return api('master.simpan', { nama: nama, data: data }); }

async function hapusMaster(nama, rec, ulang) {
  // 1. Munculkan dialog konfirmasi terlebih dahulu
  const yakin = await konfirmasi({ 
    judul: 'Hapus data?', 
    pesan: 'Apakah Anda yakin ingin menghapus data ini?', 
    bahaya: true, 
    ya: 'Ya, hapus' 
  });
  
  // 2. Jika user menekan "Batal", hentikan proses
  if (!yakin) return;

  try { 
    // 3. Lanjut menghapus dengan animasi loading jika user menekan "Ya, hapus"
    await denganLayar('Menghapus data...', function() { return api('master.hapus', { nama: nama, id: rec.id }); }); 
    toast('Data dihapus.', 'ok'); 
    ulang(); 
  }
  catch (e) {
    if (e.code !== 'IN_USE') { toast(e.message, 'err'); return; }
    const ya = await konfirmasi({ judul: 'Data masih dipakai', pesan: e.message, bahaya: true, ya: 'Hapus paksa' });
    if (!ya) return;
    try { 
      // Tambahkan denganLayar di sini juga
      await denganLayar('Menghapus data secara paksa...', function() { return api('master.hapus', { nama: nama, id: rec.id, paksa: true }); }); 
      toast('Data dihapus.', 'ok'); 
      ulang(); 
    } catch (x) { toast(x.message, 'err'); }
  }
}

// ============================================================
// DATA BARANG BMN
// ============================================================
async function HalBarang(konten) {
  let data;
  try { data = await muatMaster('DaftarBarang'); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const uniq = function (k) { return Array.from(new Set(data.map(function (b) { return b[k]; }).filter(Boolean))).sort(); };
  let tabel;
 const status = function (b) {
    const bukanBaik = b.kondisi !== 'Baik';
    const statusAktif = bukanBaik ? 'Private' : b.status;
    const s = saklar(statusAktif === 'Publik', async function (btn) {
      if (b.kondisi !== 'Baik') {
        toast('Barang dengan kondisi ' + b.kondisi + ' tidak dapat dipublikasikan untuk peminjaman.', 'warn');
        return;
      }
      const baru = b.status === 'Publik' ? 'Private' : 'Publik';
      const r = await jalankan(btn, function () { return simpanMaster('DaftarBarang', Object.assign({}, b, { status: baru })); });
      if (r) { b.status = baru; tabel.set(data, true); renderKpiBarang(); toast('Status barang: ' + baru + '.', 'ok'); }
    }, 'Status publik ' + b.namaBarang);

    if (bukanBaik) {
      s.disabled = true;
      s.style.opacity = '0.45';
      s.style.cursor = 'not-allowed';
      s.title = 'Terkunci Private karena kondisi barang ' + b.kondisi;
    }
    return h('div', { class: 'row' }, s, badge(statusAktif));
  };
const SEMUA_FILTER_BARANG = [
    { id: 'k', kunci: 'k', label: 'Semua kondisi', opsi: KONDISI_LIST, cocok: function (b, v) { return b.kondisi === v; } },
    { id: 'u', kunci: 'u', label: 'Semua unit', opsi: uniq('unit'), cocok: function (b, v) { return b.unit === v; } },
    { id: 'g', kunci: 'g', label: 'Semua gedung', opsi: uniq('lokasiGedung'), cocok: function (b, v) { return b.lokasiGedung === v; } },
    { id: 'r', kunci: 'r', label: 'Semua ruang', opsi: uniq('lokasiRuang'), cocok: function (b, v) { return b.lokasiRuang === v; } },
    { id: 's', kunci: 's', label: 'Publik & Private', opsi: ['Publik', 'Private'], cocok: function (b, v) { return (b.kondisi !== 'Baik' ? 'Private' : b.status) === v; } },
    { id: 'a', kunci: 'a', label: 'Semua ketersediaan', opsi: ['Tersedia', 'Sedang Digunakan'], cocok: function (b, v) { return v === 'Sedang Digunakan' ? !!b.penggunaSaatIni : !b.penggunaSaatIni; } },
    { id: 'm', kunci: 'm', label: 'Semua merk', opsi: uniq('merk'), cocok: function (b, v) { return b.merk === v; } },
    { id: 'thn', kunci: 'thn', label: 'Semua tahun perolehan', opsi: Array.from(new Set(data.map(function (b) { return String(b.tglPerolehan || '').slice(0, 4); }).filter(function (y) { return /^\d{4}$/.test(y); }))).sort().reverse(), cocok: function (b, v) { return String(b.tglPerolehan || '').slice(0, 4) === v; } }
  ];

  // Setiap kolom membawa daftar filterId yang otomatis aktif saat kolom tersebut dipilih
  const SEMUA_KOLOM_BARANG = [
    { id: 'kodeBarang', judul: 'Kode Barang', kelas: 'code', defaultOn: true, filterIds: [], render: function (b) { return b.kodeBarang; } },
    { id: 'namaBarang', judul: 'Nama Barang & Merk', defaultOn: true, wajib: true, filterIds: [], render: function (b) { return h('div', null, h('div', { class: 'strong' }, b.namaBarang), h('div', { class: 'small' }, b.merk)); } },
    { id: 'merkTerpisah', judul: 'Merk / Tipe', defaultOn: false, filterIds: ['m'], render: function (b) { return b.merk; } },
    { id: 'nup', judul: 'NUP', kelas: 'code', defaultOn: true, filterIds: [], render: function (b) { return h('div', null, b.nupBaru || b.nupLama, b.nupBaru && b.nupLama ? h('div', { class: 'small' }, 'lama: ' + b.nupLama) : null); } },
    { id: 'nupLama', judul: 'NUP Lama', kelas: 'code', defaultOn: false, filterIds: [], render: function (b) { return b.nupLama; } },
    { id: 'tglPerolehan', judul: 'Tgl Perolehan', defaultOn: false, filterIds: ['thn'], render: function (b) { return b.tglPerolehan ? tglPendek(b.tglPerolehan) : ''; } },
    { id: 'kondisi', judul: 'Kondisi', defaultOn: true, filterIds: ['k'], render: function (b) { return badge(b.kondisi); } },
    { id: 'lokasi', judul: 'Lokasi (Gedung & Ruang)', defaultOn: true, filterIds: ['g', 'r'], render: function (b) { return h('div', null, h('div', null, b.lokasiGedung), h('div', { class: 'small' }, b.lokasiRuang)); } },
    { id: 'lokasiGedung', judul: 'Gedung', defaultOn: false, filterIds: ['g'], render: function (b) { return b.lokasiGedung; } },
    { id: 'lokasiRuang', judul: 'Ruang', defaultOn: false, filterIds: ['r'], render: function (b) { return b.lokasiRuang; } },
    { id: 'penggunaSaatIni', judul: 'Pengguna Saat Ini', defaultOn: true, filterIds: ['a'], render: function (b) { return b.penggunaSaatIni ? h('div', null, h('div', null, b.penggunaSaatIni), badge('Sedang Digunakan')) : ''; } },
    { id: 'unit', judul: 'Unit', defaultOn: true, filterIds: ['u'], render: function (b) { return b.unit; } },
    { id: 'keterangan', judul: 'Keterangan', defaultOn: false, filterIds: [], render: function (b) { return b.keterangan; } },
    { id: 'statusPublik', judul: 'Status Publik', defaultOn: true, filterIds: ['s'], render: status },
    { id: 'aksi', judul: 'Aksi', kelas: 'right', defaultOn: true, wajib: true, filterIds: [], render: function (b) {
      return h('div', { class: 'acts' },
        iconAksi('clock', 'Kartu Kendali / Riwayat Aset', function () { ModalRiwayatBarang(b); }),
        iconAksi('edit', 'Ubah', function () { FormBarang(b); }),
        iconAksi('trash', 'Hapus', function () { cekDanHapusBarang(b); }, true)
      );
    } }
  ];

  const KEY_PREF_BARANG = 'bmn_pref_kolom_barang_v2';
  const defaultKolomIds = SEMUA_KOLOM_BARANG.filter(function (c) { return c.defaultOn; }).map(function (c) { return c.id; });

  function muatKolomBarang() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY_PREF_BARANG) || 'null');
      if (Array.isArray(raw) && raw.length) return new Set(raw);
    } catch (e) { /* abaikan */ }
    return new Set(defaultKolomIds);
  }

  function simpanKolomBarang(setKolom) {
    try {
      localStorage.setItem(KEY_PREF_BARANG, JSON.stringify(Array.from(setKolom)));
    } catch (e) { /* abaikan */ }
  }

  let kolomTerpilih = muatKolomBarang();
  const wadahTabel = h('div');

  function modalAturKolom() {
    const tmpKolom = new Set(kolomTerpilih);

    const daftarChecklist = h('div', { class: 'grid g2', style: { gap: '8px' } }, SEMUA_KOLOM_BARANG.map(function (item) {
      const aktif = item.wajib || tmpKolom.has(item.id);
      const cb = h('input', {
        type: 'checkbox',
        checked: aktif,
        disabled: !!item.wajib,
        style: { width: '16px', height: '16px', accentColor: 'var(--teal)' },
        onchange: function () {
          if (cb.checked) tmpKolom.add(item.id);
          else tmpKolom.delete(item.id);
        }
      });
      return h('label', {
        class: 'row',
        style: {
          padding: '8px 10px',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          background: item.wajib ? 'var(--subtle)' : '#fff',
          cursor: item.wajib ? 'not-allowed' : 'pointer',
          gap: '8px',
          fontSize: '13px'
        }
      }, cb, h('span', { class: 'grow' }, item.judul), item.wajib ? h('span', { class: 'small muted' }, 'Wajib') : null);
    }));

    const btnReset = h('button', {
      class: 'btn ghost',
      type: 'button',
      onclick: function () {
        kolomTerpilih = new Set(defaultKolomIds);
        simpanKolomBarang(kolomTerpilih);
        d.tutup();
        renderTabelBarang();
        toast('Tampilan kolom & filter dikembalikan ke default.', 'ok');
      }
    }, icon('refresh', 15), 'Reset Default');

    const btnTerapkan = h('button', {
      class: 'btn primary',
      type: 'button',
      onclick: function () {
        SEMUA_KOLOM_BARANG.forEach(function (c) { if (c.wajib) tmpKolom.add(c.id); });
        kolomTerpilih = tmpKolom;
        simpanKolomBarang(kolomTerpilih);
        d.tutup();
        renderTabelBarang();
        toast('Pengaturan kolom & filter diterapkan.', 'ok');
      }
    }, icon('check', 16), 'Terapkan');

    const d = bukaDialog({
      judul: 'Atur Kolom Tabel Barang',
      sub: 'Pilih kolom yang ingin ditampilkan. Filter pencarian yang terkait otomatis ikut menyesuaikan.',
      lebar: 'wide',
      isi: daftarChecklist,
      aksi: [btnReset, h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), btnTerapkan]
    });
  }

 function renderTabelBarang() {
    const kolomAktif = SEMUA_KOLOM_BARANG.filter(function (c) { return c.wajib || kolomTerpilih.has(c.id); });
    const setFilterId = new Set();
    kolomAktif.forEach(function (c) {
      (c.filterIds || []).forEach(function (fid) { setFilterId.add(fid); });
    });
    const filterAktif = SEMUA_FILTER_BARANG.filter(function (f) { return setFilterId.has(f.id); });

    const btnAturTampilan = h('button', {
      class: 'btn outline sm',
      type: 'button',
      title: 'Tambah atau kurangi kolom tabel',
      onclick: modalAturKolom
    }, icon('sliders', 15), 'Atur Kolom (' + kolomAktif.length + ')');

    tabel = TabelData({
      kosong: 'Belum ada data barang.',
      cariPh: 'Cari nama, merk, kode barang, NUP, lokasi, atau keterangan…',
      cari: function (b) { return [b.namaBarang, b.merk, b.kodeBarang, b.nupBaru, b.nupLama, b.penggunaSaatIni, b.lokasiGedung, b.lokasiRuang, b.unit, b.keterangan, b.tglPerolehan].join(' '); },
      filter: filterAktif,
      kolom: kolomAktif
    });
tabel.set(data, true);

    pasang(wadahTabel, h('div', { class: 'card flush' },
      h('div', {
        class: 'row between wrap',
        style: { padding: '18px 24px 0', gap: '12px' }
      },
        h('div', null,
          h('h2', { class: 'card-title' }, 'Daftar Inventaris Barang BMN'),
          h('div', { class: 'sub' }, 'Menampilkan ' + kolomAktif.length + ' kolom aktif · ' + data.length + ' total barang')
        ),
        btnAturTampilan
      ),
      tabel.el
    ));
  }

  renderTabelBarang();

  const wadahKpiBarang = h('div');
  function renderKpiBarang() {
    pasang(wadahKpiBarang, h('div', { class: 'kpis' },
      mini('database', data.length, 'Total barang'),
      mini('eye', data.filter(function (b) { return b.status === 'Publik'; }).length, 'Berstatus Publik'),
      mini('lock', data.filter(function (b) { return b.status === 'Private'; }).length, 'Berstatus Private'),
      mini('laptop', data.filter(function (b) { return b.penggunaSaatIni; }).length, 'Sedang digunakan')
    ));
  }
  renderKpiBarang();

 window._bmnSegarkanAktif = async function () {
    try {
      const baru = await muatMaster('DaftarBarang');
      data.splice(0, data.length, ...baru);
      renderKpiBarang();
      if (tabel) tabel.set(data, true);
      const subEl = wadahTabel.querySelector('.sub');
      if (subEl) {
        const jmlKolom = SEMUA_KOLOM_BARANG.filter(function (c) { return c.wajib || kolomTerpilih.has(c.id); }).length;
        subEl.textContent = 'Menampilkan ' + jmlKolom + ' kolom aktif · ' + data.length + ' total barang';
      }
    } catch (e) { /* abaikan galat latar belakang */ }
  };

  pasang(konten,
    kepalaHalaman('Master Data Inventaris Barang BMN', 'Registrasi aset, lokasi, dan kontrol visibilitas. Barang berstatus Publik tampil di form peminjaman; Private disembunyikan.', [
      h('button', { class: 'btn light', type: 'button', onclick: function () { ModalImporBarang(); } }, icon('upload', 16), 'Impor Data'),
      h('button', { class: 'btn primary', type: 'button', onclick: function () { FormBarang(null); } }, icon('plus', 16), 'Tambah Barang')]),
    wadahKpiBarang,
    wadahTabel);
}

async function cekDanHapusBarang(b) {
  let res;
  try {
    res = await denganLayar('Memeriksa linimasa transaksi barang…', function () {
      return api('barang.riwayat', { barangId: b.id });
    });
  } catch (e) {
    toast(e.message, 'err');
    return;
  }

  const riwayat = (res && res.riwayat) || [];
  if (!riwayat.length) {
    hapusMaster('DaftarBarang', b, segarkanDiamDiam);
    return;
  }

  const warnaJenis = {
    Peminjaman: 'b-amber',
    Pemindahan: 'b-blue',
    Penggunaan: 'b-teal',
    Pengembalian: 'b-green'
  };

  const daftarLinimasa = h('div', {
    class: 'stack gap-sm',
    style: { maxHeight: '340px', overflowY: 'auto', paddingRight: '4px' }
  }, riwayat.map(function (item) {
    return h('div', {
      class: 'itemrow',
      style: { alignItems: 'flex-start', flexDirection: 'column', gap: '6px' }
    },
      h('div', { class: 'row between wrap', style: { width: '100%' } },
        h('div', { class: 'row wrap' },
          badge(item.jenis, warnaJenis[item.jenis] || ''),
          h('span', { class: 'mono strong', style: { fontSize: '12px' } }, item.kode || '—'),
          item.status ? badge(item.status) : null
        ),
        h('span', { class: 'small muted' }, tglPanjang(item.tanggal))
      ),
      h('div', { class: 'strong', style: { fontSize: '13px' } }, item.pihak || '—'),
      h('div', { class: 'sub' }, item.keterangan || '—'),
      item.kondisi ? h('div', { class: 'small muted' }, 'Kondisi tercatat: ', h('b', null, item.kondisi)) : null
    );
  }));

  const btnHapusDisabled = h('button', {
    class: 'btn danger',
    type: 'button',
    disabled: true,
    title: 'Tidak dapat dihapus karena barang memiliki riwayat transaksi',
    style: { opacity: '0.45', cursor: 'not-allowed' }
  }, icon('lock', 15), 'Hapus Barang (Terkunci)');

  const d = bukaDialog({
    judul: 'Barang Tidak Dapat Dihapus',
    sub: (b.namaBarang || 'Aset BMN') + (b.nupBaru || b.nupLama ? ' • NUP: ' + (b.nupBaru || b.nupLama) : ''),
    lebar: 'wide',
    isi: h('div', { class: 'stack' },
      h('div', { class: 'alert a-warn' },
        icon('alert'),
        h('div', null,
          h('b', null, 'Penghapusan diblokir karena barang ini tercatat dalam ' + riwayat.length + ' transaksi.'),
          h('div', { class: 'small mt-sm' }, 'Untuk menjaga keutuhan arsip & rekam jejak aset BMN, barang yang memiliki linimasa transaksi tidak diperbolehkan untuk dihapus. Jika barang sudah tidak layak pakai, ubah kondisinya menjadi ', h('b', null, 'Rusak Berat'), ' dan statusnya ke ', h('b', null, 'Private'), '.')
        )
      ),
      h('div', null,
        h('div', { class: 'row between mb' },
          h('div', { class: 'lbl' }, 'Linimasa Transaksi Terkait (' + riwayat.length + ' catatan)'),
          h('span', { class: 'small muted' }, 'Urutan terbaru di atas')
        ),
        daftarLinimasa
      )
    ),
    aksi: [
      h('button', { class: 'btn primary', type: 'button', onclick: function () { d.tutup(); } }, 'Mengerti, Tutup'),
      btnHapusDisabled
    ]
  });
}

async function ModalRiwayatBarang(b) {
  let res;
  try {
    res = await denganLayar('Memuat kartu kendali aset…', function () {
      return api('barang.riwayat', { barangId: b.id });
    });
  } catch (e) {
    toast(e.message, 'err');
    return;
  }

  const info = res.barang || {};
  const riwayat = res.riwayat || [];

  const warnaJenis = {
    Peminjaman: 'b-amber',
    Pemindahan: 'b-blue',
    Penggunaan: 'b-teal',
    Pengembalian: 'b-green'
  };

  const badgeStatusSaatIni =
    info.statusSaatIni === 'Tersedia' ? badge('Tersedia', 'b-green') :
    info.statusSaatIni === 'Sedang Digunakan' ? badge('Sedang Digunakan', 'b-teal') :
    badge(info.statusSaatIni || 'Aktif', 'b-amber');

  const kartuIdentitas = h('div', {
    class: 'card compact',
    style: { background: 'var(--subtle)', boxShadow: 'none', border: '1px solid var(--border)' }
  },
    h('div', { class: 'row between wrap mb' },
      h('div', null,
        h('div', { class: 'eyebrow' }, 'Identitas & Posisi Aset Saat Ini'),
        h('h3', { style: { margin: '2px 0' } }, info.namaBarang || b.namaBarang),
        h('div', { class: 'sub' }, (info.merk || 'Tanpa Merk') + ' • Kode: ' + (info.kodeBarang || '—') + ' • NUP: ' + (info.nup || '—'))
      ),
      badgeStatusSaatIni
    ),
    h('div', { class: 'grid g2', style: { gap: '10px 20px' } },
      h('div', null,
        h('div', { class: 'small muted' }, 'Lokasi Penyimpanan'),
        h('div', { class: 'strong' }, info.lokasi || '—')
      ),
      h('div', null,
        h('div', { class: 'small muted' }, 'Kondisi Terakhir'),
        h('div', null, badge(info.kondisi || 'Baik'))
      ),
      h('div', null,
        h('div', { class: 'small muted' }, 'Unit Pengelola'),
        h('div', null, info.unit || '—')
      ),
      h('div', null,
        h('div', { class: 'small muted' }, 'Keterangan Status'),
        h('div', { class: 'strong' }, info.detailStatus || '—')
      )
    )
  );

  const daftarTimeline = riwayat.length
    ? h('div', { class: 'stack gap-sm' }, riwayat.map(function (item) {
        return h('div', {
          class: 'itemrow',
          style: { alignItems: 'flex-start', flexDirection: 'column', gap: '6px' }
        },
          h('div', { class: 'row between wrap', style: { width: '100%' } },
            h('div', { class: 'row wrap' },
              badge(item.jenis, warnaJenis[item.jenis] || ''),
              h('span', { class: 'mono strong', style: { fontSize: '12px' } }, item.kode || '—'),
              item.status ? badge(item.status) : null
            ),
            h('span', { class: 'small muted' }, tglPanjang(item.tanggal))
          ),
          h('div', { class: 'strong', style: { fontSize: '13px' } }, item.pihak || '—'),
          h('div', { class: 'sub' }, item.keterangan || '—'),
          item.kondisi ? h('div', { class: 'small muted' }, 'Kondisi tercatat: ', h('b', null, item.kondisi)) : null
        );
      }))
    : kosongView('Belum ada riwayat transaksi untuk barang ini.', 'clock');

  const d = bukaDialog({
    judul: 'Kartu Kendali & Riwayat Aset',
    sub: 'Jejak audit peminjaman, pemindahan, penggunaan, dan pengembalian BMN',
    lebar: 'wide',
    isi: h('div', { class: 'stack' },
      kartuIdentitas,
      h('div', null,
        h('div', { class: 'row between mb' },
          h('div', { class: 'lbl' }, 'Linimasa Transaksi (' + riwayat.length + ' catatan)'),
          h('span', { class: 'small muted' }, 'Urutan terbaru di atas')
        ),
        daftarTimeline
      )
    ),
    aksi: [
      h('button', {
        class: 'btn ghost noprint',
        type: 'button',
        onclick: function () {
          const esc = function (s) {
            return String(s == null ? '—' : s)
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');
          };
          const barisHtml = riwayat.length
            ? riwayat.map(function (it, idx) {
                return '<tr>' +
                  '<td style="text-align:center">' + (idx + 1) + '</td>' +
                  '<td>' + esc(tglPanjang(it.tanggal)) + '</td>' +
                  '<td><b>' + esc(it.jenis) + '</b><br><span style="font-size:11px;color:#475569">' + esc(it.status) + '</span></td>' +
                  '<td style="font-family:monospace">' + esc(it.kode) + '</td>' +
                  '<td>' + esc(it.pihak) + '</td>' +
                  '<td>' + esc(it.keterangan) + (it.kondisi ? '<br><small>Kondisi: <b>' + esc(it.kondisi) + '</b></small>' : '') + '</td>' +
                '</tr>';
              }).join('')
            : '<tr><td colspan="6" style="text-align:center;color:#64748b">Belum ada riwayat transaksi untuk barang ini.</td></tr>';

          const w = window.open('', '_blank', 'width=900,height=700');
          if (!w) { toast('Izinkan pop-up pada browser untuk mencetak kartu kendali.', 'warn'); return; }
          w.document.write(
            '<!doctype html><html><head><meta charset="utf-8"><title>Kartu Kendali Aset - ' + esc(info.namaBarang || b.namaBarang) + '</title>' +
            '<style>' +
              '@page{size:A4 portrait;margin:14mm;}' +
              'body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#0f172a;margin:0;}' +
              '.kop{border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:flex-end;}' +
              '.kop h1{font-size:16px;margin:0;text-transform:uppercase;}' +
              '.kop p{font-size:11px;margin:2px 0 0;color:#475569;}' +
              '.box{border:1px solid #cbd5e1;border-radius:6px;padding:10px 12px;margin-bottom:14px;background:#f8fafc;}' +
              '.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;}' +
              '.lbl{font-size:10px;color:#64748b;text-transform:uppercase;}' +
              '.val{font-weight:600;margin-top:1px;}' +
              'table{width:100%;border-collapse:collapse;font-size:11px;}' +
              'th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;vertical-align:top;}' +
              'th{background:#f1f5f9;font-weight:700;}' +
            '</style></head><body>' +
              '<div class="kop"><div><h1>Kartu Kendali &amp; Riwayat Aset BMN</h1><p>Politeknik Negeri Banyuwangi</p></div><div style="font-size:11px;color:#475569">Dicetak: ' + esc(tglPanjang(hariIniISO())) + '</div></div>' +
              '<div class="box"><div class="grid">' +
                '<div><div class="lbl">Nama Barang / Merk</div><div class="val">' + esc(info.namaBarang || b.namaBarang) + ' (' + esc(info.merk || '—') + ')</div></div>' +
                '<div><div class="lbl">Kode Barang / NUP</div><div class="val" style="font-family:monospace">' + esc(info.kodeBarang || '—') + ' / ' + esc(info.nup || '—') + '</div></div>' +
                '<div><div class="lbl">Lokasi Penyimpanan</div><div class="val">' + esc(info.lokasi || '—') + '</div></div>' +
                '<div><div class="lbl">Unit Pengelola</div><div class="val">' + esc(info.unit || '—') + '</div></div>' +
                '<div><div class="lbl">Kondisi Terakhir</div><div class="val">' + esc(info.kondisi || 'Baik') + '</div></div>' +
                '<div><div class="lbl">Status Saat Ini</div><div class="val">' + esc(info.statusSaatIni || 'Tersedia') + ' — ' + esc(info.detailStatus || '') + '</div></div>' +
              '</div></div>' +
              '<div style="font-weight:700;margin-bottom:6px">Linimasa Transaksi (' + riwayat.length + ' catatan)</div>' +
              '<table><thead><tr><th style="width:28px;text-align:center">No</th><th style="width:110px">Tanggal</th><th style="width:95px">Jenis</th><th style="width:120px">Nomor Surat</th><th style="width:160px">Pihak Terkait</th><th>Keterangan</th></tr></thead><tbody>' + barisHtml + '</tbody></table>' +
            '</body></html>'
          );
          w.document.close();
          w.focus();
          setTimeout(function () { w.print(); w.close(); }, 250);
        }
      }, icon('printer', 16), 'Cetak Kartu Kendali'),
      h('button', { class: 'btn primary noprint', type: 'button', onclick: function () { d.tutup(); } }, 'Tutup')
    ]
  });
}

async function FormBarang(b) {
let m;
  try { 
    const r = await denganLayar('Memuat form...', function() {
      return Promise.all([muatMaster('Gedung'), muatMaster('Ruang'), muatMaster('Unit'), muatMaster('DaftarBarang')]);
    });
    m = { gedung: r[0], ruang: r[1], unit: r[2].map(function (u) { return u.nama; }), barang: r[3] || [] }; 
  } catch (e) { toast(e.message, 'err'); return; }

  b = b || { status: 'Publik', kondisi: 'Baik' };
 const unitKontrol = m.unit.length ? fSelect('unit', m.unit, b.unit || '', { ph: 'Pilih unit' }) : fInput('unit', { value: b.unit });
  const ruang = h('select', {
    class: 'input',
    name: 'lokasiRuang',
    'aria-label': 'Lokasi ruang',
    onchange: function () {
      const cocokRuang = m.ruang.filter(function (r) {
        return r.namaGedung === gedung.value && r.namaRuangan === ruang.value;
      })[0];
      if (cocokRuang && cocokRuang.unit) {
        unitKontrol.value = cocokRuang.unit;
      }
    }
  });
  const isiRuang = function (g, pilih) {
    kosongkan(ruang); ruang.appendChild(h('option', { value: '' }, 'Pilih ruang'));
    m.ruang.filter(function (r) { return r.namaGedung === g; }).forEach(function (r) { ruang.appendChild(h('option', { value: r.namaRuangan, selected: r.namaRuangan === pilih }, r.namaRuangan)); });
    if (pilih && !m.ruang.some(function (r) { return r.namaGedung === g && r.namaRuangan === pilih; })) ruang.appendChild(h('option', { value: pilih, selected: true }, pilih));
    ruang.value = pilih || '';
  };
  const gedung = fSelect('lokasiGedung', m.gedung.map(function (g) { return g.nama; }), b.lokasiGedung || '', { ph: 'Pilih gedung', onUbah: function (e) { isiRuang(e.target.value, ''); } });
  isiRuang(b.lokasiGedung, b.lokasiRuang);
  const form = h('div', { class: 'stack' },
    h('div', { class: 'grid g2' }, fField('Kode Barang', fInput('kodeBarang', { value: b.kodeBarang, kelas: 'mono', ph: '3.05.02.01.003' })), fField('Nama Barang', fInput('namaBarang', { value: b.namaBarang, max: 150 }), { wajib: true })),
    h('div', { class: 'grid g2' }, fField('NUP Lama', fInput('nupLama', { value: b.nupLama, kelas: 'mono' })), fField('NUP Baru', fInput('nupBaru', { value: b.nupBaru, kelas: 'mono' }))),
    h('div', { class: 'grid g2' }, fField('Merk / Tipe', fInput('merk', { value: b.merk })), fField('Tanggal Perolehan', fInput('tglPerolehan', { type: 'date', value: b.tglPerolehan }))),
   (function () {
      const selKondisi = fSelect('kondisi', KONDISI_LIST, b.kondisi || 'Baik');
      const selStatus = fSelect('status', ['Publik', 'Private'], (b.kondisi && b.kondisi !== 'Baik') ? 'Private' : (b.status || 'Publik'));
      const sinkronStatus = function () {
        if (selKondisi.value !== 'Baik') {
          selStatus.value = 'Private';
          selStatus.disabled = true;
        } else {
          selStatus.disabled = false;
        }
      };
      sinkronStatus();
      selKondisi.addEventListener('change', sinkronStatus);
      return h('div', { class: 'grid g2' },
        fField('Kondisi', selKondisi),
        fField('Status', selStatus, { hint: 'Hanya barang kondisi Baik yang dapat berstatus Publik' })
      );
    })(),
    h('div', { class: 'grid g2' }, fField('Lokasi Gedung', gedung), fField('Lokasi Ruang', ruang)),
    fField('Unit', unitKontrol, { hint: 'Otomatis terisi sesuai unit ruangan jika tersedia di Data Master Ruang' }),
    fField('Keterangan', fArea('keterangan', { value: b.keterangan })),
    b.penggunaSaatIni ? h('div', { class: 'alert a-info' }, icon('info'), h('div', null, 'Pengguna saat ini: ' + b.penggunaSaatIni + '. Kolom ini dikelola otomatis oleh transaksi Penggunaan.')) : null);
  const simpan = h('button', { class: 'btn primary', type: 'button' }, icon('check', 16), 'Simpan');
 const d = bukaDialog({ judul: b.id ? 'Ubah Data Barang' : 'Tambah Barang BMN', drawer: true, kunci: true, isi: form, aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan] });
simpan.addEventListener('click', async function () {
    const v = ambilNilai(form); if (b.id) v.id = b.id;
    if (v.kondisi !== 'Baik') v.status = 'Private';
    if (!v.namaBarang) { toast('Nama barang wajib diisi.', 'err'); return; }

    const kodeInp = String(v.kodeBarang || '').trim().toLowerCase();
    const nupInp = String(v.nupBaru || v.nupLama || '').trim().toLowerCase();
    if (kodeInp && nupInp) {
      const ganda = m.barang.filter(function (x) {
        if (b.id && String(x.id) === String(b.id)) return false;
        const kx = String(x.kodeBarang || '').trim().toLowerCase();
        const nx = String(x.nupBaru || x.nupLama || '').trim().toLowerCase();
        return kx === kodeInp && nx === nupInp;
      })[0];
      if (ganda) {
        toast('Duplikasi terdeteksi: Kode Barang ' + v.kodeBarang + ' dengan NUP ' + (v.nupBaru || v.nupLama) + ' sudah terdaftar atas nama "' + ganda.namaBarang + '".', 'err');
        return;
      }
    }

   const r = await jalankan(simpan, function () { return simpanMaster('DaftarBarang', v); }, 'Data barang tersimpan.');
    if (r) { d.tutup(); segarkanDiamDiam(); }
  });
}

// ---------- impor CSV ----------
const PETA_KOLOM = { kodebarang: 'kodeBarang', namabarang: 'namaBarang', nuplama: 'nupLama', nupbaru: 'nupBaru', merk: 'merk', tglperolehan: 'tglPerolehan', kondisi: 'kondisi', lokasigedung: 'lokasiGedung', lokasiruang: 'lokasiRuang', unit: 'unit', keterangan: 'keterangan', status: 'status' };
function parseCsv(teks) {
  const baris = [], first = teks.split('\n')[0] || '';
  const delim = first.split(';').length > first.split(',').length ? ';' : ',';
  let cur = [], f = '', q = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (q) { if (c === '"') { if (teks[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === delim) { cur.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; cur.push(f); f = ''; if (cur.some(function (x) { return x !== ''; })) baris.push(cur); cur = []; }
    else f += c;
  }
  cur.push(f); if (cur.some(function (x) { return x !== ''; })) baris.push(cur);
  return baris;
}
function csvKeObjek(teks) {
  const baris = parseCsv(teks.replace(/^\uFEFF/, ''));
  if (baris.length < 2) throw new Error('Berkas harus memiliki baris judul dan minimal satu baris data.');
  const kunci = baris[0].map(function (x) { return PETA_KOLOM[String(x).toLowerCase().replace(/[^a-z]/g, '')] || null; });
  if (kunci.indexOf('namaBarang') < 0) throw new Error('Kolom "Nama Barang" tidak ditemukan pada baris judul.');
  return baris.slice(1).map(function (r) { const o = {}; kunci.forEach(function (k, i) { if (k) o[k] = (r[i] || '').trim(); }); return o; });
}
function ModalImporBarang() {
  let rows = null;
  const info = h('div'), file = h('input', { type: 'file', accept: '.csv,text/csv', class: 'hide' });
  const zona = h('div', { class: 'dropzone', tabindex: '0', role: 'button' }, icon('upload', 28), h('div', { class: 'strong mt-sm' }, 'Pilih berkas CSV'), h('div', { class: 'sub' }, 'Judul kolom: Kode Barang, Nama Barang, NUP Lama, NUP Baru, Merk, Tgl Perolehan, Kondisi, Lokasi Gedung, Lokasi Ruang, Unit, Keterangan, Status'));
  zona.addEventListener('click', function () { file.click(); });
  file.addEventListener('change', async function () {
    try { rows = csvKeObjek(await bacaTeks(file.files[0])); pasang(info, h('div', { class: 'alert a-info' }, icon('check'), h('div', null, rows.length + ' baris siap diimpor. Barang dengan Kode Barang + NUP Baru yang sama akan dilewati.'))); }
    catch (e) { rows = null; pasang(info, h('div', { class: 'alert a-error' }, icon('alert'), e.message)); }
  });
  const kirim = h('button', { class: 'btn primary', type: 'button' }, icon('upload', 16), 'Impor');
  const d = bukaDialog({
    judul: 'Impor Data Barang', sub: 'Maksimal 500 baris per impor', lebar: 'wide',
    isi: h('div', { class: 'stack' }, zona, file, info,
      h('button', { class: 'btn ghost', type: 'button', onclick: function () { unduhTeks('template-impor-barang.csv', 'Kode Barang,Nama Barang,NUP Lama,NUP Baru,Merk,Tgl Perolehan,Kondisi,Lokasi Gedung,Lokasi Ruang,Unit,Keterangan,Status\n3.05.02.01.010,Laptop Contoh,,000500,Merk Contoh,2024-01-15,Baik,Gedung A,Ruang Perlengkapan BMN,Bagian Umum,,Publik\n'); } }, icon('download', 16), 'Unduh template CSV')),
    aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), kirim]
  });
  kirim.addEventListener('click', async function () {
    if (!rows) { toast('Pilih berkas CSV yang valid terlebih dulu.', 'err'); return; }
    const r = await jalankan(kirim, function () { return api('barang.impor', { rows: rows }); });
    if (r && r !== true) {
      toast(r.ditambah + ' barang diimpor, ' + r.dilewati + ' dilewati' + (r.galat.length ? ', ' + r.galat.length + ' galat' : '') + '.', r.galat.length ? 'warn' : 'ok');
      if (r.galat.length) pasang(info, h('div', { class: 'alert a-warn' }, icon('alert'), h('div', null, r.galat.map(function (g) { return h('div', null, g); }))));
      else { d.tutup(); AdminRender(); }
    }
  });
}

// ============================================================
// DATA MASTER (tab)
// ============================================================
const MASTER_CFG = {
DaftarPegawai: { judul: 'Pegawai', kolom: [['nama', 'Nama'], ['status', 'Status'], ['nip', 'NIP', 1], ['jabatan', 'Jabatan']],
  form: [{ k: 'nama', l: 'Nama', w: 1 }, { k: 'status', l: 'Status', t: 'sel', o: ['NIP', 'NIPPPK', 'ID'], w: 1 }, { k: 'nip', l: 'NIP', w: 1, mono: 1 }, { k: 'jabatan', l: 'Jabatan' }] },
  Unit: { judul: 'Unit', kolom: [['nama', 'Nama Unit']], form: [{ k: 'nama', l: 'Nama Unit', w: 1 }] },
  Gedung: { judul: 'Gedung', kolom: [['nama', 'Nama Gedung']], form: [{ k: 'nama', l: 'Nama Gedung', w: 1 }] },
Ruang: { judul: 'Ruang', kolom: [['namaGedung', 'Gedung'], ['lantai', 'Lantai'], ['noRuangan', 'No. Ruangan'], ['kodeRuangan', 'Kode', 1], ['namaRuangan', 'Nama Ruangan'], ['penanggungJawab', 'Penanggung Jawab'], ['unit', 'Unit'], ['kategoriRuang', 'Kategori']],
    form: [{ k: 'namaGedung', l: 'Gedung', t: 'ref', ref: 'Gedung', w: 1 }, { k: 'lantai', l: 'Lantai' }, { k: 'noRuangan', l: 'No. Ruangan' }, { k: 'kodeRuangan', l: 'Kode Ruangan', mono: 1 }, { k: 'namaRuangan', l: 'Nama Ruangan', w: 1 },
      { k: 'penanggungJawab', l: 'Nama Penanggung Jawab', t: 'ref', ref: 'DaftarPegawai' }, { k: 'unit', l: 'Unit', t: 'ref', ref: 'Unit' }, { k: 'kategoriRuang', l: 'Kategori Ruang', t: 'ref', ref: 'KategoriRuang' }, { k: 'keterangan', l: 'Keterangan', t: 'area' }] },
  KategoriRuang: { judul: 'Kategori Ruang', kolom: [['nama', 'Kategori Ruang']], form: [{ k: 'nama', l: 'Kategori Ruang', w: 1 }] }
};
const MASTER_URUT = ['DaftarPegawai', 'Unit', 'Gedung', 'Ruang', 'KategoriRuang'];
let masterTab = 'DaftarPegawai';

async function HalMaster(konten) {
  const cfg = MASTER_CFG[masterTab];
  let data;
  try { data = await muatMaster(masterTab); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const tabs = h('div', { class: 'tabs' }, MASTER_URUT.map(function (n) { return h('button', { type: 'button', class: n === masterTab ? 'on' : '', onclick: function () { masterTab = n; AdminRender(); } }, MASTER_CFG[n].judul); }));
  const tabel = TabelData({
    kosong: 'Belum ada data ' + cfg.judul.toLowerCase() + '.', cariPh: 'Cari ' + cfg.judul.toLowerCase() + '…',
    kolom: [{ judul: 'No', render: function (r) { return r.id; }, kelas: 'code' }].concat(cfg.kolom.map(function (c) { return { judul: c[1], kelas: c[2] ? 'code' : '', render: function (r) { return r[c[0]]; } }; }),
      [{ judul: 'Aksi', kelas: 'right', render: function (r) { return h('div', { class: 'acts' }, iconAksi('edit', 'Ubah', function () { FormMaster(masterTab, r); }), iconAksi('trash', 'Hapus', function () { hapusMaster(masterTab, r, segarkanDiamDiam); }, true)); } }])
  });
  tabel.set(data);
  const kartuMaster = kartuTabel(tabel, 'Daftar ' + cfg.judul, data.length + ' data');
  window._bmnSegarkanAktif = async function () {
    try {
      const baru = await muatMaster(masterTab);
      tabel.set(baru, true);
      const subEl = kartuMaster.querySelector('.sub');
      if (subEl) subEl.textContent = baru.length + ' data';
    } catch (e) { /* abaikan */ }
  };
  pasang(konten, kepalaHalaman('Data Master Sistem', 'Pegawai, unit, gedung, ruang, dan kategori ruang. Data ini menjadi pilihan di seluruh formulir transaksi.', [
    h('button', { class: 'btn primary', type: 'button', onclick: function () { FormMaster(masterTab, null); } }, icon('plus', 16), 'Tambah ' + cfg.judul)]),
    tabs, kartuMaster);
}

async function FormMaster(nama, rec) {
  
  const cfg = MASTER_CFG[nama], ref = {};
  const perlu = Array.from(new Set(cfg.form.filter(function (f) { return f.t === 'ref'; }).map(function (f) { return f.ref; })));
try { 
    if (perlu.length > 0) {
      await denganLayar('Memuat form...', async function() {
        await Promise.all(perlu.map(async function (r) { 
          ref[r] = (await muatMaster(r)).map(function (x) { return x.nama; }); 
        }));
      });
    }
  } catch (e) { toast(e.message, 'err'); return; }
  rec = rec || {};
  const kontrol = cfg.form.map(function (f) {
    let el;
    if (f.t === 'sel') el = fSelect(f.k, f.o, rec[f.k] || f.o[0]);
    else if (f.t === 'ref') el = ref[f.ref].length ? fSelect(f.k, ref[f.ref], rec[f.k] || '', { ph: 'Pilih ' + f.l.toLowerCase() }) : fInput(f.k, { value: rec[f.k] });
    else if (f.t === 'area') el = fArea(f.k, { value: rec[f.k] });
    else el = fInput(f.k, { value: rec[f.k], kelas: f.mono ? 'mono' : '', max: 200 });
    return fField(f.l, el, { wajib: !!f.w });
  });
  const form = h('div', { class: 'stack' }, kontrol);
  const simpan = h('button', { class: 'btn primary', type: 'button' }, icon('check', 16), 'Simpan');
const d = bukaDialog({ judul: (rec.id ? 'Ubah ' : 'Tambah ') + cfg.judul, kunci: true, isi: form, aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan] }); 
  simpan.addEventListener('click', async function () {
    const v = ambilNilai(form); if (rec.id) v.id = rec.id;
    const r = await jalankan(simpan, function () { return simpanMaster(nama, v); }, 'Data tersimpan.');
    if (r) { d.tutup(); segarkanDiamDiam(); }
  });
}

// ============================================================
// ARSIP DOKUMEN
// ============================================================
async function HalArsip(konten) {
  let data;
  try { data = await api('arsip.list', {}); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const tabel = TabelData({
    kosong: 'Belum ada arsip scan.', cariPh: 'Cari kode transaksi atau nama berkas…',
    cari: function (r) { return r.kodeTransaksi + ' ' + r.namaFile + ' ' + r.oleh; },
    filter: [{ kunci: 'j', label: 'Semua jenis', opsi: Object.keys(JENIS_LABEL).map(function (j) { return JENIS_LABEL[j]; }), cocok: function (r, v) { return r.jenis === v; } }],
    kolom: [
      { judul: 'Kode Transaksi', kelas: 'code', render: function (r) { return r.kodeTransaksi; } },
      { judul: 'Jenis', render: function (r) { return badge(r.jenis, 'b-teal'); } },
      { judul: 'Nama Berkas', render: function (r) { return h('span', { class: 'mono', style: { fontSize: '12px' } }, r.namaFile); } },
      { judul: 'Tgl Unggah', render: function (r) { return tglPendek(String(r.tglUnggah).slice(0, 10)); } },
      { judul: 'Diunggah Oleh', render: function (r) { return r.oleh; } },
      { judul: 'Aksi', kelas: 'right', render: function (r) { return h('div', { class: 'acts' }, iconAksi('download', 'Unduh', async function () {
        try { const f = await denganLayar('Mengambil berkas…', function () { return api('arsip.unduh', { id: r.id }); }); unduhBase64(f.namaFile, f.mime, f.base64); } catch (e) { toast(e.message, 'err'); }
      }), iconAksi('trash', 'Hapus', async function () {
        if (!(await konfirmasi({ judul: 'Hapus arsip?', pesan: 'Berkas ' + r.namaFile + ' akan dihapus.', bahaya: true, ya: 'Ya, hapus' }))) return;
        try { await api('arsip.hapus', { id: r.id }); toast('Arsip dihapus.', 'ok'); segarkanDiamDiam(); } catch (e) { toast(e.message, 'err'); }
      }, true)); } }
    ]
  });
  tabel.set(data);
  const kartuArsip = kartuTabel(tabel, 'Arsip Dokumen', data.length + ' berkas');
  window._bmnSegarkanAktif = async function () {
    try {
      const baru = await api('arsip.list', {});
      data.splice(0, data.length, ...baru);
      tabel.set(data, true);
      const subEl = kartuArsip.querySelector('.sub');
      if (subEl) subEl.textContent = baru.length + ' berkas';
    } catch (e) { /* abaikan */ }
  };
  pasang(konten, kepalaHalaman('Repositori Arsip Berita Acara & Surat Resmi', 'Hasil scan surat bertanda tangan basah. Pengunggahan bersifat opsional.', [
    h('button', { class: 'btn primary', type: 'button', onclick: function () { ModalArsipUnggah({ onSelesai: segarkanDiamDiam }); } }, icon('upload', 16), 'Unggah Scan Surat Baru')]),
    kartuArsip);
}

// ============================================================
// KELOLA USER (Admin Master) + TEMPLATE DOKUMEN
// ============================================================
function tampilkanSandi(judul, pesan, username, sandi) {
  const d = bukaDialog({ judul: judul, kunci: true, isi: h('div', { class: 'stack' }, h('div', { class: 'alert a-warn' }, icon('alert'), h('div', null, pesan)),
    h('div', { class: 'codebox' }, h('div', { class: 'eyebrow' }, 'Username: ' + username), h('div', { class: 'val' }, sandi), h('button', { class: 'btn outline block', type: 'button', onclick: function () { salin(sandi); } }, icon('copy', 16), 'Salin kata sandi'))),
    aksi: [h('button', { class: 'btn primary', type: 'button', onclick: function () { d.tutup(); } }, 'Sudah saya catat')] });
}
async function HalUser(konten) {
  let users;
  try { users = await api('user.list', {}); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  const me = Sesi.ambil().me;
  const tabel = TabelData({
    kosong: 'Belum ada pengguna.', cariPh: 'Cari nama atau username…', cari: function (u) { return u.nama + ' ' + u.username; },
    kolom: [
      { judul: 'Nama', render: function (u) { return h('div', null, h('div', { class: 'strong' }, u.nama), h('div', { class: 'small mono' }, u.username)); } },
      { judul: 'Peran', render: function (u) { return badge(u.peran); } },
      { judul: 'Dibuat', render: function (u) { return tglPendek(String(u.dibuat).slice(0, 10)); } },
      { judul: 'Aktif', render: function (u) {
        return saklar(u.aktif === 'Ya', async function (btn) {
          const baru = u.aktif !== 'Ya';
          const r = await jalankan(btn, function () { return api('user.aktif', { id: u.id, aktif: baru }); }, baru ? 'Pengguna diaktifkan.' : 'Pengguna dinonaktifkan.');
          if (r) AdminRender();
        }, 'Aktif ' + u.username);
      } },
      { judul: 'Aksi', kelas: 'right', render: function (u) { return h('div', { class: 'acts' }, iconAksi('edit', 'Ubah', function () { FormUser(u); }), iconAksi('key', 'Reset kata sandi', async function () {
        if (!(await konfirmasi({ judul: 'Reset kata sandi?', pesan: 'Kata sandi ' + u.username + ' akan diganti dan sesi loginnya diakhiri.', ya: 'Ya, reset' }))) return;
        try { const r = await api('user.reset', { id: u.id }); tampilkanSandi('Kata Sandi Baru', 'Berikan sandi ini kepada pengguna. Sandi hanya tampil sekali.', r.username, r.sandiBaru); } catch (e) { toast(e.message, 'err'); }
      }, false)); } }
    ]
  });
  tabel.set(users);
  pasang(konten,
    kepalaHalaman('Kelola User', 'Halaman ini hanya dapat diakses Admin Master. Operator tidak dapat menambah pengguna.', [
      h('button', { class: 'btn primary', type: 'button', onclick: function () { FormUser(null); } }, icon('plus', 16), 'Tambah User')]),
    kartuTabel(tabel, 'Daftar Akun Pengguna', 'Anda masuk sebagai ' + me.nama));
}

function FormUser(u) {
  const form = h('div', { class: 'stack' },
    u ? null : fField('Username', fInput('username', { max: 30, ph: 'huruf kecil, angka, titik, strip' }), { wajib: true }),
    fField('Nama lengkap', fInput('nama', { value: u && u.nama, max: 100 }), { wajib: true }),
    fField('Peran', fSelect('peran', ['Operator BMN', 'Admin Master'], (u && u.peran) || 'Operator BMN'), { wajib: true }),
    u ? null : fField('Kata sandi awal', h('input', { class: 'input', name: 'password', type: 'password', autocomplete: 'new-password' }), { hint: 'Kosongkan agar dibuat otomatis (ditampilkan sekali).' }));
  const simpan = h('button', { class: 'btn primary', type: 'button' }, icon('check', 16), 'Simpan');
  const d = bukaDialog({ judul: u ? 'Ubah Pengguna' : 'Tambah Pengguna', kunci: true, isi: form, aksi: [h('button', { class: 'btn outline', type: 'button', onclick: function () { d.tutup(); } }, 'Batal'), simpan] });
  simpan.addEventListener('click', async function () {
    const v = ambilNilai(form); if (u) v.id = u.id;
    const r = await jalankan(simpan, function () { return api('user.simpan', v); }, u ? 'Pengguna diperbarui.' : 'Pengguna ditambahkan.');
    if (r) { d.tutup(); if (r !== true && r.sandiAwal) tampilkanSandi('Kata Sandi Awal', 'Kata sandi dibuat otomatis. Berikan kepada pengguna; hanya tampil sekali.', r.username, r.sandiAwal); AdminRender(); }
  });
}

// ============================================================
// TEMPLATE SURAT & LAPORAN DI GOOGLE DRIVE (Halaman Terpisah)
// ============================================================
async function HalTemplate(konten) {
  let tpl;
  try { tpl = await api('template.status', {}); } catch (e) { pasang(konten, kartuGalat(e, AdminRender)); return; }
  pasang(konten,
    kepalaHalaman('Template Surat & Laporan', 'Kelola tautan template Google Docs di Google Drive untuk pencetakan berita acara, surat izin, dan laporan otomatis.'),
    PanelTemplate(tpl)
  );
}

if (typeof HALAMAN_ADMIN !== 'undefined') {
  HALAMAN_ADMIN.template = HalTemplate;
}

const PLACEHOLDER = '{{KODE}} {{NAMA}} {{NIP}} {{STATUS}} {{JABATAN}} {{UNIT_KERJA}} {{TUJUAN}} {{HARI}} {{TGL}} {{BULAN}} {{TAHUN}} {{TANGGAL}} {{TGL_PINJAM}} {{TGL_KEMBALI}} {{JUMLAH_BARANG}} {{NAMA_BARANG}} {{NUP}} {{MERK}} {{KONDISI}} {{OPERATOR}} {{TANGGAL_CETAK}}';
function PanelTemplate(daftar) {
  const baris = daftar.map(function (t) {
    const inp = h('input', { class: 'input mono', placeholder: 'Tempel ID atau tautan Google Docs', 'aria-label': t.label, style: { fontSize: '12px' } });
    const simpan = h('button', { class: 'btn sm primary', type: 'button' }, icon('check', 14), 'Simpan');
    simpan.addEventListener('click', async function () {
      if (!inp.value.trim()) { toast('Tempel ID atau tautan dokumen terlebih dulu.', 'err'); return; }
      const r = await jalankan(simpan, function () { return api('template.simpan', { kunci: t.kunci, nilai: inp.value.trim() }); });
      if (r && r !== true) { toast('Template tersimpan' + (r.nama ? ': ' + r.nama : '') + '.', 'ok'); AdminRender(); }
    });

    const btnEdit = (t.ada && t.urlEdit)
      ? h('a', {
          class: 'btn sm outline',
          href: t.urlEdit,
          target: '_blank',
          rel: 'noopener noreferrer',
          title: 'Buka file Google Docs di tab baru untuk mengedit template'
        }, icon('edit', 14), 'Edit Template ↗')
      : null;

    const hapus = t.ada ? h('button', { class: 'btn sm danger', type: 'button', onclick: async function () {
      if (!(await konfirmasi({ judul: 'Lepas template?', pesan: t.label + ' tidak akan dipakai lagi.', ya: 'Ya, lepas' }))) return;
      try { await api('template.simpan', { kunci: t.kunci, nilai: '__HAPUS__' }); toast('Template dilepas.', 'ok'); AdminRender(); } catch (e) { toast(e.message, 'err'); }
    } }, 'Lepas') : null;

    return h('div', { class: 'itemrow', style: { flexWrap: 'wrap' } },
      h('div', { style: { flex: '1 1 260px' } },
        h('div', { class: 'nm' }, t.label),
        h('div', { class: 'row', style: { marginTop: '4px' } }, t.ada ? badge('Terpasang · …' + t.akhir, 'b-green') : badge('Belum diatur', 'b-amber'))
      ),
      h('div', { style: { flex: '2 1 300px' } }, inp),
      h('div', { class: 'row wrap', style: { gap: '6px' } }, btnEdit, simpan, hapus)
    );
  });
  return h('div', { class: 'card' },
    h('div', { class: 'card-head' }, h('div', null, h('div', { class: 'eyebrow' }, 'Template dokumen'), h('h2', { class: 'card-title' }, 'Template Surat & Laporan di Google Drive'), h('div', { class: 'sub' }, 'Buat dokumen sebagai Google Docs (logo Anda dimasukkan di template), lalu tempel tautannya di sini.'))),
    h('div', { class: 'alert a-info mb' }, icon('info'), h('div', null, h('b', null, 'Cara kerja placeholder'), 'Tulis kode seperti ', h('span', { class: 'mono' }, '{{NAMA}}'), ' di dalam template. Untuk lampiran banyak barang, buat tabel dan taruh ', h('span', { class: 'mono' }, '{{NO}}'),
      ' pada baris data (bersama {{NAMA_BARANG}}, {{NUP}}, {{MERK}}, {{KONDISI}}); satu baris akan digandakan per barang. Contoh placeholder: ', h('span', { class: 'mono', style: { fontSize: '11px' } }, PLACEHOLDER))),
    h('div', { class: 'stack gap-sm' }, baris));
}