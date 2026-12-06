# SIMOBILE

SIMOBILE adalah aplikasi kasir Toko Makmur Jaya untuk proyek Hybrid Mobile Programming Universitas Surabaya.

## Fitur

- **UTS.** Dashboard, pencarian dan detail produk, tambah dan edit produk, keranjang, checkout, riwayat transaksi, profil, pengaturan, tema gelap, tab, drawer, dan animasi produk.
- **UAS.** API PHP + MySQL/MariaDB, detail transaksi dengan JSON bersarang, CRUD produk persisten, tema dan keranjang di localStorage, foto produk dari Capacitor Camera, katalog offline di IndexedDB dengan Dexie, PWA, dan peta dua cabang ilustrasi dengan Leaflet.

## Persyaratan

- Node.js 24 dan npm. Baseline proyek menggunakan Node.js 24.15 dan npm 11.12.
- PHP 8.0 atau lebih baru dengan `pdo_mysql`, `mbstring`, dan `fileinfo`.
- MySQL atau MariaDB dengan InnoDB. PHP dan MariaDB dari XAMPP dapat digunakan.
- Chrome atau Edge untuk demo PWA. Kamera browser membutuhkan localhost atau HTTPS dan izin kamera.

## Siapkan database dan backend

1. Buat database kosong bernama `simobile` dengan karakter `utf8mb4`. Impor [schema.sql](backend/database/schema.sql) lalu [seed.sql](backend/database/seed.sql) dengan MySQL CLI atau phpMyAdmin. Jalankan seed sekali.
2. Buat akun database khusus aplikasi. Berikan hak `SELECT`, `INSERT`, `UPDATE`, dan `DELETE` pada database tersebut.
3. Salin `backend/config.example.php` menjadi `backend/config.local.php`. Isi host, port, nama database, pengguna, dan kata sandi sesuai instalasi lokal. File ini diabaikan oleh Git.
4. Jalankan PHP dari folder proyek.

```sh
php -S localhost:8766 -t backend/public
```

Di Windows, gunakan `C:\xampp\php\php.exe` jika `php` belum ada di PATH. Buka `http://localhost:8766/products.php` untuk melihat data seed. Backend memakai folder `backend/public` sebagai document root. Simpan konfigurasi dan skema di luar folder yang dilayani HTTP. Variabel `SIMOBILE_CONFIG` dapat menunjuk ke file konfigurasi di lokasi lain.

## Jalankan frontend

```sh
npm ci
npm start
npm test -- --watch=false
npm run build
```

Buka `http://localhost:4200`. Untuk Ionic CLI gunakan `ionic serve` di `http://localhost:8100`. Atur `apiBaseUrl` melalui `src/environments/environment.ts` (pengembangan) dan `src/environments/environment.prod.ts` (produksi). Build produksi memakai API lokal di localhost dan `/api` pada host lain. Untuk demo perangkat di HTTPS, arahkan `/api` ke document root backend atau atur URL API sebelum build. Tambahkan asal frontend ke `allowed_origins` jika frontend dan API memakai origin berbeda. Endpoint demo berisi data kelas dan belum memiliki autentikasi kasir. Gunakan lingkungan lokal atau jaringan demo privat.

| Endpoint | Metode | Fungsi |
| --- | --- | --- |
| `products.php` | GET, POST | Daftar atau detail melalui `?id=`, dan tambah produk |
| `products.php?id=ID` | PUT, DELETE | Ubah atau hapus berdasarkan versi produk |
| `transactions.php` | GET, POST | Riwayat, detail bersarang melalui `?id=`, dan checkout |
| `dashboard.php` | GET | Ringkasan transaksi hari ini menurut Asia/Jakarta |
| `image.php?file=NAMA` | GET | Foto produk yang tersimpan |

Permintaan mutasi memakai `application/x-www-form-urlencoded`. Checkout mengunci stok dan memvalidasi harga di database. Harga, nama, dan kategori pada riwayat tersimpan sebagai snapshot.

## Demo PWA dan fitur offline

```sh
npm run build
php -S localhost:8800 -t www
```

Jalankan server PWA di terminal terpisah dari API. Gunakan `C:\xampp\php\php.exe` jika PHP belum ada di PATH. Tambahkan `http://localhost:8800` ke `allowed_origins` pada konfigurasi API. Buka `http://localhost:8800` dengan Chrome atau Edge, lalu cek manifest dan service worker di panel **Application** pada DevTools. Buka **Produk** sekali saat server berjalan dan tunggu service worker mengontrol halaman. Gunakan menu **Install** atau **Add to Home Screen** di browser.

Untuk demo Android, buka URL HTTPS dari Chrome di ponsel dengan API yang dapat dijangkau perangkat. Buka menu **Pasang aplikasi** atau **Tambahkan ke layar utama**, lalu pilih **Pasang**. Buka SIMOBILE dari layar utama, muat **Produk** saat online, lalu nonaktifkan jaringan dan buka ulang aplikasi untuk menguji katalog offline.

1. Buka **Produk** dan tunggu sinkronisasi. Cek IndexedDB `simobile-products` di DevTools.
2. Matikan koneksi di DevTools lalu muat ulang. Katalog terakhir tetap tampil dan CRUD serta checkout dinonaktifkan. Dari Dashboard offline, pilih **Buka halaman offline**, lalu **Buka katalog** untuk kembali ke data tersimpan.
3. Pulihkan koneksi. Katalog akan diperbarui otomatis. Foto yang memerlukan API, ringkasan, transaksi, dan tile peta memerlukan koneksi.
4. Uji tema gelap dan keranjang dengan memuat ulang halaman pada origin yang sama.

App shell tersedia offline setelah service worker selesai memasangnya pada kunjungan online pertama. Aplikasi yang belum pernah dibuka pada perangkat tidak memiliki file atau katalog lokal untuk ditampilkan.

## Demo kamera dan peta

- Dari tab **Produk**, buka **Tambah produk** dan ketuk **Ambil foto**. Uji pemberian izin, penolakan, batal, preview, ambil ulang, dan simpan produk. Ukuran foto maksimal 3 MB dan formatnya JPEG, PNG, atau WebP. Buka kembali detail produk untuk melihat foto dari server. Form juga menyediakan tombol **Pilih file foto**.
- Untuk build native opsional, jalankan `npx cap sync` setelah menyiapkan platform. Atur keterangan izin kamera di `Info.plist` pada iOS. Proyek utama dapat didemokan sebagai PWA.
- Di drawer, buka **Peta Cabang** dan ketuk kedua marker untuk melihat nama, alamat, dan jam operasional. Daftar cabang tetap tampil jika tile OpenStreetMap tidak dapat dimuat.

## Pengujian integrasi

Buat database uji terpisah dengan skema dan seed yang sama, lalu jalankan PHP dengan konfigurasi database uji. Skrip integrasi menulis produk dan transaksi uji.

```sh
# Set TEST_API_URL ke URL backend lokal yang terhubung ke database uji.
python backend/tests/api_test.py
```

Nilai `TEST_API_URL` dapat diatur di PowerShell dengan `$env:TEST_API_URL = 'http://localhost:8766'`. Tes mencakup CRUD, validasi, foto, rollback checkout, retry, JSON bersarang, dan snapshot riwayat.

## Catatan

ChatGPT (Codex) digunakan untuk membantu pemetaan materi, pengembangan API dan frontend, debugging, dan pengujian. Alur proyek mempertahankan Ionic Angular dengan NgModules dan mengikuti contoh PHP, HttpClient, Capacitor, Dexie, PWA, dan Leaflet dari perkuliahan.
