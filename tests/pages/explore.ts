import { expect, type Locator, type Page } from "@playwright/test";
import { url } from "../../src/auth/session.ts";

export class ExplorePage {
  constructor(readonly page: Page) {}

  async open() {
    await this.page.goto(url());
    await this.page.locator("ytmusic-guide-entry-renderer, ytmusic-pivot-bar-item-renderer").filter({ hasText: "Explore" }).first().click();
    await this.page.waitForURL(/\/explore/);
  }

  navButton(name: string): Locator {
    return this.page.locator("ytmusic-navigation-button-renderer, a, button").filter({ hasText: new RegExp(`^\\s*${name}\\s*$`), visible: true }).first();
  }

  carousel(title: string): Locator {
    return this.page.locator("ytmusic-carousel-shelf-renderer", { hasText: title }).filter({ visible: true }).first();
  }

  cards(scope: Locator | Page = this.page): Locator {
    return scope.locator("ytmusic-two-row-item-renderer");
  }

  async waitContent() {
    await expect(this.page.locator("ytmusic-section-list-renderer").first()).toBeVisible({ timeout: 30_000 });
  }
}
