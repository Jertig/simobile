# SIMOBILE

SIMOBILE adalah aplikasi kasir berbasis Ionic Angular untuk membantu Toko Makmur Jaya dalam mengelola produk, stok, keranjang belanja, dan transaksi penjualan.

## Fitur Utama

- **Dashboard:** Menampilkan jumlah produk, ringkasan transaksi, dan produk terlaris hari ini.
- **Daftar dan pencarian produk:** Menampilkan kategori, harga jual, dan stok serta mencari produk berdasarkan nama secara real-time.
- **Detail produk:** Menampilkan gambar, nama, kategori, stok, harga beli, dan harga jual.
- **CRUD produk:** Menambah, mengubah, dan menghapus produk melalui API dengan data yang tersimpan di database.
- **Keranjang dan checkout:** Mengatur jumlah produk, menghitung total belanja, dan mengurangi stok setelah transaksi berhasil.
- **Riwayat dan detail transaksi:** Menampilkan transaksi beserta informasi pelanggan dan daftar produk yang dibeli menggunakan nested JSON.
- **LocalStorage:** Menyimpan pilihan tema gelap atau terang dan isi keranjang.
- **Kamera:** Mengambil atau memilih foto produk, menampilkan preview, dan menyimpan foto ke server.
- **Mode offline:** Menampilkan katalog terakhir dari IndexedDB dan memperbarui data secara otomatis saat koneksi kembali.
- **PWA:** Aplikasi dapat dipasang ke layar utama, dilengkapi ikon, splash screen, dan halaman offline.
- **Peta cabang:** Menampilkan dua lokasi cabang ilustrasi beserta nama, alamat, dan jam operasional.
- **Navigasi dan tampilan:** Tab, drawer, profil, pengaturan, halaman tentang aplikasi, custom theme, dan animasi.
- **Loading dan error handling:** Menampilkan indikator pemuatan dan pesan kesalahan pada permintaan API.

## Teknologi

- Ionic Angular, TypeScript, HTML, dan SCSS
- PHP dan MySQL/MariaDB
- HttpClient dan Reactive Forms
- LocalStorage dan Dexie.js (IndexedDB)
- Capacitor Camera
- Angular Service Worker (PWA)
- Leaflet

## Persyaratan

- Node.js 24.15 dan npm 11
- XAMPP dengan PHP 8.0 atau lebih baru (`pdo_mysql`, `mbstring`, `fileinfo`) dan MySQL/MariaDB (InnoDB)
- Chrome atau Edge

## Instalasi

Download project melalui menu **Code > Download ZIP** di [GitHub](https://github.com/Jertig/simobile), ekstrak, lalu buka folder `simobile-main` di VS Code. Jalankan perintah berikut dari folder yang berisi `package.json` menggunakan PowerShell.

```powershell
npm.cmd ci
```

## Konfigurasi Database

1. Jalankan Apache dan MySQL melalui XAMPP.
2. Buka `http://localhost/phpmyadmin/`, lalu pilih tab SQL.
3. Pada instalasi baru, jalankan perintah berikut. Ganti `GANTI_PASSWORD_LOKAL` dengan kata sandi pilihan sendiri.

```sql
CREATE DATABASE simobile CHARACTER SET utf8mb4;
CREATE USER 'simobile'@'127.0.0.1' IDENTIFIED BY 'GANTI_PASSWORD_LOKAL';
GRANT SELECT, INSERT, UPDATE, DELETE ON simobile.* TO 'simobile'@'127.0.0.1';
```

4. Pilih database `simobile`, lalu import `backend/database/schema.sql` dan `backend/database/seed.sql` secara berurutan. Import seed cukup satu kali.
5. Salin konfigurasi backend dan buka file tersebut.

```powershell
Copy-Item backend\config.example.php backend\config.local.php
notepad backend\config.local.php
```

6. Sesuaikan konfigurasi dengan database yang sudah dibuat.

```php
<?php
return [
    'host' => '127.0.0.1',
    'port' => 3306,
    'database' => 'simobile',
    'user' => 'simobile',
    'password' => 'GANTI_PASSWORD_LOKAL',
    'allowed_origins' => ['http://localhost:4200', 'http://localhost:8800'],
];
```

## Menjalankan Aplikasi

Di terminal pertama, jalankan backend PHP (contoh menggunakan XAMPP di `C:\xampp`).

```powershell
& 'C:\xampp\php\php.exe' -S localhost:8766 -t backend/public
```

Buka `http://localhost:8766/products.php` untuk mengecek data produk. Biarkan terminal backend dan MySQL tetap berjalan.

Di terminal kedua, dari folder project yang sama:

```powershell
npm.cmd start
```

Aplikasi dapat dibuka di `http://localhost:4200`. API menggunakan `http://localhost:8766`, yang diatur melalui file environment di `src/environments/`. Backend belum memiliki autentikasi, sehingga gunakan hanya di localhost atau lingkungan demo privat yang aman.

## Build dan PWA

Hentikan frontend development dengan Ctrl+C di terminal kedua, lalu jalankan:

```powershell
npm.cmd run build
& 'C:\xampp\php\php.exe' -S localhost:8800 -t www
```

Buka `http://localhost:8800` di Chrome. Setelah service worker aktif, aplikasi dapat dipasang melalui menu Instal aplikasi pada browser yang mendukung. MySQL dan backend PHP tetap berjalan.

Untuk demo di HP, gunakan URL HTTPS dengan API yang dapat dijangkau perangkat, atau setup localhost melalui USB yang sudah dikonfigurasi. Kamera dan service worker membutuhkan secure context.

## Alur Penggunaan Singkat

1. Buka Dashboard dan masuk ke Produk.
2. Cari produk, lalu buka detailnya.
3. Tambahkan produk baru, ambil foto melalui kamera, dan simpan. Uji juga penolakan izin kamera.
4. Ubah data produk, lalu muat ulang untuk mengecek bahwa perubahan tersimpan.
5. Tambahkan dua produk berbeda ke keranjang, atur jumlah, lalu konfirmasi transaksi.
6. Buka riwayat dan detail transaksi, lalu periksa pengurangan stok.
7. Hapus produk uji dan pastikan histori transaksi tetap tersedia.
8. Aktifkan dark mode dan isi keranjang, lalu muat ulang aplikasi untuk mengecek localStorage.
9. Buka Peta Cabang melalui drawer dan klik kedua marker.
10. Jalankan versi PWA, buka Produk saat online, tunggu service worker aktif, lalu muat ulang sekali saat online.
11. Aktifkan Offline pada Chrome DevTools (Network), muat ulang, dan pastikan katalog terakhir tetap tampil. Dari Dashboard, buka halaman offline lalu kembali ke katalog.
12. Kembalikan Network ke No throttling dan pastikan katalog diperbarui otomatis. Untuk membuktikan sinkronisasi, ubah produk dari browser lain yang online sebelum menyambungkan kembali.

Katalog yang telah tersimpan dapat dilihat saat offline. CRUD, checkout, foto dari server, dan riwayat transaksi tetap membutuhkan koneksi API; tile peta memerlukan internet.

## Struktur Project Singkat

```text
src/
├── app/            halaman, routing, dan services
├── assets/         gambar dan asset aplikasi
├── environments/   konfigurasi API
└── theme/          konfigurasi theme Ionic
backend/
├── database/       schema dan seed database
└── public/         endpoint API PHP
public/             manifest dan halaman offline
```

## Catatan

SIMOBILE merupakan pengembangan project UTS untuk mata kuliah Hybrid Mobile Programming menggunakan Ionic Angular.
