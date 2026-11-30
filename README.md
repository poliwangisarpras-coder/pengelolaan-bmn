# Aplikasi Pengelolaan BMN — Frontend

Frontend statis (HTML + CSS + JavaScript murni) untuk aplikasi pengelolaan Barang Milik Negara.
Dijalankan di **GitHub Pages**; datanya disimpan di Google Sheets lewat backend **Google Apps Script** (REST API).

## Isi folder

```
index.html        halaman utama (pintu masuk)
css/style.css     seluruh gaya tampilan
js/config.js      ← SATU-SATUNYA berkas yang perlu Anda ubah (URL backend)
js/api.js         klien API (fetch ke Apps Script)
js/ui.js          komponen UI bersama
js/public.js      halaman publik: form peminjaman, cek/edit pengajuan, login
js/admin-*.js     panel operator & admin
js/app.js         router
```

## Cara pakai singkat

1. Pasang backend Apps Script lebih dulu (lihat `PANDUAN-INSTALASI.md`) dan salin URL Web App-nya.
2. Buka `js/config.js`, ganti `GAS_URL` dengan URL tersebut (berakhiran `/exec`).
3. Unggah isi folder ini ke repository GitHub, aktifkan GitHub Pages (branch `main`, folder `/root`).

Berkas ini **tidak berisi rahasia**. URL Web App bersifat publik; kata sandi, kunci sesi, dan hash tersimpan di
Script Properties backend, bukan di sini.
