import { openLogin, checkSession } from "../src/auth/session.ts";

console.log("Membuka Chrome. Login dengan akun Google Anda (sebaiknya akun khusus tes),");
console.log("tunggu sampai YouTube Music terbuka, lalu TUTUP jendela Chrome itu.");
const h = await openLogin();
await h.closed;
const s = await checkSession();
console.log(s.loggedIn ? "Sesi login tersimpan. Tes Like & Library dan Playlist siap dijalankan." : "Belum terdeteksi login. Jalankan npm run login lagi.");
