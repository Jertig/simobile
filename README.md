# SIMOBILE

SIMOBILE adalah aplikasi kasir Toko Makmur Jaya untuk mengelola produk, stok, dan transaksi penjualan.

## Fitur

- Dashboard dengan ringkasan penjualan dan produk terlaris hari ini.
- Pencarian, detail, tambah, ubah, dan hapus produk. Foto bisa diambil lewat kamera atau dipilih dari perangkat.
- Keranjang, checkout dengan pengurangan stok otomatis, serta riwayat dan rincian transaksi.
- Profil, pengaturan mode gelap, dan peta dua cabang ilustrasi.
- Katalog offline dengan sinkronisasi otomatis dan PWA yang bisa dipasang di layar utama.

## Teknologi

Ionic Angular dengan NgModules, TypeScript, HTML, SCSS, Reactive Forms, dan HttpClient. Backend menggunakan PHP dan MySQL atau MariaDB. Aplikasi memakai localStorage untuk tema dan keranjang, Dexie.js untuk IndexedDB, Capacitor Camera untuk foto, Angular Service Worker untuk PWA, dan Leaflet untuk peta.

## Persyaratan

- Node.js 24.15 dan npm 11.
- PHP 8.0 atau lebih baru dengan ekstensi `pdo_mysql`, `mbstring`, dan `fileinfo`.
- MySQL atau MariaDB dengan InnoDB serta Chrome untuk menjalankan PWA.

Contoh berikut menggunakan PowerShell dari folder yang berisi `package.json` dan XAMPP di `C:\xampp`. Simpan proyek di luar `htdocs`.

## Database

Jalankan Apache dan MySQL di XAMPP. Di [phpMyAdmin](http://localhost/phpmyadmin/), buka tab **SQL**. Ganti `GANTI_PASSWORD_LOKAL` dengan kata sandi pilihanmu sebelum menjalankan perintah berikut pada instalasi baru.

```sql
CREATE DATABASE simobile CHARACTER SET utf8mb4;
CREATE USER 'simobile'@'127.0.0.1' IDENTIFIED BY 'GANTI_PASSWORD_LOKAL';
GRANT SELECT, INSERT, UPDATE, DELETE ON simobile.* TO 'simobile'@'127.0.0.1';
```

Pilih database `simobile`. Melalui tab **Import**, masukkan [schema.sql](backend/database/schema.sql), lalu [seed.sql](backend/database/seed.sql) satu kali untuk mengisi 10 produk awal.

## Backend

Pada instalasi pertama, buat konfigurasi lokal dari contoh.

```powershell
Copy-Item backend\config.example.php backend\config.local.php
notepad backend\config.local.php
```

Gunakan host `127.0.0.1`, port `3306`, database dan pengguna `simobile`. Isi `password` sesuai akun tadi dan atur asal frontend untuk mode pengembangan dan PWA.

```php
'allowed_origins' => ['http://localhost:4200', 'http://localhost:8800'],
```

Simpan file dan jalankan API di terminal pertama. Biarkan terminal ini terbuka. API belum memakai autentikasi, jadi jalankan hanya di localhost.

```powershell
& 'C:\xampp\php\php.exe' -S localhost:8766 -t backend/public
```

Buka [daftar produk](http://localhost:8766/products.php). Jika impor berhasil, respons JSON berisi 10 produk.

## Menjalankan aplikasi

Di terminal kedua, pasang dependensi lalu jalankan frontend.

```powershell
npm.cmd ci
npm.cmd start
```

Buka [http://localhost:4200](http://localhost:4200). Alamat API diatur melalui `apiBaseUrl` di `src/environments/environment.ts` dan `src/environments/environment.prod.ts`. Gunakan nama host `localhost` agar build produksi mengakses port 8766.

## PWA dan katalog offline

Hentikan frontend dengan Ctrl+C di terminal kedua, lalu jalankan perintah berikut. MySQL dan API tetap berjalan.

```powershell
npm.cmd run build
& 'C:\xampp\php\php.exe' -S localhost:8800 -t www
```

Buka [http://localhost:8800](http://localhost:8800) di Chrome. Pilih **Instal aplikasi** dari menu browser jika ingin memasang SIMOBILE.

1. Buka **Produk** saat online. Tunggu daftar tampil dan service worker aktif, lalu muat ulang sekali saat masih online.
2. Putuskan koneksi dan muat ulang. Katalog terakhir tersedia di IndexedDB. Dari Dashboard, pilih **Buka halaman offline** lalu **Buka katalog**.
3. Sambungkan kembali perangkat agar katalog diperbarui otomatis. Perubahan produk, foto dari server, checkout, ringkasan, dan riwayat transaksi membutuhkan API. Peta dasar membutuhkan internet.

## Endpoint API

Alamat dasar lokal adalah `http://localhost:8766`. Permintaan POST dan PUT menggunakan `application/x-www-form-urlencoded`.

| Endpoint | Metode | Fungsi |
| --- | --- | --- |
| `products.php` | GET, POST | Daftar produk dan tambah produk |
| `products.php?id=ID` | GET, PUT, DELETE | Detail, ubah, dan hapus produk |
| `image.php?file=NAMA` | GET | Foto produk |
| `transactions.php` | GET, POST | Riwayat dan checkout |
| `transactions.php?id=ID` | GET | Detail transaksi beserta daftar item dan pelanggan |
| `dashboard.php` | GET | Ringkasan hari ini |
