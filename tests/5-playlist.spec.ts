import { test, expect, requireLogin, RUN_N } from "./fixtures.ts";
import { SONG } from "../src/cases.ts";
import { PlaylistActions } from "./pages/playlist.ts";

const NAME = `Autotest run-${RUN_N}`;
const RENAMED = `${NAME} Renamed`;

test.describe("Playlist", { tag: "@PLS" }, () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => { await requireLogin(page); });

  // Bersih-bersih: hanya playlist "Autotest run-*" yang dihapus.
  test.afterAll(async ({ ctx }) => {
    const page = await ctx.newPage();
    await new PlaylistActions(page).cleanupTestPlaylists().catch(() => {});
    await page.close();
  });

  test("TC-PLS-01 Buat playlist baru", async ({ playlists, library, actual }) => {
    await test.step("Hapus sisa playlist tes dari run sebelumnya", () => playlists.cleanupTestPlaylists());
    await test.step(`Buat playlist "${NAME}"`, () => playlists.create(NAME));
    await expect.poll(async () => { await library.openPlaylists(); return library.playlistItem(NAME).count(); },
      { timeout: 30_000, intervals: [2000, 4000], message: `playlist "${NAME}" tidak muncul di Library` }).toBeGreaterThan(0);
    actual(`Playlist "${NAME}" dibuat dan muncul di Library.`);
  });

  test("TC-PLS-02 Tambah lagu ke playlist", async ({ search, playlists, library, actual }) => {
    await test.step(`Cari "${SONG}"`, async () => { await search.openHome(); await search.search(SONG); await search.filter("Songs"); });
    await test.step(`Simpan lagu pertama ke "${NAME}"`, () => playlists.saveRowTo(search.songRows().first(), NAME));
    await test.step(`Buka playlist "${NAME}"`, () => playlists.open(NAME));
    await expect(library.rowByTitle(SONG).first()).toBeVisible({ timeout: 20_000 });
    actual(`"${SONG}" ada di dalam playlist "${NAME}".`);
  });

  test("TC-PLS-03 Ganti nama playlist", async ({ playlists, actual }) => {
    await test.step(`Buka playlist "${NAME}"`, () => playlists.open(NAME));
    await test.step(`Ganti nama menjadi "${RENAMED}"`, () => playlists.rename(RENAMED));
    await expect(playlists.headerTitle()).toHaveText(RENAMED, { timeout: 20_000 });
    actual(`Judul playlist berubah menjadi "${RENAMED}".`);
  });

  test("TC-PLS-04 Hapus playlist", async ({ playlists, library, actual }) => {
    await test.step(`Buka playlist "${RENAMED}"`, () => playlists.open(RENAMED));
    await test.step("Delete playlist", () => playlists.deleteOpened());
    await expect.poll(async () => { await library.openPlaylists(); return library.playlistItem(RENAMED).count(); },
      { timeout: 30_000, intervals: [2000, 4000], message: `playlist "${RENAMED}" masih ada di Library` }).toBe(0);
    actual(`Playlist "${RENAMED}" hilang dari Library.`);
  });
});
