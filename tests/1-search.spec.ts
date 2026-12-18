import { test, expect } from "./fixtures.ts";
import { ARTIST, SONG } from "../src/cases.ts";

test.describe("Search", { tag: "@SRC" }, () => {
  test("TC-SRC-01 Cari lagu dengan judul yang valid", async ({ search, actual }) => {
    await test.step("Buka YouTube Music", () => search.openHome());
    await test.step(`Cari "${SONG}"`, () => search.search(SONG));
    const titles = (await search.results().allInnerTexts()).map(t => t.replace(/\s+/g, " "));
    const hit = titles.find(t => t.toLowerCase().includes(SONG.toLowerCase()));
    expect(hit, `tidak ada hasil berisi "${SONG}"`).toBeTruthy();
    actual(`Hasil pencarian memuat "${SONG}" (${titles.length} hasil).`);
  });

  test("TC-SRC-02 Saran pencarian muncul saat mengetik", async ({ search, actual }) => {
    const q = ARTIST.toLowerCase();
    await test.step("Buka YouTube Music", () => search.openHome());
    await test.step(`Ketik "${q}"`, () => search.type(q));
    await expect(search.suggestions().first()).toBeVisible();
    // Daftar bisa ikut memuat riwayat atau tren; yang diuji: saran untuk kata kunci benar-benar muncul.
    await expect.poll(async () => (await search.suggestions().allInnerTexts()).filter(s => s.toLowerCase().includes(q)).length,
      { message: `tidak ada saran berisi "${q}"` }).toBeGreaterThan(0);
    const items = (await search.suggestions().allInnerTexts()).map(s => s.trim()).filter(Boolean);
    const match = items.filter(s => s.toLowerCase().includes(q));
    actual(`Muncul ${items.length} saran, ${match.length} di antaranya berisi "${q}" (misalnya "${match[0]}").`);
  });

  test("TC-SRC-03 Filter hasil ke Songs", async ({ search, actual }) => {
    await test.step(`Cari "${ARTIST}"`, async () => { await search.openHome(); await search.search(ARTIST); });
    await test.step("Klik filter Songs", () => search.filter("Songs"));
    await expect(search.songRows().first()).toBeVisible();
    const n = await search.songRows().count();
    expect(n).toBeGreaterThan(0);
    actual(`Chip Songs aktif, tampil ${n} lagu.`);
  });

  test("TC-SRC-04 Pencarian kosong tidak dijalankan", async ({ search, page, actual }) => {
    await test.step("Buka YouTube Music", () => search.openHome());
    const before = page.url();
    await test.step("Tekan Enter di kolom Search yang kosong", async () => {
      await search.box.click();
      await search.box.press("Enter");
      await page.waitForTimeout(2000);
    });
    expect(page.url()).not.toContain("/search");
    expect(page.url()).toBe(before);
    actual("Halaman tetap di Home, tidak ada pencarian yang dijalankan.");
  });
});
