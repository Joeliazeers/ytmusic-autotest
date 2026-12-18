import { test } from "node:test";
import assert from "node:assert/strict";
import { runBlockReason, isAllowedHost, isTestPlaylistTitle } from "../../src/server/guards.ts";

test("run ditolak saat jendela login terbuka", () => {
  assert.match(runBlockReason({ loginOpen: true, checking: false, loggedIn: true, needsLogin: false })!, /jendela login/i);
});

test("run ditolak saat sesi sedang dicek karena profil Chrome dipakai", () => {
  assert.match(runBlockReason({ loginOpen: false, checking: true, loggedIn: true, needsLogin: false })!, /sedang dicek/i);
});

test("run butuh login ditolak jika belum login", () => {
  assert.match(runBlockReason({ loginOpen: false, checking: false, loggedIn: false, needsLogin: true })!, /Login dulu/);
});

test("run diizinkan jika tidak ada hambatan", () => {
  assert.equal(runBlockReason({ loginOpen: false, checking: false, loggedIn: false, needsLogin: false }), undefined);
});

test("hanya host lokal panel yang diterima", () => {
  for (const h of ["127.0.0.1:4321", "localhost:4321"]) assert.ok(isAllowedHost(h, 4321), h);
  for (const h of ["evil.example:4321", "127.0.0.1:80", undefined]) assert.ok(!isAllowedHost(h, 4321), String(h));
});

test("hanya judul playlist tes yang boleh dihapus", () => {
  for (const t of ["Autotest run-7", "Autotest run-12 Renamed", "  Autotest run-3  "]) assert.ok(isTestPlaylistTitle(t), t);
  for (const t of ["My Autotest run-7", "Autotest run-x", "Autotest run-7 mix", "Liked music", ""]) assert.ok(!isTestPlaylistTitle(t), t);
});
