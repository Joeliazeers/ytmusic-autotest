import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";
import { existsSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isLoggedIn, launchProfile, url } from "../src/auth/session.ts";
import { SearchPage } from "./pages/search.ts";
import { Player } from "./pages/player.ts";
import { ExplorePage } from "./pages/explore.ts";
import { LibraryPage } from "./pages/library.ts";
import { PlaylistActions } from "./pages/playlist.ts";

const RUN_DIR = process.env.RUN_DIR;
const HEADED = process.env.HEADED === "1";
export const RUN_N = process.env.RUN_N ?? String(Date.now() % 100000);

type Fixtures = {
  search: SearchPage; player: Player; explore: ExplorePage; library: LibraryPage; playlists: PlaylistActions;
  /** Catat hasil sebenarnya untuk laporan. */
  actual: (text: string) => void;
};
type WorkerFixtures = { ctx: BrowserContext };

export const test = base.extend<Fixtures, WorkerFixtures>({
  ctx: [async ({}, use) => {
    const ctx = await launchProfile({ headless: !HEADED });
    // screenshots: false — film screenshot trace memakai screencast yang sama dengan pratinjau panel
    // dan mengunci ukurannya di 800x500 (buram saat diperbesar). Snapshot DOM tetap direkam.
    await ctx.tracing.start({ screenshots: false, snapshots: true });
    await use(ctx);
    await ctx.tracing.stop().catch(() => {});
    await ctx.close();
  }, { scope: "worker" }],

  page: async ({ ctx }, use, testInfo) => {
    if (RUN_DIR && existsSync(join(RUN_DIR, "STOP"))) testInfo.skip(true, "Dihentikan pengguna.");
    await ctx.tracing.startChunk({ title: testInfo.title });
    const page = ctx.pages().find(p => !p.isClosed()) ?? await ctx.newPage();

    // Pratinjau untuk panel: frame screencast dari browser (maks. 10 fps), ditulis ulang secara atomik.
    // Jauh lebih ringan daripada page.screenshot berulang, yang membuat jendela Chrome tersendat.
    const casting = RUN_DIR ? await page.screencast.start({
      size: { width: 1280, height: 800 }, quality: 70, fps: 10,
      onFrame: ({ data }) => {
        try {
          const tmp = join(RUN_DIR, "live.tmp.jpg");
          writeFileSync(tmp, data);
          renameSync(tmp, join(RUN_DIR, "live.jpg"));
        } catch { /* lewati frame ini */ }
      },
    }).then(() => true, () => false) : false;

    await use(page);

    if (casting) await page.screencast.stop().catch(() => {});
    const failed = testInfo.status !== testInfo.expectedStatus;
    if (failed && !page.isClosed()) {
      const shot = testInfo.outputPath("screenshot.png");
      await page.screenshot({ path: shot }).catch(() => {});
      if (existsSync(shot)) await testInfo.attach("screenshot", { path: shot, contentType: "image/png" });
      const trace = testInfo.outputPath("trace.zip");
      await ctx.tracing.stopChunk({ path: trace }).catch(() => {});
      if (existsSync(trace)) await testInfo.attach("trace", { path: trace, contentType: "application/zip" });
    } else {
      await ctx.tracing.stopChunk().catch(() => {});
    }
  },

  search: async ({ page }, use) => use(new SearchPage(page)),
  player: async ({ page }, use) => use(new Player(page)),
  explore: async ({ page }, use) => use(new ExplorePage(page)),
  library: async ({ page }, use) => use(new LibraryPage(page)),
  playlists: async ({ page }, use) => use(new PlaylistActions(page)),
  actual: async ({}, use, testInfo) => use((text: string) => { testInfo.annotations.push({ type: "actual", description: text }); }),
});

/** Untuk fitur yang butuh akun: gagal dengan pesan jelas jika belum login. */
export async function requireLogin(page: Page) {
  await page.goto(url());
  if (!(await isLoggedIn(page))) throw new Error("Sesi login tidak aktif. Klik Login di panel atau jalankan npm run login, lalu ulangi.");
}

export { expect };
