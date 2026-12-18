import { expect, type Locator, type Page } from "@playwright/test";
import { url } from "../../src/auth/session.ts";

export class SearchPage {
  readonly box: Locator;
  constructor(readonly page: Page) {
    this.box = page.locator("ytmusic-search-box").getByRole("combobox");
  }

  async openHome() {
    await this.page.goto(url());
    await expect(this.box).toBeVisible({ timeout: 30_000 });
  }

  async type(text: string) {
    await this.box.click();
    await this.box.pressSequentially(text, { delay: 60 });
  }

  suggestions(): Locator {
    return this.page.locator("ytmusic-search-suggestion").filter({ visible: true });
  }

  async search(text: string) {
    await this.type(text);
    await this.box.press("Enter");
    await this.page.waitForURL(/\/search\?/);
    await expect(this.results().first()).toBeVisible({ timeout: 30_000 });
  }

  results(): Locator {
    return this.page.locator("ytmusic-section-list-renderer ytmusic-responsive-list-item-renderer, ytmusic-card-shelf-renderer").filter({ visible: true });
  }

  chip(name: string): Locator {
    return this.page.locator("ytmusic-chip-cloud-chip-renderer", { hasText: new RegExp(`^\\s*${name}\\s*$`) }).first();
  }

  async filter(name: "Songs" | "Videos" | "Albums" | "Artists") {
    await this.chip(name).click();
    await expect(this.chip(name)).toHaveAttribute("is-selected", "");
    await expect(this.shelf(name)).toBeVisible({ timeout: 30_000 });
  }

  shelf(title: string): Locator {
    return this.page.locator("ytmusic-shelf-renderer", { has: this.page.locator("h2", { hasText: title }) }).filter({ visible: true }).first();
  }

  songRows(): Locator {
    return this.shelf("Songs").locator("ytmusic-responsive-list-item-renderer");
  }

  rowTitle(row: Locator): Locator {
    return row.locator(".title").first();
  }

  /** Cari lagu lewat filter Songs lalu putar baris pertama. Mengembalikan judulnya. */
  async playFirstSong(query: string): Promise<string> {
    await this.search(query);
    await this.filter("Songs");
    const row = this.songRows().first();
    const title = (await this.rowTitle(row).innerText()).trim();
    await row.locator(".title a").first().click();
    return title;
  }
}
