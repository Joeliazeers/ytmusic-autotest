# YT Music Autotest: rancangan

Tanggal: 17 Des 2026
Mockup yang disetujui: `mockup/panel-mockup.html` (panel kontrol) dan `mockup/report-mockup.html` (laporan hasil run).

## 1. Maksud dan alasan

Tugas kuliah pengguna: membuat **test plan**, **test case**, dan **program automation test** yang menguji 5 fitur utama YouTube Music versi web (music.youtube.com). Hasilnya akan dinilai, jadi tiga hal harus rapi, mudah diperiksa, dan bisa didemokan:

1. Program yang menjalankan tes sungguhan ke music.youtube.com.
2. Panel kontrol di browser untuk login, memilih fitur, menjalankan tes, dan melihat progres langsung.
3. Laporan per run yang berisi ringkasan, hasil per fitur, test case (langkah, expected, actual, screenshot), dan test plan.

Selain itu ada dokumen test plan dan test case yang bisa dikumpulkan terpisah (Markdown dan Excel).

## 2. Tujuan, bukan tujuan, anti-tujuan

**Tujuan**
- 20 test case otomatis untuk 5 fitur:
  - Search (4): cari lagu valid, saran pencarian, filter Songs, pencarian tanpa hasil
  - Playback (5): putar dari hasil pencarian, pause/lanjut, next, previous, seek lewat progress bar
  - Explore (3): New releases, Charts, Moods & genres
  - Like & Library (4): like dari player bar, lagu muncul di Liked music, unlike lalu hilang, Library menampilkan playlist
  - Playlist (4): buat, tambah lagu, ganti nama, hapus
- Login dilakukan **manual** sekali, lalu sesinya dipakai ulang oleh semua tes.
- Panel kontrol dan laporan mengikuti mockup yang sudah disetujui.
- Test case cukup ditulis sekali dan dipakai di tiga tempat: spec Playwright, laporan, dan dokumen ekspor (md/xlsx).

**Bukan tujuan**
- Otomasi login Google.
- Pengujian iklan, kualitas audio, performa, aplikasi mobile, dan Premium.
- Akses dari mesin lain. Panel hanya untuk localhost.
- CI/cloud. Program hanya dijalankan di laptop pengguna.

**Anti-tujuan** (gagal meskipun "jalan")
- Tes meninggalkan sampah di akun, misalnya playlist "Autotest" yang tersisa atau like yang tidak dibatalkan.
- Cookie atau profil login ikut ter-commit atau ikut terkumpul bersama tugas.
- Tes bergantung pada isi yang berubah tiap hari, seperti judul lagu nomor 1 di chart, sehingga hasilnya acak.
- Panel atau laporan berbeda jauh dari mockup yang disetujui.

## 3. Batasan

- Linux, Node.js 22, Google Chrome stabil (`/usr/bin/google-chrome`) sudah terpasang.
- Google bisa menolak login di browser otomatis. Karena itu dipakai Chrome asli (`channel: "chrome"`) dengan profil persisten, bukan Chromium bawaan Playwright.
- Satu profil persisten hanya bisa dipakai satu browser sekaligus. Akibatnya: **worker = 1**, hanya satu run pada satu waktu, dan login tidak bisa dilakukan selama run berjalan.
- Bahasa UI YouTube Music mengikuti akun dan lokal. Selector berbasis teks memerlukan bahasa yang tetap (lihat 5.4).
- Akun Google yang dipakai sebaiknya akun khusus tes.

## 4. Pendekatan yang dipertimbangkan

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Panel web lokal + server Node yang menjalankan Playwright** (dipilih) | Bisa persis mengikuti mockup, cukup satu `npm start`, progres langsung lewat SSE, laporan berupa HTML statis yang mudah dikumpulkan | Perlu menulis server kecil dan reporter kustom |
| B. Aplikasi desktop Electron | Terasa seperti aplikasi sungguhan | Berat, menambah lapisan build dan dependensi, tanpa manfaat berarti untuk tugas ini |
| C. Memakai Playwright UI mode bawaan (`--ui`) | Hampir tanpa kode | Desainnya tidak bisa disesuaikan, tidak ada login manual terpandu, tidak ada laporan khusus. Tidak memenuhi permintaan "desain program" |

Pengguna menyetujui A setelah melihat mockup panel kontrol.

## 5. Rancangan

### 5.1 Struktur proyek

```
ytmusic-autotest/
  package.json            scripts: start, login, test:e2e, test:unit, export:docs
  playwright.config.ts
  src/
    cases.ts              sumber tunggal 20 test case (id, fitur, judul, langkah, expected, butuh login?)
    server/               server Express: API, SSE, menyajikan panel dan laporan
    runner/               menjalankan `playwright test` sebagai child process, mengelola nomor run dan riwayat
    reporter/             reporter Playwright kustom: memancarkan event JSON per baris ke stdout
    report/               generator laporan HTML per run (desain = report-mockup)
    auth/                 buka Chrome untuk login manual, cek sesi
    export/               ekspor test plan dan test case ke docs/*.md dan docs/test-cases.xlsx
  web/                    panel kontrol statis (HTML/CSS/JS vanilla, desain = panel-mockup)
  tests/
    fixtures.ts           fixture context persisten + live screenshot + lewati iklan
    pages/                page object per area (search, player, explore, library, playlist)
    search.spec.ts  playback.spec.ts  explore.spec.ts  library.spec.ts  playlist.spec.ts
  runs/                   (gitignore) run-<n>/: results.json, screenshot, trace, report/index.html; runs/index.json = riwayat
  .auth/chrome-profile/   (gitignore) profil Chrome berisi sesi login
  docs/                   test-plan.md, test-cases.md, test-cases.xlsx (hasil ekspor)
```

### 5.2 Login dan sesi
- `npm run login` dan tombol **Login** di panel menjalankan hal yang sama: `chromium.launchPersistentContext(".auth/chrome-profile", { channel: "chrome", headless: false })`, lalu membuka music.youtube.com. Pengguna login sendiri.
- Panel menampilkan dialog "Menunggu login selesai…". Login dianggap selesai saat (a) pengguna menekan "Saya sudah login", atau (b) avatar akun terdeteksi di halaman. Setelah itu browser ditutup.
- **Cek sesi:** buka profil secara headless, kunjungi music.youtube.com, lalu cek ada tidaknya avatar akun dan tidak adanya tombol "Sign in". Cek dijalankan saat server mulai dan sebelum setiap run. Hasilnya tampil di top bar ("Sesi login aktif" / "Belum login").
- Mockup menampilkan "aktif sampai 14 Jan 2027". Tanggal kedaluwarsa itu diambil dari cookie sesi Google jika tersedia. Jika tidak, teksnya cukup "Sesi login aktif".
- Tanpa sesi, fitur Like & Library dan Playlist terkunci di panel. Tiga fitur lain tetap bisa dijalankan.

### 5.3 Menjalankan tes
- Server menjalankan `npx playwright test` sebagai child process. Fitur yang dipilih dikirim lewat `--grep` (tag `@SRC`, `@PLY`, dan seterusnya), mode headed/headless lewat env, dan nomor run lewat env.
- Opsi **"Berhenti di tes gagal pertama"** = `--max-failures=1`. Opsi **"Simpan screenshot dan trace saat gagal"** = `screenshot: "only-on-failure"` dan `trace: "retain-on-failure"`.
- `workers: 1`, `retries: 0`, timeout per tes 60 detik.
- Like & Library dan Playlist memakai `test.describe.configure({ mode: "serial" })`. Jika satu tes gagal, tes berikutnya ditandai dilewati, dan laporan menampilkan alasannya ("Dilewati karena TC-LIB-02 gagal").
- **Aman untuk akun mana pun** (akun tes dianjurkan, tapi tidak diandalkan):
  - Playlist tes diberi nama unik per run, yaitu `Autotest run-<n>` dan `Autotest run-<n> Renamed`. Bersih-bersih (`afterAll`) dan pengecekan sebelum run hanya menghapus playlist yang cocok dengan pola `Autotest run-*`, jadi playlist milik pengguna tidak pernah tersentuh.
  - Like: sebelum TC-LIB-01, fixture mencatat apakah lagu tes sudah di-like. Jika sudah, like dibatalkan dulu supaya tes mulai dari keadaan "belum di-like". Di `afterAll`, keadaan awal itu dikembalikan (like lagi jika semula di-like, atau dibiarkan tidak di-like). Langkah TC-LIB-03 (unlike) tetap diuji, lalu dipulihkan bila perlu.
- **Hentikan run:** server menulis file penanda `runs/run-<n>/STOP`. Fixture `beforeEach` mengecek file itu dan men-skip tes berikutnya dengan alasan "Dihentikan pengguna". Tes yang sedang berjalan selesai normal, dan `afterAll` tetap jalan sehingga data tes ikut dibersihkan. Sebagai cadangan, jika proses tidak berakhir dalam 90 detik, server mengirim SIGINT.
- Run yang dihentikan tetap mendapat laporan (status run "Dihentikan", tes yang tidak jalan ditandai "Dilewati: dihentikan pengguna") dan muncul di riwayat dengan tautan "Buka laporan". Run ini **tidak** dipakai sebagai sumber Actual/Status di ekspor xlsx; yang dipakai adalah run terakhir yang selesai penuh.

### 5.4 Selector, bahasa, dan iklan
- Context dibuat dengan `locale: "en-US"` dan URL memakai `?hl=en`, supaya teks UI berbahasa Inggris dan selector berbasis teks stabil. Teks yang tampil di panel dan laporan tetap berbahasa Indonesia.
- Selector memakai `getByRole`/`getByLabel`/teks yang terlihat dan dikumpulkan di page object. Tidak memakai class CSS internal kecuali tidak ada pilihan lain; jika terpaksa, berikan komentar.
- Helper `skipAdIfPresent()` dipanggil setelah memutar lagu: tunggu tombol Skip lalu klik, dengan batas 30 detik.
- Data uji tetap: lagu "Bohemian Rhapsody", artis "Tulus", string tanpa hasil `zxqv9981kkpl`, nama playlist `Autotest run-<n>`. Tes Explore/Charts hanya mengecek struktur halaman dan jumlah item, bukan judul tertentu.

### 5.5 Progres langsung
- Reporter kustom menulis satu baris JSON per event ke stdout: `runBegin`, `testBegin`, `stepBegin` (untuk log), `testEnd` (status, durasi, error, path screenshot/trace), dan `runEnd`.
- Server membaca baris-baris tersebut dan meneruskannya ke panel lewat **SSE** (`GET /api/runs/current/events`). Panel memperbarui waveform, daftar hasil, log, dan pratinjau.
- **Pratinjau Browser:** fixture menyimpan screenshot halaman (JPEG kecil) ke `runs/run-<n>/live.jpg` kira-kira setiap 1 detik dan setelah setiap langkah. Panel memuat ulang gambar itu saat ada event. *Penyesuaian dari mockup:* kotak biru penanda elemen yang diklik tidak dibuat (pratinjau hanya screenshot halaman asli). Caption tetap menampilkan tes yang sedang berjalan.
- Jika panel di-refresh di tengah run, server mengirim ulang status run saat ini sebagai event pertama.

### 5.6 Panel kontrol (`web/`)
Desain, teks, dan perilakunya mengikuti `mockup/panel-mockup.html`, tanpa strip pemilih keadaan "Mockup, lihat keadaan". Keadaan panel ditentukan oleh data server: belum login, siap, berjalan, atau selesai. Elemen yang ada: top bar sesi, checklist fitur, mode browser, dua opsi, tombol Jalankan/Hentikan dengan perkiraan durasi (dari durasi run terakhir per tes, atau nilai default), judul status, waveform, daftar hasil, tab Browser/Log, riwayat run dengan tautan "Buka laporan", serta "Ulangi yang gagal". Tombol ini menjalankan ulang tes yang gagal atau dilewati. Untuk Like & Library dan Playlist, yang berjalan serial dan saling bergantung, yang dijalankan ulang adalah **seluruh grup fitur** tersebut, karena satu tes dari tengah grup tidak bisa berdiri sendiri.

API (hanya dibuka di `127.0.0.1:4321`):
- `GET /api/status`: sesi, run aktif, dan daftar fitur beserta jumlah tes
- `POST /api/login`, `POST /api/login/done`: buka dan tutup jendela login
- `POST /api/runs` dengan body `{ features, headed, stopOnFirstFailure, only? }`, ditolak jika sedang ada run
- `POST /api/runs/current/stop`
- `GET /api/runs`: riwayat
- `GET /api/runs/current/events`: SSE
- `/runs/<n>/report/`: laporan statis

### 5.7 Laporan per run
Setelah `runEnd`, generator menulis `runs/run-<n>/report/index.html` dengan desain `mockup/report-mockup.html`. Isinya ringkasan, waveform, hasil per fitur, tabel test case (dari `cases.ts` digabung hasil), screenshot tes gagal, tautan trace, dan test plan. Laporan bersifat mandiri: font memakai fallback system bila offline, dan aset disalin ke folder report supaya foldernya bisa di-zip dan dikumpulkan. Tautan "Buka trace" mengunduh `trace.zip` dan menampilkan perintah `npx playwright show-trace <path>`.

### 5.8 Dokumen untuk dikumpulkan
`npm run export:docs` menghasilkan:
- `docs/test-plan.md`: tujuan, ruang lingkup, strategi, lingkungan, kriteria masuk/keluar, risiko (isinya sama dengan bagian test plan di laporan)
- `docs/test-cases.md` dan `docs/test-cases.xlsx`: kolom ID, Fitur, Skenario, Prasyarat, Langkah, Expected Result, Actual Result, Status. Actual dan Status diisi dari run terakhir bila ada.

### 5.9 Pengujian program itu sendiri
Unit test (`node:test`) untuk: parser event reporter, penghitungan ringkasan dan status dilewati, generator laporan (snapshot HTML sederhana), penomoran run dan riwayat, serta pembentukan argumen `playwright test` dari pilihan panel. Tes E2E ke YouTube Music adalah produk itu sendiri dan dijalankan manual oleh pengguna.

## 6. Diserahkan ke builder
- Pemilihan selector persis untuk setiap elemen YouTube Music, ditemukan saat implementasi dengan membuka situsnya.
- Detail CSS/JS panel dan laporan, selama hasilnya setia pada mockup.
- Format persis event JSON dan struktur `results.json`.
- Library xlsx (misalnya `exceljs`).
- Penanganan error kecil, misalnya port sudah dipakai atau Chrome tidak ditemukan, dengan pesan yang jelas.

## 7. Keputusan yang saya ambil sendiri (bisa dikoreksi)
- Playwright + TypeScript, Express, SSE, panel vanilla JS, port 4321.
- Lokal UI YouTube Music dipaksa ke bahasa Inggris demi selector yang stabil.
- Pratinjau browser berupa screenshot berkala, tanpa kotak penanda elemen.
- Test case ditulis di satu file (`src/cases.ts`) yang menjadi sumber untuk tes, laporan, dan dokumen.
- Tes dibuat aman untuk akun pribadi: nama playlist unik per run, keadaan like dicatat lalu dipulihkan.
- Hentikan run memakai file penanda supaya tes yang sedang berjalan sempat selesai dan bersih-bersih. Run yang dihentikan tetap punya laporan.
- "Ulangi yang gagal" menjalankan ulang seluruh grup untuk fitur serial (Like & Library, Playlist).
