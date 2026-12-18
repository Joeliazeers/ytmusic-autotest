import type { Feature, TestCase } from "./types.ts";

export const FEATURES: Feature[] = [
  { key: "SRC", name: "Search", desc: "Cari lagu, saran, filter", needsLogin: false, serial: false },
  { key: "PLY", name: "Playback", desc: "Putar, pause, next, seek", needsLogin: false, serial: false },
  { key: "EXP", name: "Explore", desc: "Rilisan baru, chart, mood", needsLogin: false, serial: false },
  { key: "LIB", name: "Like & Library", desc: "Like dan Liked music", needsLogin: true, serial: true },
  { key: "PLS", name: "Playlist", desc: "Buat, isi, ubah, hapus", needsLogin: true, serial: true },
];

export const SONG = "Bohemian Rhapsody";
export const ARTIST = "Tulus";
/** Bohemian Rhapsody (Queen), versi lagu resmi di YouTube Music */
export const SONG_VIDEO_ID = "BSTsnWoslP4";

const OPEN = "Buka music.youtube.com";
const LOGIN = "Sesi login aktif";
const NONE = "Tidak ada";

export const CASES: TestCase[] = [
  { id: "TC-SRC-01", feature: "SRC", title: "Cari lagu dengan judul yang valid", precondition: NONE,
    steps: [OPEN, "Klik kolom Search", `Ketik "${SONG}" lalu tekan Enter`],
    expected: `Hasil pencarian menampilkan lagu berjudul "${SONG}".` },
  { id: "TC-SRC-02", feature: "SRC", title: "Saran pencarian muncul saat mengetik", precondition: NONE,
    steps: [OPEN, "Klik kolom Search", `Ketik "${ARTIST.toLowerCase()}" tanpa menekan Enter`],
    expected: `Daftar saran pencarian muncul dan berisi kata "${ARTIST.toLowerCase()}".` },
  { id: "TC-SRC-03", feature: "SRC", title: "Filter hasil ke Songs", precondition: NONE,
    steps: [`Cari "${ARTIST}"`, "Klik filter Songs"],
    expected: "Chip Songs aktif dan hasil yang tampil berupa daftar lagu." },
  { id: "TC-SRC-04", feature: "SRC", title: "Pencarian kosong tidak dijalankan", precondition: NONE,
    steps: [OPEN, "Klik kolom Search tanpa mengetik apa pun", "Tekan Enter"],
    expected: "Halaman tetap di Home dan tidak berpindah ke hasil pencarian." },

  { id: "TC-PLY-01", feature: "PLY", title: "Putar lagu dari hasil pencarian", precondition: NONE,
    steps: [`Cari "${SONG}"`, "Klik lagu pertama di bagian Songs"],
    expected: "Player bar muncul dengan judul lagu yang benar dan waktu putar bertambah." },
  { id: "TC-PLY-02", feature: "PLY", title: "Pause lalu lanjutkan pemutaran", precondition: "Sebuah lagu sedang diputar",
    steps: ["Putar sebuah lagu", "Klik Pause, tunggu 3 detik", "Klik Play"],
    expected: "Waktu putar berhenti saat dijeda, lalu berjalan lagi setelah Play ditekan." },
  { id: "TC-PLY-03", feature: "PLY", title: "Pindah ke lagu berikutnya", precondition: "Sebuah lagu sedang diputar dengan antrean",
    steps: ["Putar sebuah lagu", "Klik Next"],
    expected: "Judul di player bar berganti ke lagu berikutnya di antrean." },
  { id: "TC-PLY-04", feature: "PLY", title: "Kembali ke lagu sebelumnya", precondition: "Lagu kedua di antrean sedang diputar",
    steps: ["Putar sebuah lagu lalu klik Next", "Klik Previous dua kali"],
    expected: "Player kembali ke lagu pertama di antrean." },
  { id: "TC-PLY-05", feature: "PLY", title: "Geser posisi lagu dengan progress bar", precondition: "Sebuah lagu sedang diputar",
    steps: ["Putar sebuah lagu", "Klik progress bar di sekitar posisi 50%"],
    expected: "Waktu putar melompat ke sekitar separuh durasi lagu." },

  { id: "TC-EXP-01", feature: "EXP", title: "New releases tampil di Explore", precondition: NONE,
    steps: [OPEN, "Klik menu Explore"],
    expected: "Bagian rilisan baru muncul dan berisi minimal 1 album atau single." },
  { id: "TC-EXP-02", feature: "EXP", title: "Charts menampilkan lagu teratas", precondition: NONE,
    steps: ["Buka Explore", "Klik Charts"],
    expected: "Halaman Charts tampil dan berisi daftar lagu atau video teratas." },
  { id: "TC-EXP-03", feature: "EXP", title: "Buka kategori Moods & genres", precondition: NONE,
    steps: ["Buka Explore", "Klik Moods & genres", "Pilih kategori pertama"],
    expected: "Halaman kategori terbuka dan berisi playlist." },

  { id: "TC-LIB-01", feature: "LIB", title: "Like lagu dari player bar", precondition: LOGIN,
    steps: [`Putar "${SONG}"`, "Klik ikon Like di player bar"],
    expected: "Tombol Like berubah aktif (tertekan)." },
  { id: "TC-LIB-02", feature: "LIB", title: "Lagu yang di-like muncul di Liked music", precondition: `${LOGIN}, TC-LIB-01 lulus`,
    steps: ["Buka Library lalu Liked music"],
    expected: `Lagu "${SONG}" ada di daftar Liked music.` },
  { id: "TC-LIB-03", feature: "LIB", title: "Unlike lagu lalu hilang dari Liked music", precondition: `${LOGIN}, TC-LIB-02 lulus`,
    steps: [`Putar "${SONG}"`, "Klik Like lagi untuk membatalkan", "Buka Liked music"],
    expected: `Lagu "${SONG}" tidak ada lagi di Liked music.` },
  { id: "TC-LIB-04", feature: "LIB", title: "Library menampilkan playlist pengguna", precondition: LOGIN,
    steps: ["Klik menu Library", "Pilih Playlists"],
    expected: "Daftar playlist milik akun tampil, minimal berisi Liked music." },

  { id: "TC-PLS-01", feature: "PLS", title: "Buat playlist baru", precondition: LOGIN,
    steps: ["Buka Library", "Klik New playlist", "Isi nama \"Autotest run-<n>\" lalu klik Create"],
    expected: "Playlist baru dibuat dan muncul di Library." },
  { id: "TC-PLS-02", feature: "PLS", title: "Tambah lagu ke playlist", precondition: `${LOGIN}, TC-PLS-01 lulus`,
    steps: [`Cari "${SONG}"`, "Buka menu lagu dan pilih Save to playlist", "Pilih playlist tes"],
    expected: `Lagu "${SONG}" muncul di dalam playlist tes.` },
  { id: "TC-PLS-03", feature: "PLS", title: "Ganti nama playlist", precondition: `${LOGIN}, TC-PLS-01 lulus`,
    steps: ["Buka playlist tes", "Klik Edit playlist", "Tambahkan \" Renamed\" ke nama lalu simpan"],
    expected: "Judul playlist berubah sesuai nama baru." },
  { id: "TC-PLS-04", feature: "PLS", title: "Hapus playlist", precondition: `${LOGIN}, TC-PLS-01 lulus`,
    steps: ["Buka playlist tes", "Buka menu playlist lalu pilih Delete playlist", "Konfirmasi Delete"],
    expected: "Playlist hilang dari Library." },
];

export function caseById(id: string): TestCase | undefined {
  return CASES.find(c => c.id === id);
}

export function featureOf(id: string): Feature | undefined {
  const c = caseById(id);
  return c && FEATURES.find(f => f.key === c.feature);
}
