# Test plan: YouTube Music versi web

## Tujuan

Memastikan lima fitur utama YouTube Music web berjalan sesuai harapan dari sisi pengguna yang sudah login, dengan pengujian otomatis yang bisa diulang kapan saja dengan hasil yang sama.

## Ruang lingkup

**Diuji**

- Search: pencarian, saran, filter, pencarian kosong
- Playback: putar, pause, next, previous, seek
- Explore: rilisan baru, Charts, Moods & genres
- Like & Library: like, Liked music, unlike, daftar playlist
- Playlist: buat, tambah lagu, ganti nama, hapus

**Tidak diuji**

- Login Google, karena Google memblokir login dari browser otomatis. Login dilakukan manual sekali sebelum pengujian.
- Iklan, kualitas audio, dan performa
- Aplikasi mobile dan YouTube Music Premium

## Strategi

Pengujian black-box end-to-end melalui antarmuka web memakai Playwright (TypeScript) dan Google Chrome. Setiap fitur punya satu file spec. Like & Library dan Playlist dijalankan berurutan karena saling bergantung; jika satu tes gagal, tes berikutnya dalam grup itu dilewati.

Tes aman untuk akun pribadi: playlist tes diberi nama unik per run (Autotest run-<n>) dan hanya playlist dengan pola itu yang dihapus. Keadaan like lagu tes dicatat sebelum tes dan dipulihkan sesudahnya.

Elemen dicari lewat role, label, dan teks yang terlihat oleh pengguna. Tampilan YouTube Music dipaksa ke bahasa Inggris (hl=en) supaya selector stabil.

## Lingkungan

| Komponen | Nilai |
|---|---|
| Aplikasi | music.youtube.com |
| Browser | Google Chrome stabil dengan profil khusus tes |
| Akun | Akun Google, sebaiknya khusus pengujian |
| Tools | Node.js 22, Playwright, panel kontrol dan laporan HTML |
| Sistem operasi | Linux |

## Kriteria masuk & keluar

Masuk: sesi login tersimpan dan masih berlaku (untuk Like & Library dan Playlist), koneksi internet stabil, dan Google Chrome terpasang.

Keluar: semua test case yang dipilih sudah dijalankan, setiap kegagalan tercatat dengan screenshot dan trace, dan data tes sudah dibersihkan dari akun.

## Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Sesi login kedaluwarsa | Tinggi | Sesi dicek sebelum run. Jika tidak aktif, login ulang lewat panel atau npm run login. |
| Google menolak login di browser otomatis | Tinggi | Memakai Chrome asli dengan profil persisten, bukan Chromium bawaan Playwright. |
| Iklan muncul sebelum lagu diputar | Sedang | Tunggu tombol Skip lalu lewati iklan, dengan batas waktu 30 detik. |
| Tampilan YouTube Music berubah | Sedang | Selector berbasis role dan teks, dikumpulkan di page object. |
| Isi chart dan rekomendasi berubah setiap hari | Rendah | Periksa struktur halaman dan jumlah item, bukan judul lagu tertentu. |
