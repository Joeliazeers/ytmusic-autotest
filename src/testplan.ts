export type PlanBlock =
  | { p: string }
  | { list: string[] }
  | { columns: { title: string; items: string[] }[] }
  | { table: { head: string[]; rows: string[][] } };

export interface PlanSection { id: string; title: string; blocks: PlanBlock[] }

export const TESTPLAN: { title: string; sections: PlanSection[] } = {
  title: "Test plan: YouTube Music versi web",
  sections: [
    { id: "tujuan", title: "Tujuan", blocks: [
      { p: "Memastikan lima fitur utama YouTube Music web berjalan sesuai harapan dari sisi pengguna yang sudah login, dengan pengujian otomatis yang bisa diulang kapan saja dengan hasil yang sama." },
    ] },
    { id: "lingkup", title: "Ruang lingkup", blocks: [
      { columns: [
        { title: "Diuji", items: [
          "Search: pencarian, saran, filter, pencarian kosong",
          "Playback: putar, pause, next, previous, seek",
          "Explore: rilisan baru, Charts, Moods & genres",
          "Like & Library: like, Liked music, unlike, daftar playlist",
          "Playlist: buat, tambah lagu, ganti nama, hapus",
        ] },
        { title: "Tidak diuji", items: [
          "Login Google, karena Google memblokir login dari browser otomatis. Login dilakukan manual sekali sebelum pengujian.",
          "Iklan, kualitas audio, dan performa",
          "Aplikasi mobile dan YouTube Music Premium",
        ] },
      ] },
    ] },
    { id: "strategi", title: "Strategi", blocks: [
      { p: "Pengujian black-box end-to-end melalui antarmuka web memakai Playwright (TypeScript) dan Google Chrome. Setiap fitur punya satu file spec. Like & Library dan Playlist dijalankan berurutan karena saling bergantung; jika satu tes gagal, tes berikutnya dalam grup itu dilewati." },
      { p: "Tes aman untuk akun pribadi: playlist tes diberi nama unik per run (Autotest run-<n>) dan hanya playlist dengan pola itu yang dihapus. Keadaan like lagu tes dicatat sebelum tes dan dipulihkan sesudahnya." },
      { p: "Elemen dicari lewat role, label, dan teks yang terlihat oleh pengguna. Tampilan YouTube Music dipaksa ke bahasa Inggris (hl=en) supaya selector stabil." },
    ] },
    { id: "lingkungan", title: "Lingkungan", blocks: [
      { table: { head: ["Komponen", "Nilai"], rows: [
        ["Aplikasi", "music.youtube.com"],
        ["Browser", "Google Chrome stabil dengan profil khusus tes"],
        ["Akun", "Akun Google, sebaiknya khusus pengujian"],
        ["Tools", "Node.js 22, Playwright, panel kontrol dan laporan HTML"],
        ["Sistem operasi", "Linux"],
      ] } },
    ] },
    { id: "kriteria", title: "Kriteria masuk & keluar", blocks: [
      { p: "Masuk: sesi login tersimpan dan masih berlaku (untuk Like & Library dan Playlist), koneksi internet stabil, dan Google Chrome terpasang." },
      { p: "Keluar: semua test case yang dipilih sudah dijalankan, setiap kegagalan tercatat dengan screenshot dan trace, dan data tes sudah dibersihkan dari akun." },
    ] },
    { id: "risiko", title: "Risiko", blocks: [
      { table: { head: ["Risiko", "Dampak", "Mitigasi"], rows: [
        ["Sesi login kedaluwarsa", "Tinggi", "Sesi dicek sebelum run. Jika tidak aktif, login ulang lewat panel atau npm run login."],
        ["Google menolak login di browser otomatis", "Tinggi", "Memakai Chrome asli dengan profil persisten, bukan Chromium bawaan Playwright."],
        ["Iklan muncul sebelum lagu diputar", "Sedang", "Tunggu tombol Skip lalu lewati iklan, dengan batas waktu 30 detik."],
        ["Tampilan YouTube Music berubah", "Sedang", "Selector berbasis role dan teks, dikumpulkan di page object."],
        ["Isi chart dan rekomendasi berubah setiap hari", "Rendah", "Periksa struktur halaman dan jumlah item, bukan judul lagu tertentu."],
      ] } },
    ] },
  ],
};
