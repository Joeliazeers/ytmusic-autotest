# YT Music Autotest

Program automation test untuk 5 fitur utama YouTube Music versi web (music.youtube.com), dengan panel kontrol di browser dan laporan HTML untuk setiap run.

| Fitur | Test case | Butuh login |
|---|---|---|
| Search | TC-SRC-01 s.d. 04 | Tidak |
| Playback | TC-PLY-01 s.d. 05 | Tidak |
| Explore | TC-EXP-01 s.d. 03 | Tidak |
| Like & Library | TC-LIB-01 s.d. 04 | Ya |
| Playlist | TC-PLS-01 s.d. 04 | Ya |

## Kebutuhan
- Node.js 22
- Google Chrome (stabil) terpasang
- Akun Google untuk fitur Like & Library dan Playlist. Sebaiknya akun khusus tes, meskipun tes tetap dibuat aman untuk akun pribadi.

## Instalasi
```bash
npm install
```

## Login (sekali saja)
Google memblokir login dari browser otomatis, jadi login dilakukan manual:

- **Dari panel:** klik **Login ke YouTube Music**, login di jendela Chrome yang terbuka, lalu klik **Saya sudah login**.
- **Dari terminal:** `npm run login`, login, lalu tutup jendela Chrome.

Sesi disimpan di `.auth/chrome-profile/`. Folder ini berisi cookie akun Anda, jadi jangan dibagikan atau ikut dikumpulkan.

## Menjalankan
```bash
npm start
```
Buka http://127.0.0.1:4321, pilih fitur, lalu klik **Jalankan**. Progres, pratinjau browser, dan log tampil langsung di panel. Setelah run selesai, klik **Buka laporan**.

Tanpa panel:
```bash
npm run test:e2e                         # semua tes
npx playwright test --grep "@SRC|@EXP"   # fitur tertentu
HEADED=1 npx playwright test             # dengan jendela Chrome terlihat
```

## Hasil yang bisa dikumpulkan
- **Laporan per run:** `runs/run-<n>/report/`. Folder ini mandiri, bisa di-zip.
- **Dokumen:** `npm run export:docs` menghasilkan `docs/test-plan.md`, `docs/test-cases.md`, dan `docs/test-cases.xlsx`. Kolom Actual Result dan Status diisi dari run terakhir yang selesai penuh.
- **Trace tes yang gagal:** `npx playwright show-trace <file-trace.zip>`.

## Catatan perilaku
- Playlist tes diberi nama `Autotest run-<n>`. Hanya playlist dengan pola itu yang dihapus saat bersih-bersih.
- Keadaan like lagu tes (Bohemian Rhapsody) dicatat sebelum tes dan dipulihkan sesudahnya.
- **Hentikan run:** tes yang sedang berjalan diselesaikan dulu, sisanya ditandai dilewati.
- **Ulangi yang gagal:** untuk Like & Library dan Playlist, seluruh grup fitur diulang karena tes di dalamnya saling bergantung.

## Pengembangan
```bash
npm run test:unit    # unit test program (runner, reporter, laporan, ekspor)
npm run typecheck
```
