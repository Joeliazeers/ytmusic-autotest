/** Alasan run ditolak, atau undefined jika boleh jalan. Profil Chrome hanya bisa dipakai satu proses. */
export function runBlockReason(s: { loginOpen: boolean; checking: boolean; loggedIn: boolean; needsLogin: boolean }): string | undefined {
  if (s.loginOpen) return "Jendela login masih terbuka. Selesaikan login dan tutup jendelanya dulu.";
  if (s.checking) return "Sesi login sedang dicek dan profil Chrome sedang dipakai. Tunggu beberapa detik lalu coba lagi.";
  if (s.needsLogin && !s.loggedIn) return "Login dulu untuk menguji Like & Library dan Playlist.";
  return undefined;
}

/** Tolak permintaan dari host lain (mencegah halaman web lain memicu aksi atau DNS rebinding). */
export function isAllowedHost(host: string | undefined, port: number): boolean {
  return host === `127.0.0.1:${port}` || host === `localhost:${port}`;
}

/** Hanya playlist buatan tes ("Autotest run-<n>" atau "... Renamed") yang boleh dihapus. */
export function isTestPlaylistTitle(title: string): boolean {
  return /^Autotest run-\d+( Renamed)?$/.test(title.trim());
}
