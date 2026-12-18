"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
const fmtSec = ms => (ms / 1000).toFixed(1).replace(".", ",") + " d";
const fmtClock = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} d` : `${Math.floor(s / 60)} m ${String(s % 60).padStart(2, "0")} d`; };
const fmtWhen = iso => { const d = new Date(iso); return `${d.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}, ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`; };
const DEFAULT_MS = 9000;
const ICON = {
  pass: `<svg class="ico pass" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" fill="currentColor"/><path d="M6.5 10.2l2.3 2.3 4.7-4.9" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  fail: `<svg class="ico fail" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" fill="currentColor"/><path d="M7.2 7.2l5.6 5.6M12.8 7.2l-5.6 5.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  skip: `<svg class="ico skip" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.2" stroke="currentColor" stroke-width="1.6"/><path d="M6.5 10h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  running: `<svg class="ico running" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="2" stroke-dasharray="30 14" stroke-linecap="round"/></svg>`,
  queued: `<svg class="ico queued" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.2" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2.5"/></svg>`,
};
const LABEL = { pass: "lulus", fail: "gagal", skip: "dilewati" };

/* Pilihan pengguna, disimpan di browser */
const prefs = Object.assign({ features: ["SRC", "PLY", "EXP", "LIB", "PLS"], headed: true, stopOnFirstFailure: false, bigPreview: false },
  JSON.parse(localStorage.getItem("ytm-prefs") || "{}"));
const savePrefs = () => localStorage.setItem("ytm-prefs", JSON.stringify(prefs));

let S = null;          // status terakhir dari server
let message = "";      // pesan error dari aksi terakhir
let tick;

const caseOf = id => S.cases.find(c => c.id === id);
const featOf = id => S.features.find(f => f.key === caseOf(id)?.feature);
const loginOk = () => S.session.loggedIn;
const selectable = f => !f.needsLogin || loginOk();
const selectedFeatures = () => S.features.filter(f => prefs.features.includes(f.key) && selectable(f)).map(f => f.key);
const selectedIds = () => S.cases.filter(c => selectedFeatures().includes(c.feature)).map(c => c.id);

function viewState() {
  if (S.run) return "running";
  if (S.last) return "done";
  if (!loginOk() && !S.session.checking) return "nologin";
  return "ready";
}

/* ---------- render ---------- */
function render() {
  if (!S) return;
  const st = viewState();
  renderSession();
  renderFeatures(st);
  renderRunButton(st);
  renderHeadline(st);
  renderWave(st);
  renderResults(st);
  renderLive(st);
  renderNow(st);
  renderHistory();
  $("loginDlg").open && !S.loginOpen && $("loginDlg").close();
}

function renderSession() {
  const s = S.session;
  $("session").dataset.ok = String(s.loggedIn);
  $("sessText").innerHTML = s.checking ? "Memeriksa sesi…"
    : s.loggedIn ? `Sesi login aktif${s.expires ? ` <span class="long" style="color:var(--ink-3)">sampai ${esc(new Date(s.expires).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }))}</span>` : ""}`
    : s.error ? `Sesi tidak bisa dicek` : "Belum login";
  $("sessText").title = s.error || "";
  $("loginBtn").textContent = s.loggedIn ? "Login ulang" : "Login ke YouTube Music";
  $("loginBtn").className = s.loggedIn ? "btn" : "btn primary";
  $("loginBtn").disabled = !!S.run || s.checking;
}

function renderFeatures(st) {
  const busy = st === "running";
  $("featList").innerHTML = S.features.map(f => {
    const locked = !selectable(f);
    return `<li><label class="feat ${locked ? "locked" : ""}">
      <input type="checkbox" data-k="${f.key}" ${prefs.features.includes(f.key) && !locked ? "checked" : ""} ${locked || busy ? "disabled" : ""}>
      <span><b>${esc(f.name)}</b><small class="${locked ? "needs-login" : ""}">${locked ? "Perlu login dulu" : esc(f.desc)}</small></span>
      <span class="count">${f.count} tes</span></label></li>`;
  }).join("");
  document.querySelectorAll(".seg button").forEach(b => {
    b.setAttribute("aria-pressed", String((b.dataset.mode === "headed") === prefs.headed));
    b.disabled = busy;
  });
  $("modeHint").textContent = prefs.headed
    ? "Jendela Chrome terbuka dan Anda bisa melihat setiap langkah tes."
    : "Tes berjalan di latar belakang. Pratinjau tetap tampil di panel ini.";
  $("optStop").checked = prefs.stopOnFirstFailure;
  $("optStop").disabled = busy;
}

function renderRunButton(st) {
  const rb = $("runBtn"), hint = $("runHint");
  hint.className = message ? "hint alert" : "hint";
  if (st === "running") {
    const stopping = S.run.live.log.some(l => l.startsWith("Permintaan berhenti"));
    rb.className = "btn danger run-btn"; rb.textContent = stopping ? "Menghentikan…" : "Hentikan run"; rb.disabled = stopping;
    hint.textContent = message || "Tes yang sedang berjalan diselesaikan dulu, sisanya dibatalkan.";
    return;
  }
  const ids = selectedIds();
  rb.className = "btn primary run-btn";
  rb.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.8v10.4L12 7z" fill="currentColor"/></svg> Jalankan ${ids.length} tes`;
  rb.disabled = !ids.length || S.loginOpen || S.session.checking;
  const est = ids.reduce((a, id) => a + (S.durations[id] ?? DEFAULT_MS), 0) + 15000;
  hint.textContent = message || (S.loginOpen ? "Selesaikan login dulu." : S.session.checking ? "Memeriksa sesi login, tunggu sebentar." : !ids.length ? "Pilih minimal satu fitur." : `Perkiraan durasi sekitar ${Math.max(1, Math.round(est / 60000))} menit.`);
}

function renderHeadline(st) {
  const h = $("headline"), sub = $("subline"), acts = $("statusActions");
  acts.innerHTML = "";
  if (st === "running") {
    const { rec, live } = S.run;
    const done = live.results.length, total = live.ids.length;
    const pass = live.results.filter(r => r.status === "pass").length, fail = live.results.filter(r => r.status === "fail").length;
    h.textContent = `Menjalankan tes ${Math.min(done + 1, total)} dari ${total}`;
    sub.textContent = `${pass} lulus, ${fail} gagal sejauh ini. Waktu berjalan ${fmtClock(Date.now() - Date.parse(rec.startedAt))}.`;
    return;
  }
  if (st === "done") {
    const L = S.last, s = L.summary;
    if (L.state === "error") {
      h.textContent = `Run #${L.n} gagal dijalankan`;
      sub.textContent = L.error || "Proses tes berhenti sebelum tes pertama dimulai.";
    } else {
      h.textContent = `${s.pass} dari ${s.total} tes lulus`;
      const failed = L.results.filter(r => r.status === "fail");
      const parts = [`Run #${L.n}${L.state === "stopped" ? " dihentikan" : " selesai"} ${fmtWhen(L.startedAt)}.`];
      if (failed.length) parts.push(`${failed.length} gagal di ${[...new Set(failed.map(r => featOf(r.id)?.name))].join(", ")}.`);
      if (s.skip) parts.push(`${s.skip} dilewati.`);
      if (!failed.length && !s.skip) parts.push("Semua tes lulus.");
      sub.textContent = parts.join(" ");
    }
    if (L.report) acts.insertAdjacentHTML("beforeend", `<a class="btn primary" href="${L.report}" target="_blank" style="text-decoration:none">Buka laporan</a>`);
    if (L.results.some(r => r.status !== "pass")) acts.insertAdjacentHTML("beforeend", `<button class="btn" id="rerunFail">Ulangi yang gagal</button>`);
    return;
  }
  if (st === "nologin") {
    h.textContent = "Login dulu untuk menguji semua fitur";
    sub.textContent = "Like & Library dan Playlist butuh akun. Login cukup sekali, sesinya disimpan. Search, Playback, dan Explore bisa dijalankan sekarang.";
    return;
  }
  h.textContent = `Siap menjalankan ${selectedIds().length} tes`;
  sub.textContent = "Pilih fitur di kiri, lalu tekan Jalankan.";
}

function waveData(st) {
  if (st === "running") return { ids: S.run.live.ids, results: S.run.live.results, current: S.run.live.current };
  if (st === "done") return { ids: S.last.results.map(r => r.id), results: S.last.results };
  return { ids: selectedIds(), results: [] };
}

function renderWave(st) {
  const { ids, results, current } = waveData(st);
  const res = id => results.find(r => r.id === id);
  const max = Math.max(1, ...results.map(r => r.durationMs));
  $("wave").innerHTML = S.features.map(f => {
    const fid = S.cases.filter(c => c.feature === f.key).map(c => c.id);
    const on = fid.some(id => ids.includes(id));
    const done = fid.filter(id => res(id));
    const pass = done.filter(id => res(id).status === "pass").length;
    const bars = fid.map(id => {
      const r = res(id);
      const cls = r ? r.status : id === current ? "running" : "";
      const h = r ? (r.status === "skip" ? 14 : Math.max(16, Math.sqrt(r.durationMs / max) * 100)) : 100;
      return `<div class="bar ${cls}" style="height:${h}%" title="${esc(id + " " + caseOf(id).title)}"></div>`;
    }).join("");
    const sub = !on ? "Tidak dipilih" : done.length ? `${pass} dari ${fid.length} lulus` : `${fid.length} tes`;
    return `<div class="wave-group ${on ? "" : "off"}" style="--n:${fid.length}"><div class="bars">${bars}</div><div class="wave-label">${esc(f.name)}<small>${sub}</small></div></div>`;
  }).join("");
  $("prog").style.width = ids.length ? (results.filter(r => ids.includes(r.id)).length / ids.length * 100) + "%" : "0";
}

function renderResults(st) {
  const ul = $("results");
  if (st !== "running" && st !== "done") {
    ul.innerHTML = `<li style="display:block;border:0"><p class="empty">${st === "nologin"
      ? "Login dulu supaya kelima fitur bisa diuji. Search, Playback, dan Explore tetap bisa dijalankan tanpa login."
      : `${selectedIds().length} tes siap dijalankan. Hasilnya akan muncul di sini satu per satu.`}</p></li>`;
    $("resCount").textContent = "";
    return;
  }
  const { ids, results, current } = waveData(st);
  const rows = ids.map(id => {
    const r = results.find(x => x.id === id);
    const s = r ? r.status : id === current ? "running" : "queued";
    const time = r ? (r.status === "skip" ? "" : fmtSec(r.durationMs)) : s === "running" ? "berjalan" : "antre";
    const err = r && r.status !== "pass" ? `<span class="err">${esc(r.actual)}</span>` : "";
    return `<li class="${s}">${ICON[s]}<span class="id">${id}</span><span class="name">${esc(caseOf(id).title)}</span><span class="t">${time}</span>${err}</li>`;
  });
  const scrollBottom = ul.scrollHeight - ul.scrollTop - ul.clientHeight < 40;
  ul.innerHTML = rows.join("");
  const run = ul.querySelector("li.running");
  if (run) ul.scrollTop = run.offsetTop - ul.offsetTop - 120;
  else if (scrollBottom && st === "running") ul.scrollTop = ul.scrollHeight;
  $("resCount").textContent = `${results.length} dari ${ids.length} selesai`;
}

function renderLive(st) {
  const running = st === "running";
  $("liveImg").classList.toggle("hidden", !running);
  // Stream MJPEG dibuka sekali per run; ditutup saat run selesai.
  const img = $("liveImg");
  if (running && img.dataset.run !== String(S.run.rec.n)) { img.src = `/api/runs/current/live.mjpg?run=${S.run.rec.n}`; img.dataset.run = String(S.run.rec.n); }
  if (!running && img.dataset.run) { img.removeAttribute("src"); delete img.dataset.run; }
  $("livePh").classList.toggle("hidden", running);
  $("livePh").textContent = st === "done" ? "Run selesai. Browser sudah ditutup." : "Pratinjau muncul di sini saat tes berjalan.";
  const cur = running && S.run.live.current;
  $("caption").textContent = cur ? `${cur}: ${caseOf(cur).title}` : running ? "Menyiapkan browser…" : "";
  $("tabNote").textContent = running && S.run.rec.options.headed ? "Jendela Chrome juga terlihat di layar" : "Pratinjau langsung";
  const log = running ? S.run.live.log : [];
  const html = log.map(l => {
    const cls = l.startsWith("✓") ? "ok" : l.startsWith("✗") ? "bad" : l.startsWith("→") || l.startsWith("Run") ? "info" : "ts";
    return `<span class="${cls}">${esc(l)}</span>`;
  }).join("\n");
  const pre = $("tab-log");
  if (pre.dataset.len !== String(log.length)) { pre.innerHTML = html || `<span class="ts">Log muncul di sini saat tes berjalan.</span>`; pre.scrollTop = pre.scrollHeight; pre.dataset.len = String(log.length); }
}

function renderHistory() {
  const color = s => s === "pass" ? "var(--pass)" : s === "fail" ? "var(--fail)" : "var(--skip)";
  const STATE = { done: "", stopped: " (dihentikan)", error: " (error)" };
  $("history").innerHTML = S.history.length ? S.history.map(r => `<tr>
    <td><b>#${r.n}</b></td><td>${fmtWhen(r.startedAt)}</td>
    <td><div class="mini">${r.results.map(x => `<i style="--c:${color(x.status)}"></i>`).join("")}</div></td>
    <td>${r.summary.pass}/${r.summary.total}${STATE[r.state] ?? ""}</td><td>${fmtClock(r.durationMs)}</td>
    <td>${r.report ? `<a href="${r.report}" target="_blank">Buka laporan</a>` : ""}</td></tr>`).join("")
    : `<tr class="empty-row"><td colspan="6">Belum ada run. Hasil setiap run akan tercatat di sini.</td></tr>`;
}

/* Mode pratinjau besar: strip ringkas berisi tes terakhir, yang berjalan, dan berikutnya. */
function renderNow(st) {
  const big = !!prefs.bigPreview;
  document.body.classList.toggle("big-preview", big);
  $("bigBtn").setAttribute("aria-pressed", String(big));
  const bigLabel = big ? "Perkecil pratinjau" : "Perbesar pratinjau";
  $("bigBtn").title = bigLabel; $("bigBtn").setAttribute("aria-label", bigLabel);
  const ul = $("nowStrip");
  ul.hidden = !big;
  if (!big) return;
  const row = (id, s, tag, time = "") => `<li class="${s}">${ICON[s]}<span class="id">${id}</span><span class="name">${esc(caseOf(id).title)}</span><span class="tag">${tag}${time ? ", " + time : ""}</span></li>`;
  if (st === "running") {
    const { ids, results, current } = S.run.live;
    const last = results.at(-1);
    const next = ids.find(id => id !== current && !results.some(r => r.id === id));
    ul.innerHTML = [
      last && row(last.id, last.status, LABEL[last.status], last.status === "skip" ? "" : fmtSec(last.durationMs)),
      current && row(current, "running", "berjalan"),
      next && row(next, "queued", "berikutnya"),
    ].filter(Boolean).join("") || `<li class="empty">Menyiapkan browser…</li>`;
    return;
  }
  if (st === "done") {
    ul.innerHTML = S.last.results.slice(-3).map(r => row(r.id, r.status, LABEL[r.status], r.status === "skip" ? "" : fmtSec(r.durationMs))).join("");
    return;
  }
  ul.innerHTML = `<li class="empty">Belum ada tes yang berjalan.</li>`;
}

/* ---------- aksi ---------- */
async function api(path, body) {
  message = "";
  try {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) message = data.error || `Permintaan gagal (${res.status}).`;
    return res.ok;
  } catch {
    message = "Panel tidak terhubung ke server. Pastikan npm start masih berjalan.";
    return false;
  } finally { render(); }
}

$("featList").addEventListener("change", e => {
  const k = e.target.dataset.k; if (!k) return;
  prefs.features = e.target.checked ? [...new Set([...prefs.features, k])] : prefs.features.filter(x => x !== k);
  savePrefs(); render();
});
$("selAll").addEventListener("click", () => { prefs.features = S.features.map(f => f.key); savePrefs(); render(); });
document.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => { prefs.headed = b.dataset.mode === "headed"; savePrefs(); render(); }));
$("optStop").addEventListener("change", e => { prefs.stopOnFirstFailure = e.target.checked; savePrefs(); });
$("bigBtn").addEventListener("click", () => {
  prefs.bigPreview = !prefs.bigPreview; savePrefs(); render();
  if (prefs.bigPreview) $("tab-browser").closest(".panel").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});

/* Tema: ikuti sistem sampai pengguna memilih sendiri */
function applyTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  const label = dark ? "Mode terang" : "Mode gelap";
  $("themeBtn").title = label; $("themeBtn").setAttribute("aria-label", label);
}
$("themeBtn").addEventListener("click", () => {
  prefs.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = prefs.theme;
  savePrefs(); applyTheme();
});
applyTheme();
$("runBtn").addEventListener("click", () => {
  if (S.run) return api("/api/runs/current/stop");
  api("/api/runs", { features: selectedFeatures(), headed: prefs.headed, stopOnFirstFailure: prefs.stopOnFirstFailure });
});
$("statusActions").addEventListener("click", e => { if (e.target.id === "rerunFail") api("/api/runs/rerun-failed", { headed: prefs.headed }); });
$("loginBtn").addEventListener("click", async () => { $("loginDlg").showModal(); if (!(await api("/api/login"))) $("loginDlg").close(); });
$("dlgDone").addEventListener("click", () => api("/api/login/done"));
$("dlgCancel").addEventListener("click", () => { api("/api/login/done"); $("loginDlg").close(); });
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
  $("tab-browser").hidden = b.dataset.tab !== "browser";
  $("tab-log").hidden = b.dataset.tab !== "log";
}));

/* ---------- koneksi ---------- */
function connect() {
  const es = new EventSource("/api/events");
  es.onmessage = e => { S = JSON.parse(e.data); render(); };
  es.onerror = () => {
    $("headline").textContent = "Terputus dari server";
    $("subline").textContent = "Jalankan npm start lagi. Panel akan tersambung otomatis.";
  };
}
clearInterval(tick);
tick = setInterval(() => { if (S?.run) renderHeadline("running"); }, 1000);
connect();
