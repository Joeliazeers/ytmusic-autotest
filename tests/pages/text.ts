/** Label tombol Like: "Like" (player bar klasik) atau "like this video along with …" (player bar baru). */
export const LIKE_LABEL = /^like(?: this\b|$)/i;

/** Regex judul utuh, tanpa membedakan huruf besar/kecil ("Liked music" vs "Liked Music"). */
export function exactText(s: string): RegExp {
  return new RegExp(`^\\s*${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i");
}
