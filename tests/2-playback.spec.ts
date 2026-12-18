import { test, expect } from "./fixtures.ts";
import { SONG } from "../src/cases.ts";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

test.describe("Playback", { tag: "@PLY" }, () => {
  test.beforeEach(async ({ search, player }) => {
    await test.step(`Putar "${SONG}" dari hasil pencarian`, async () => {
      await search.openHome();
      await search.playFirstSong(SONG);
      await player.waitPlaying();
    });
  });

  test("TC-PLY-01 Putar lagu dari hasil pencarian", async ({ player, actual }) => {
    await expect(player.title()).toContainText(SONG);
    const a = (await player.time()).t;
    await player.page.waitForTimeout(2500);
    const b = (await player.time()).t;
    expect(b).toBeGreaterThan(a);
    actual(`Lagu "${await player.title().innerText()}" diputar, waktu berjalan dari ${fmt(a)} ke ${fmt(b)}.`);
  });

  test("TC-PLY-02 Pause lalu lanjutkan pemutaran", async ({ player, page, actual }) => {
    await test.step("Klik Pause", () => player.button("Pause").click());
    await expect.poll(async () => (await player.time()).paused).toBe(true);
    const p1 = (await player.time()).t;
    await page.waitForTimeout(3000);
    const p2 = (await player.time()).t;
    expect(Math.abs(p2 - p1)).toBeLessThan(0.5);
    await test.step("Klik Play", () => player.button("Play").click());
    await expect.poll(async () => (await player.time()).t, { timeout: 15_000 }).toBeGreaterThan(p2 + 1);
    actual(`Waktu berhenti di ${fmt(p1)} selama 3 detik, lalu lanjut setelah Play.`);
  });

  test("TC-PLY-03 Pindah ke lagu berikutnya", async ({ player, actual }) => {
    const first = (await player.title().innerText()).trim();
    await test.step("Klik Next", () => player.button("Next").click());
    await expect(player.title()).not.toHaveText(first, { timeout: 20_000 });
    const next = (await player.title().innerText()).trim();
    actual(`Lagu berganti dari "${first}" ke "${next}".`);
  });

  test("TC-PLY-04 Kembali ke lagu sebelumnya", async ({ player, actual }) => {
    const first = (await player.title().innerText()).trim();
    await test.step("Klik Next", () => player.button("Next").click());
    await expect(player.title()).not.toHaveText(first, { timeout: 20_000 });
    await player.waitPlaying();
    await test.step("Klik Previous sampai kembali ke lagu pertama", async () => {
      for (let i = 0; i < 2 && (await player.title().innerText()).trim() !== first; i++) {
        await player.button("Previous").click();
        await player.page.waitForTimeout(2000);
      }
    });
    await expect(player.title()).toHaveText(first, { timeout: 15_000 });
    actual(`Player kembali ke "${first}".`);
  });

  test("TC-PLY-05 Geser posisi lagu dengan progress bar", async ({ player, actual }) => {
    const { d } = await player.time();
    expect(d).toBeGreaterThan(30);
    await test.step("Klik progress bar di posisi 50%", async () => {
      const box = (await player.seek().boundingBox())!;
      await player.page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
    });
    await expect.poll(async () => (await player.time()).t, { timeout: 15_000 }).toBeGreaterThan(d * 0.4);
    const t = (await player.time()).t;
    expect(t).toBeLessThan(d * 0.6);
    actual(`Waktu melompat ke ${fmt(t)} dari ${fmt(d)}.`);
  });
});
