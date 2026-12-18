import { test, expect } from "./fixtures.ts";

test.describe("Explore", { tag: "@EXP" }, () => {
  test.beforeEach(async ({ explore }) => {
    await test.step("Buka menu Explore", () => explore.open());
  });

  test("TC-EXP-01 New releases tampil di Explore", async ({ explore, actual }) => {
    await explore.waitContent();
    const shelf = explore.carousel("New albums & singles");
    await expect(shelf).toBeVisible({ timeout: 30_000 });
    const n = await explore.cards(shelf).count();
    expect(n).toBeGreaterThan(0);
    actual(`Bagian "New albums & singles" tampil dengan ${n} rilisan.`);
  });

  test("TC-EXP-02 Charts menampilkan lagu teratas", async ({ explore, page, actual }) => {
    await test.step("Klik Charts", () => explore.navButton("Charts").click());
    await page.waitForURL(/\/charts/);
    await expect(page.getByRole("heading", { name: "Charts", level: 1 })).toBeVisible({ timeout: 30_000 });
    // Isi Charts tergantung wilayah: daftar lagu, video, dan/atau artis teratas.
    const shelves = page.locator("ytmusic-carousel-shelf-renderer, ytmusic-shelf-renderer").filter({ visible: true });
    await expect(shelves.first()).toBeVisible({ timeout: 30_000 });
    const names = (await page.getByRole("heading", { level: 2 }).filter({ visible: true }).allInnerTexts()).map(s => s.trim()).filter(Boolean);
    const entries = await shelves.locator("ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer").count();
    expect(entries).toBeGreaterThanOrEqual(3);
    actual(`Halaman Charts tampil dengan bagian ${names.map(n => `"${n}"`).join(", ")} (${entries} entri).`);
  });

  test("TC-EXP-03 Buka kategori Moods & genres", async ({ explore, page, actual }) => {
    await test.step("Klik Moods & genres", () => explore.navButton("Moods & genres").click());
    await page.waitForURL(/moods_and_genres/);
    const cats = page.locator("ytmusic-navigation-button-renderer");
    await expect(cats.first()).toBeVisible({ timeout: 30_000 });
    const name = (await cats.first().innerText()).trim();
    await test.step(`Pilih kategori "${name}"`, () => cats.first().click());
    const lists = explore.cards(page.locator("ytmusic-carousel-shelf-renderer, ytmusic-grid-renderer"));
    await expect(lists.first()).toBeVisible({ timeout: 30_000 });
    const n = await lists.count();
    expect(n).toBeGreaterThan(0);
    actual(`Kategori "${name}" terbuka dengan ${n} playlist.`);
  });
});
