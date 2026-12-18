import { readFileSync, statSync } from "node:fs";

/**
 * Pantau file frame pratinjau (ditulis ulang secara atomik oleh fixture tes).
 * Memanggil onFrame setiap kali file berganti. Mengembalikan fungsi untuk berhenti.
 */
export function watchFrames(file: string, intervalMs: number, onFrame: (jpeg: Buffer) => void): () => void {
  let last = "";
  const timer = setInterval(() => {
    try {
      const s = statSync(file);
      const key = `${s.ino}:${s.mtimeMs}:${s.size}`;
      if (key === last) return;
      last = key;
      onFrame(readFileSync(file));
    } catch { /* file belum ada atau sedang diganti */ }
  }, intervalMs);
  return () => clearInterval(timer);
}
