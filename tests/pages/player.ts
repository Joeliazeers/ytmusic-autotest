import { expect, type Locator, type Page } from "@playwright/test";
import { LIKE_LABEL } from "./text.ts";

/**
 * Player bar di bawah layar. YouTube Music memakai dua tampilan berbeda tergantung akun:
 * klasik (ytmusic-player-bar) dan baru (ytmusic-miniplayer). Keduanya didukung.
 */
export class Player {
  readonly bar: Locator;
  constructor(readonly page: Page) {
    this.bar = page.locator("ytmusic-player-bar, ytmusic-miniplayer").filter({ visible: true }).first();
  }

  title(): Locator {
    return this.page.locator("ytmusic-player-bar .title, ytmusic-miniplayer .ytmusicTrackInfoTitle").filter({ visible: true }).first();
  }
  button(name: "Play" | "Pause" | "Next" | "Previous"): Locator {
    return this.bar.getByRole("button", { name, exact: true });
  }
  likeButton(): Locator { return this.bar.getByRole("button", { name: LIKE_LABEL }).first(); }
  /** Klasik: progressbar "Seek slider"; baru: slider "Seek slider". */
  seek(): Locator {
    return this.bar.getByRole("slider", { name: "Seek slider" }).or(this.bar.getByRole("progressbar", { name: "Seek slider" })).first();
  }

  /** Waktu putar dari elemen video, dalam detik. */
  async time(): Promise<{ t: number; d: number; paused: boolean }> {
    return this.page.evaluate(() => {
      const v = document.querySelector("video");
      return v ? { t: v.currentTime, d: v.duration || 0, paused: v.paused } : { t: 0, d: 0, paused: true };
    });
  }

  /** Lewati iklan jika ada (maksimal 30 detik). */
  async skipAdIfPresent() {
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      const ad = await this.page.locator(".ad-showing").count();
      if (!ad) return;
      const skip = this.page.locator(".ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button").first();
      if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
      await this.page.waitForTimeout(1000);
    }
  }

  /** Tunggu sampai lagu benar-benar berjalan (bukan iklan) dan waktu bertambah. */
  async waitPlaying() {
    await expect(this.bar).toBeVisible({ timeout: 30_000 });
    await this.skipAdIfPresent();
    await expect.poll(async () => (await this.time()).t, { timeout: 30_000, message: "waktu putar tidak bertambah" }).toBeGreaterThan(1);
  }

  async ensurePlaying() {
    if ((await this.time()).paused && await this.button("Play").isVisible().catch(() => false)) await this.button("Play").click();
    await this.waitPlaying();
  }
}
