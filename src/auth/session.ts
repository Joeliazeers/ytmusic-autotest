import { chromium, type BrowserContext, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const PROFILE_DIR = process.env.YTM_PROFILE_DIR ?? join(ROOT, ".auth", "chrome-profile");
export const BASE = "https://music.youtube.com";
export const url = (path = "") => `${BASE}/${path}${path.includes("?") ? "&" : "?"}hl=en`;

let chromeVersion: string | undefined;
function realUserAgent(): string {
  if (!chromeVersion) {
    try { chromeVersion = /([\d.]+)/.exec(execFileSync("google-chrome", ["--version"], { encoding: "utf8" }))?.[1]; } catch { /* default di bawah */ }
  }
  return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion ?? "140.0.0.0"} Safari/537.36`;
}

export class ProfileBusyError extends Error {
  constructor() { super("Profil Chrome sedang dipakai jendela lain. Tutup jendela login Chrome dulu, lalu coba lagi."); }
}

/** Buka Chrome asli dengan profil tersimpan (sesi login). */
export async function launchProfile(opts: { headless: boolean }): Promise<BrowserContext> {
  mkdirSync(PROFILE_DIR, { recursive: true });
  try {
    return await chromium.launchPersistentContext(PROFILE_DIR, {
      channel: "chrome",
      headless: opts.headless,
      locale: "en-US",
      viewport: { width: 1280, height: 800 },
      // UA "HeadlessChrome" ditolak YouTube Music, jadi mode headless memakai UA Chrome biasa.
      ...(opts.headless ? { userAgent: realUserAgent() } : {}),
      // Google menolak login di browser yang mengumumkan dirinya dikendalikan otomatis.
      ignoreDefaultArgs: ["--enable-automation"],
      args: ["--disable-blink-features=AutomationControlled"],
    });
  } catch (e) {
    if (/ProcessSingleton|profile.*in use|SingletonLock|existing browser session/i.test(String(e))) throw new ProfileBusyError();
    throw e;
  }
}

/** Sudah login jika navigasi termuat dan tidak ada tautan "Sign in". */
export async function isLoggedIn(page: Page): Promise<boolean> {
  await page.locator("ytmusic-nav-bar").waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  return (await page.locator("ytmusic-nav-bar a", { hasText: /^\s*Sign in\s*$/ }).count()) === 0;
}

/** Kedaluwarsa sesi dari cookie Google, jika ada. */
export async function sessionExpiry(ctx: BrowserContext): Promise<string | undefined> {
  const c = (await ctx.cookies(BASE)).find(c => /^(__Secure-3PSID|SID)$/.test(c.name) && c.expires > 0);
  return c ? new Date(c.expires * 1000).toISOString() : undefined;
}

export async function checkSession(): Promise<{ loggedIn: boolean; expires?: string }> {
  const ctx = await launchProfile({ headless: true });
  try {
    const page = ctx.pages()[0] ?? await ctx.newPage();
    await page.goto(url());
    const loggedIn = await isLoggedIn(page);
    return { loggedIn, ...(loggedIn ? { expires: await sessionExpiry(ctx) } : {}) };
  } finally {
    await ctx.close();
  }
}

export interface LoginHandle { closed: Promise<void>; finish(): Promise<void> }

/** Buka jendela Chrome untuk login manual. Selesai saat pengguna menutup jendela atau memanggil finish(). */
export async function openLogin(): Promise<LoginHandle> {
  const ctx = await launchProfile({ headless: false });
  const page = ctx.pages()[0] ?? await ctx.newPage();
  await page.goto(url());
  const closed = new Promise<void>(res => ctx.on("close", () => res()));
  return { closed, finish: async () => { await ctx.close().catch(() => {}); } };
}

export function resetProfile() {
  if (existsSync(PROFILE_DIR)) rmSync(PROFILE_DIR, { recursive: true, force: true });
}
