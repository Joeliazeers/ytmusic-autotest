import { test, expect, requireLogin } from "./fixtures.ts";
import { SONG, SONG_VIDEO_ID } from "../src/cases.ts";
import { url } from "../src/auth/session.ts";
import { Player } from "./pages/player.ts";
import type { Page } from "@playwright/test";

async function openSong(page: Page, player: Player) {
  await page.goto(url(`watch?v=${SONG_VIDEO_ID}`));
  await expect(player.likeButton()).toBeVisible({ timeout: 30_000 });
}
const isLiked = async (player: Player) => (await player.likeButton().getAttribute("aria-pressed")) === "true";
async function setLiked(player: Player, want: boolean) {
  if ((await isLiked(player)) !== want) await player.likeButton().click();
  await expect(player.likeButton()).toHaveAttribute("aria-pressed", String(want));
}

test.describe("Like & Library", { tag: "@LIB" }, () => {
  test.describe("Like lalu unlike", () => {
    test.describe.configure({ mode: "serial" });
    /** Keadaan like sebelum tes, untuk dipulihkan di akhir. */
    let wasLiked: boolean | undefined;

    test.beforeEach(async ({ page }) => { await requireLogin(page); });

    test.afterAll(async ({ ctx }) => {
      if (wasLiked === undefined) return;
      const page = await ctx.newPage();
      const player = new Player(page);
      await openSong(page, player);
      await setLiked(player, wasLiked);
      await page.close();
    });

    test("TC-LIB-01 Like lagu dari player bar", async ({ page, player, actual }) => {
      await test.step(`Buka lagu "${SONG}"`, () => openSong(page, player));
      wasLiked = await isLiked(player);
      if (wasLiked) await test.step("Lagu sudah di-like sebelumnya: batalkan dulu (dipulihkan di akhir)", () => setLiked(player, false));
      await test.step("Klik Like", () => player.likeButton().click());
      await expect(player.likeButton()).toHaveAttribute("aria-pressed", "true");
      actual(`Tombol Like aktif.${wasLiked ? " Lagu sebelumnya sudah di-like, keadaan itu dipulihkan setelah tes." : ""}`);
    });

    test("TC-LIB-02 Lagu yang di-like muncul di Liked music", async ({ library, actual }) => {
      await test.step("Buka Liked music", () => library.openLiked());
      await expect(library.rowByVideo(SONG_VIDEO_ID).first(), `"${SONG}" tidak muncul di Liked music dalam 10 detik`).toBeVisible({ timeout: 10_000 });
      actual(`"${SONG}" ada di Liked music.`);
    });

    test("TC-LIB-03 Unlike lagu lalu hilang dari Liked music", async ({ page, player, library, actual }) => {
      await test.step(`Buka lagu "${SONG}"`, () => openSong(page, player));
      await test.step("Klik Like lagi untuk membatalkan", () => setLiked(player, false));
      await test.step("Buka Liked music", () => library.openLiked());
      await expect.poll(async () => { await library.openLiked(); return library.rowByVideo(SONG_VIDEO_ID).count(); },
        { timeout: 30_000, intervals: [2000, 5000], message: `"${SONG}" masih ada di Liked music` }).toBe(0);
      actual(`"${SONG}" tidak ada lagi di Liked music.`);
    });
  });

  test("TC-LIB-04 Library menampilkan playlist pengguna", async ({ page, library, actual }) => {
    await requireLogin(page);
    await test.step("Buka Library > Playlists", () => library.openPlaylists());
    await expect(library.playlistItem("Liked music").first()).toBeVisible({ timeout: 20_000 });
    const titles = await library.playlistTitles();
    actual(`Library menampilkan ${titles.length} playlist, termasuk Liked music.`);
  });
});
