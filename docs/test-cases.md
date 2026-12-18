# Test case: YouTube Music versi web

Actual Result dan Status diambil dari run #1 (17 Des 2026, 12.40).

| ID | Fitur | Skenario | Prasyarat | Langkah | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| TC-SRC-01 | Search | Cari lagu dengan judul yang valid | Tidak ada | 1. Buka music.youtube.com<br>2. Klik kolom Search<br>3. Ketik "Bohemian Rhapsody" lalu tekan Enter | Hasil pencarian menampilkan lagu berjudul "Bohemian Rhapsody". | Hasil pencarian memuat "Bohemian Rhapsody" (32 hasil). | Lulus |
| TC-SRC-02 | Search | Saran pencarian muncul saat mengetik | Tidak ada | 1. Buka music.youtube.com<br>2. Klik kolom Search<br>3. Ketik "tulus" tanpa menekan Enter | Daftar saran pencarian muncul dan berisi kata "tulus". | Muncul 6 saran, 6 di antaranya berisi "tulus" (misalnya "tulus"). | Lulus |
| TC-SRC-03 | Search | Filter hasil ke Songs | Tidak ada | 1. Cari "Tulus"<br>2. Klik filter Songs | Chip Songs aktif dan hasil yang tampil berupa daftar lagu. | Chip Songs aktif, tampil 20 lagu. | Lulus |
| TC-SRC-04 | Search | Pencarian kosong tidak dijalankan | Tidak ada | 1. Buka music.youtube.com<br>2. Klik kolom Search tanpa mengetik apa pun<br>3. Tekan Enter | Halaman tetap di Home dan tidak berpindah ke hasil pencarian. | Halaman tetap di Home, tidak ada pencarian yang dijalankan. | Lulus |
| TC-PLY-01 | Playback | Putar lagu dari hasil pencarian | Tidak ada | 1. Cari "Bohemian Rhapsody"<br>2. Klik lagu pertama di bagian Songs | Player bar muncul dengan judul lagu yang benar dan waktu putar bertambah. |  | Belum dijalankan |
| TC-PLY-02 | Playback | Pause lalu lanjutkan pemutaran | Sebuah lagu sedang diputar | 1. Putar sebuah lagu<br>2. Klik Pause, tunggu 3 detik<br>3. Klik Play | Waktu putar berhenti saat dijeda, lalu berjalan lagi setelah Play ditekan. |  | Belum dijalankan |
| TC-PLY-03 | Playback | Pindah ke lagu berikutnya | Sebuah lagu sedang diputar dengan antrean | 1. Putar sebuah lagu<br>2. Klik Next | Judul di player bar berganti ke lagu berikutnya di antrean. |  | Belum dijalankan |
| TC-PLY-04 | Playback | Kembali ke lagu sebelumnya | Lagu kedua di antrean sedang diputar | 1. Putar sebuah lagu lalu klik Next<br>2. Klik Previous dua kali | Player kembali ke lagu pertama di antrean. |  | Belum dijalankan |
| TC-PLY-05 | Playback | Geser posisi lagu dengan progress bar | Sebuah lagu sedang diputar | 1. Putar sebuah lagu<br>2. Klik progress bar di sekitar posisi 50% | Waktu putar melompat ke sekitar separuh durasi lagu. |  | Belum dijalankan |
| TC-EXP-01 | Explore | New releases tampil di Explore | Tidak ada | 1. Buka music.youtube.com<br>2. Klik menu Explore | Bagian rilisan baru muncul dan berisi minimal 1 album atau single. |  | Belum dijalankan |
| TC-EXP-02 | Explore | Charts menampilkan lagu teratas | Tidak ada | 1. Buka Explore<br>2. Klik Charts | Halaman Charts tampil dan berisi daftar lagu atau video teratas. |  | Belum dijalankan |
| TC-EXP-03 | Explore | Buka kategori Moods & genres | Tidak ada | 1. Buka Explore<br>2. Klik Moods & genres<br>3. Pilih kategori pertama | Halaman kategori terbuka dan berisi playlist. |  | Belum dijalankan |
| TC-LIB-01 | Like & Library | Like lagu dari player bar | Sesi login aktif | 1. Putar "Bohemian Rhapsody"<br>2. Klik ikon Like di player bar | Tombol Like berubah aktif (tertekan). |  | Belum dijalankan |
| TC-LIB-02 | Like & Library | Lagu yang di-like muncul di Liked music | Sesi login aktif, TC-LIB-01 lulus | 1. Buka Library lalu Liked music | Lagu "Bohemian Rhapsody" ada di daftar Liked music. |  | Belum dijalankan |
| TC-LIB-03 | Like & Library | Unlike lagu lalu hilang dari Liked music | Sesi login aktif, TC-LIB-02 lulus | 1. Putar "Bohemian Rhapsody"<br>2. Klik Like lagi untuk membatalkan<br>3. Buka Liked music | Lagu "Bohemian Rhapsody" tidak ada lagi di Liked music. |  | Belum dijalankan |
| TC-LIB-04 | Like & Library | Library menampilkan playlist pengguna | Sesi login aktif | 1. Klik menu Library<br>2. Pilih Playlists | Daftar playlist milik akun tampil, minimal berisi Liked music. |  | Belum dijalankan |
| TC-PLS-01 | Playlist | Buat playlist baru | Sesi login aktif | 1. Buka Library<br>2. Klik New playlist<br>3. Isi nama "Autotest run-<n>" lalu klik Create | Playlist baru dibuat dan muncul di Library. |  | Belum dijalankan |
| TC-PLS-02 | Playlist | Tambah lagu ke playlist | Sesi login aktif, TC-PLS-01 lulus | 1. Cari "Bohemian Rhapsody"<br>2. Buka menu lagu dan pilih Save to playlist<br>3. Pilih playlist tes | Lagu "Bohemian Rhapsody" muncul di dalam playlist tes. |  | Belum dijalankan |
| TC-PLS-03 | Playlist | Ganti nama playlist | Sesi login aktif, TC-PLS-01 lulus | 1. Buka playlist tes<br>2. Klik Edit playlist<br>3. Tambahkan " Renamed" ke nama lalu simpan | Judul playlist berubah sesuai nama baru. |  | Belum dijalankan |
| TC-PLS-04 | Playlist | Hapus playlist | Sesi login aktif, TC-PLS-01 lulus | 1. Buka playlist tes<br>2. Buka menu playlist lalu pilih Delete playlist<br>3. Konfirmasi Delete | Playlist hilang dari Library. |  | Belum dijalankan |
