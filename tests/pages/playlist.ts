import { expect, type Locator, type Page } from "@playwright/test";
import { LibraryPage } from "./library.ts";
import { isTestPlaylistTitle } from "../../src/server/guards.ts";

const exact = (s: string) => new RegExp(`^\\s*${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`);

/** Membuat, mengisi, mengubah, dan menghapus playlist milik akun. */
export class PlaylistActions {
  readonly lib: LibraryPage;
  constructor(readonly page: Page) { this.lib = new LibraryPage(page); }

  /** Item menu popup (titik tiga) dengan teks tertentu. */
  menuItem(text: string): Locator {
    return this.page.locator("ytmusic-menu-popup-renderer, tp-yt-iron-dropdown, [role=menu]")
      .locator("ytmusic-menu-navigation-item-renderer, ytmusic-menu-service-item-renderer, ytmusic-toggle-menu-service-item-renderer, [role=menuitem], tp-yt-paper-item")
      .filter({ hasText: exact(text) }).first();
  }

  dialog(): Locator {
    return this.page.locator("tp-yt-paper-dialog:visible, ytmusic-dialog:visible, [role=dialog]:visible").last();
  }

  titleField(): Locator {
    const d = this.dialog();
    return d.getByRole("textbox", { name: /title/i }).or(d.locator("ytmusic-playlist-form input, ytmusic-playlist-form textarea, input[type=text], textarea")).first();
  }

  async create(name: string) {
    await this.lib.openPlaylists();
    const btn = this.page.getByRole("button", { name: "New playlist" })
      .or(this.page.locator("ytmusic-two-row-item-renderer", { hasText: "New playlist" })).first();
    await btn.click();
    await this.titleField().fill(name);
    await this.dialog().getByRole("button", { name: exact("Create") }).click();
    await expect(this.dialog()).toBeHidden({ timeout: 15_000 }).catch(() => {});
  }

  async open(name: string) {
    await this.lib.openPlaylists();
    const item = this.lib.playlistItem(name).first();
    await expect(item, `playlist "${name}" tidak ditemukan di Library`).toBeVisible({ timeout: 20_000 });
    await item.locator("a").first().click();
    await this.page.waitForURL(/playlist\?list=/);
    await expect(this.header()).toBeVisible({ timeout: 20_000 });
  }

  header(): Locator {
    return this.page.locator("ytmusic-responsive-header-renderer, ytmusic-editable-playlist-detail-header-renderer, ytmusic-detail-header-renderer").first();
  }

  headerTitle(): Locator {
    return this.header().locator("h1, h2, .title").first();
  }

  /** Simpan baris lagu ke playlist lewat menu titik tiga. */
  async saveRowTo(row: Locator, playlist: string) {
    await row.hover();
    await row.getByRole("button", { name: "Action menu" }).click();
    await this.menuItem("Save to playlist").click();
    const target = this.page.locator("ytmusic-add-to-playlist-renderer")
      .locator("ytmusic-playlist-add-to-option-renderer, button, [role=button]")
      .filter({ hasText: playlist }).first();
    await target.click();
    await expect(this.page.locator("ytmusic-add-to-playlist-renderer")).toBeHidden({ timeout: 15_000 }).catch(() => {});
  }

  async rename(newName: string) {
    await this.header().getByRole("button", { name: /edit playlist/i }).first().click();
    await this.titleField().fill(newName);
    await this.dialog().getByRole("button", { name: exact("Save") }).click();
  }

  /** Hapus playlist yang sedang terbuka. Menolak jika judulnya bukan playlist tes. */
  async deleteOpened() {
    const title = (await this.headerTitle().innerText()).trim();
    if (!isTestPlaylistTitle(title)) throw new Error(`Batal menghapus: playlist yang terbuka "${title}" bukan playlist tes (Autotest run-<n>).`);
    await this.header().getByRole("button", { name: /^\s*(Action menu|More actions|More)\s*$/i }).first().click();
    await this.menuItem("Delete playlist").click();
    await this.dialog().getByRole("button", { name: /^\s*(Delete|Yes)\s*$/ }).click();
    await this.page.waitForURL(u => !u.toString().includes("playlist?list="), { timeout: 20_000 }).catch(() => {});
  }

  /** Hapus semua playlist bernama "Autotest run-*" (sisa run sebelumnya). Tidak menyentuh playlist lain. */
  async cleanupTestPlaylists() {
    for (let i = 0; i < 10; i++) {
      await this.lib.openPlaylists();
      const left = (await this.lib.playlistTitles()).find(isTestPlaylistTitle);
      if (!left) return;
      await this.open(left);
      await this.deleteOpened();
    }
  }
}
