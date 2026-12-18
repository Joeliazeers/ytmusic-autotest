import { expect, type Locator, type Page } from "@playwright/test";
import { url } from "../../src/auth/session.ts";
import { exactText } from "./text.ts";

/** Halaman Library, Liked music, dan halaman playlist. */
export class LibraryPage {
  constructor(readonly page: Page) {}

  async openLiked() {
    await this.page.goto(url("playlist?list=LM"));
    await expect(this.page.locator("ytmusic-section-list-renderer").first()).toBeVisible({ timeout: 30_000 });
  }

  async openPlaylists() {
    await this.page.goto(url("library/playlists"));
    await expect(this.page.locator("ytmusic-section-list-renderer").first()).toBeVisible({ timeout: 30_000 });
  }

  rows(): Locator {
    return this.page.locator("ytmusic-section-list-renderer ytmusic-responsive-list-item-renderer, ytmusic-playlist-shelf-renderer ytmusic-responsive-list-item-renderer");
  }

  rowByTitle(title: string): Locator {
    return this.rows().filter({ has: this.page.locator(".title", { hasText: title }) });
  }

  /** Baris lagu berdasarkan ID video (lebih tepat daripada judul, yang bisa sama untuk versi lain). */
  rowByVideo(videoId: string): Locator {
    return this.rows().filter({ has: this.page.locator(`a[href*="v=${videoId}"]`) });
  }

  /** Kartu atau baris playlist di Library dengan judul persis. */
  playlistItem(title: string | RegExp): Locator {
    const t = typeof title === "string" ? exactText(title) : title;
    return this.page.locator("ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer")
      .filter({ has: this.page.locator(".title, yt-formatted-string.title", { hasText: t }) });
  }

  async playlistTitles(): Promise<string[]> {
    const items = this.page.locator("ytmusic-two-row-item-renderer .title, ytmusic-responsive-list-item-renderer .title");
    return (await items.allInnerTexts()).map(s => s.trim()).filter(Boolean);
  }
}
