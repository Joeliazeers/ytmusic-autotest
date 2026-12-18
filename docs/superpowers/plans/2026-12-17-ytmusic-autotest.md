# YT Music Autotest Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Program automation test 20 test case untuk 5 fitur YouTube Music web, dengan panel kontrol lokal, laporan HTML per run, dan ekspor test plan/test case.

**Architecture:** Server Express (TypeScript, dijalankan dengan `tsx`) menyajikan panel `web/` dan API. Run dijalankan sebagai child process `playwright test` dengan reporter kustom yang menulis event JSON per baris ke stdout. Server menyimpan hasil ke `runs/`, meneruskan event ke panel lewat SSE, dan membuat laporan HTML setelah run selesai. Semua test case berasal dari satu sumber, `src/cases.ts`.

**Tech Stack:** Node 22, TypeScript, tsx, @playwright/test (channel chrome), express, exceljs, node:test.

**Spec:** `docs/superpowers/specs/2026-12-17-ytmusic-autotest-design.md`

## Global Constraints
- Server hanya listen di `127.0.0.1:4321`.
- `workers: 1`, `retries: 0`, timeout per tes 60 000 ms, `channel: "chrome"`, profil di `.auth/chrome-profile`.
- `locale: "en-US"` dan URL ditambah `hl=en`.
- `.auth/`, `runs/`, `node_modules/` masuk `.gitignore`.
- Nama playlist tes `Autotest run-<n>`. Bersih-bersih hanya untuk playlist yang cocok dengan `/^Autotest run-\d+/`.
- Teks panel dan laporan berbahasa Indonesia, sama dengan mockup. Status: "Lulus", "Gagal", "Dilewati".
- Tag fitur: `@SRC @PLY @EXP @LIB @PLS`. Judul tes diawali ID, misalnya `TC-SRC-01`.

## Review Focus
1. Panel dibuka atau di-refresh di tengah run → panel langsung menampilkan progres yang sedang berjalan (snapshot event pertama).
2. Tombol Jalankan ditekan dua kali atau ada run aktif → API menolak dengan 409 dan panel menampilkan pesan.
3. Tes gagal karena error Playwright yang panjang atau berisi ANSI dan HTML → laporan dan panel menampilkan teks yang sudah dibersihkan dan di-escape.
4. Sesi login kedaluwarsa saat run → tes LIB dan PLS gagal di fixture dengan pesan "Sesi login tidak aktif, jalankan Login dulu", bukan timeout yang membingungkan.
5. Chrome profil masih terkunci karena jendela login belum ditutup → run ditolak dengan pesan yang jelas.

---

### Task 1: Scaffold, tipe, dan sumber test case
**Files:** Create `package.json`, `tsconfig.json`, `.gitignore`, `src/types.ts`, `src/cases.ts`, `src/testplan.ts`. Test: `test/unit/cases.test.ts`
**Interfaces (Produces):**
- `type FeatureKey = "SRC"|"PLY"|"EXP"|"LIB"|"PLS"`, `type TestStatus = "pass"|"fail"|"skip"`
- `interface Feature { key; name; desc; needsLogin: boolean; serial: boolean }`
- `interface TestCase { id; feature: FeatureKey; title; precondition; steps: string[]; expected }`
- `interface TestResult { id; status; durationMs; actual; error?; screenshot?; trace? }`
- `interface RunOptions { features: FeatureKey[]; headed: boolean; stopOnFirstFailure: boolean; only?: string[] }`
- `interface RunRecord { n; startedAt; finishedAt?; state: "running"|"done"|"stopped"|"error"; options; results: TestResult[]; durationMs }`
- `FEATURES: Feature[]`, `CASES: TestCase[]`, `caseById(id)`, `TESTPLAN` (sections: tujuan, lingkup, strategi, lingkungan, kriteria, risiko)
- [ ] Test: 20 kasus, ID unik dengan pola `/^TC-(SRC|PLY|EXP|LIB|PLS)-\d{2}$/`, jumlah per fitur 4/5/3/4/4, `needsLogin` true hanya untuk LIB dan PLS, `serial` true hanya untuk LIB dan PLS.
- [ ] Implement, lalu `npm run test:unit` PASS.

### Task 2: Args builder dan rerun
**Files:** `src/runner/args.ts`. Test: `test/unit/args.test.ts`
**Produces:** `buildArgs(o: RunOptions): string[]`, `rerunIds(results: TestResult[]): string[]`
- [ ] Tests: features [SRC, PLY] → berisi `--grep` `@SRC|@PLY`. `only` → grep berisi ID yang di-escape dan dipisah `|`. `stopOnFirstFailure` → `--max-failures=1`. `rerunIds` dengan LIB-02 fail dan LIB-03 skip → semua ID LIB; SRC-02 fail → hanya SRC-02.
- [ ] Implement, PASS.

### Task 3: Run store (penomoran dan riwayat)
**Files:** `src/runner/store.ts`. Test: `test/unit/store.test.ts`
**Produces:** `class RunStore(root)` dengan `nextN()`, `runDir(n)`, `save(rec)`, `list(): RunRecord[]` (terbaru dulu), `lastCompleted()`, `lastDurations(): Record<id, ms>`
- [ ] Tests (temp dir): nomor bertambah dari 1. `list` urut menurun. `lastCompleted` mengabaikan run berstatus stopped. Simpan lalu baca ulang menghasilkan data yang sama.
- [ ] Implement (`runs/index.json` + `runs/run-n/results.json`), PASS.

### Task 4: Reporter dan agregator event
**Files:** `src/reporter/events.ts`, `src/reporter/reporter.ts`. Test: `test/unit/events.test.ts`
**Produces:** prefix `@@EV `. Event: `runBegin{ids}`, `testBegin{id}`, `step{id,title}`, `testEnd{id,status,durationMs,actual,error?,screenshot?,trace?}`, `runEnd{status}`. `parseLine(l): Event|null`, `applyEvent(state: LiveState, e): LiveState`, `cleanError(s): string` (buang ANSI, maksimal 400 karakter). `LiveState { ids; current?; results: TestResult[]; log: string[] }`
- [ ] Tests: baris tanpa prefix → null. testEnd skip tanpa alasan setelah fail di fitur serial → actual "Dilewati karena TC-LIB-02 gagal". cleanError membuang `\u001b[31m`. Pass tanpa anotasi actual → "Sesuai yang diharapkan.".
- [ ] Reporter Playwright: ambil ID dari judul, actual dari anotasi `actual`, path attachment screenshot/trace, status `passed`→pass, `skipped`→skip, lainnya→fail.

### Task 5: Generator laporan
**Files:** `src/report/template.html` (dari `mockup/report-mockup.html`, data via `window.REPORT`), `src/report/render.ts`. Test: `test/unit/report.test.ts`
**Produces:** `renderReport(rec: RunRecord): string`, `writeReport(rec, runDir)` (salin screenshot/trace ke `report/assets/`)
- [ ] Tests: HTML memuat `"18 dari 20 tes lulus"` untuk data contoh. `</script>` di dalam error di-escape. Run berstatus stopped memuat "Dihentikan".
- [ ] Implement, PASS.

### Task 6: Auth (login manual dan cek sesi)
**Files:** `src/auth/session.ts`, `scripts/login.ts`
**Produces:** `openLogin(): Promise<LoginHandle{ close(), done: Promise<void> }>`, `checkSession(): Promise<{ loggedIn: boolean }>`, `PROFILE_DIR`
- [ ] Implement: persistent context chrome, deteksi login dari avatar (`ytmusic-settings-button img` / tidak ada link "Sign in"). `npm run login` menunggu jendela ditutup.
- [ ] Verifikasi manual: `npm run login` membuka Chrome.

### Task 7: Fixture, page object, dan 5 spec
**Files:** `playwright.config.ts`, `tests/fixtures.ts`, `tests/pages/*.ts`, `tests/{search,playback,explore,library,playlist}.spec.ts`
**Produces:** fixture `ctx` (persistent context), `page`, `ytm` (page object), `requireLogin()`. Live screenshot ke `$RUN_DIR/live.jpg`. Cek file STOP di `beforeEach`. Helper `actual(text)`.
- [ ] Verifikasi selector secara live (tanpa login) untuk SRC, PLY, dan EXP, lalu jalankan `npx playwright test --grep "@SRC|@PLY|@EXP"` dan pastikan PASS.
- [ ] LIB dan PLS diverifikasi pengguna setelah login (Task 10).

### Task 8: Server, runner, dan SSE
**Files:** `src/runner/runner.ts`, `src/server/server.ts`. Test: `test/unit/runner.test.ts` (memakai perintah palsu yang mencetak event)
**Produces:** `class Runner { start(o): RunRecord; stop(); current(); on("event") }`, API sesuai spec 5.6
- [ ] Test: runner dengan perintah palsu menghasilkan RunRecord done dengan hasil yang benar. Start kedua saat masih berjalan melempar `RunBusyError`. Stop menulis file STOP dan status menjadi stopped.
- [ ] Implement server, SSE mengirim snapshot pertama.

### Task 9: Panel web
**Files:** `web/index.html`, `web/app.js`, `web/style.css` (dari `mockup/panel-mockup.html`, tanpa mockbar)
- [ ] Panel tersambung ke API: status, login dialog, run/stop, SSE, live.jpg, riwayat, ulangi yang gagal.
- [ ] Verifikasi: `npm start`, buka panel, jalankan SRC, cek progres dan laporan.

### Task 10: Ekspor dokumen dan README
**Files:** `src/export/export.ts`. Test: `test/unit/export.test.ts`. `README.md`
**Produces:** `toMarkdownCases(cases, results?)`, `toMarkdownPlan(plan)`, `writeXlsx(path, cases, results?)`
- [ ] Tests: md memuat header tabel dan 20 baris, status diisi dari hasil.
- [ ] README: instalasi, login, menjalankan, mengumpulkan.
