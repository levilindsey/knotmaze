// diag1206 lane A (parity): today's renderer vs rp=gf, one row of the parity matrix per scenario.
//   node par.mjs <base> <outDir> <profileDir> <rows comma list | all>
// Each row loads its query twice (today's, then rp=gf&gfh=1), waits for the view to settle (gf: for its
// switch and composites), runs the row's action, screenshots <row>_today.png / <row>_gf.png (1600x900 DSF 1)
// and appends one JSON line per shot to <outDir>/rows.jsonl: renderer state (gf switched, fallback, composites
// over the last 2 s), lost contexts, console errors, the row's own readings. Static rows freeze the physics
// (__knotPhysFreeze + __knotStepUntil(20)) and pin the clocks (__knotPinClocks(100)); their two shots are the
// same design at rest, NOT hash-matched (use K1688 s2 cap.ps1 for a pixel-exact pair).
import puppeteer from "puppeteer-core";
import { mkdirSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../../view_still.mjs";
const [, , base, outDir, profileDir, rowsArg = "all"] = process.argv;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
const A4 = "4.FGH1HtvQeDjm6e4BII";
const STATIC = (q, extra = {}) => ({ q, kind: "static", ...extra });
const ROWS = {
  // A_4's blob carries link A's look (tlk=border), so `fill` is the LINK's look; `tfill` / `colfill` set tlk=fill.
  fill: STATIC(`${A4}&xp=off&am=instant`),
  tfill: STATIC(`${A4}&xp=off&am=instant&tlk=fill`),
  colfill: STATIC(`${A4}&xp=off&am=instant&tlk=fill&cs=strands&pal=jewel`),
  hcfill: STATIC(`${A4}&xp=off&am=instant&tlk=fill`, { media: [{ name: "prefers-contrast", value: "more" }] }),
  hccut: STATIC(`${A4}&xp=off&am=instant&tlk=fill&gsh=background`, { media: [{ name: "prefers-contrast", value: "more" }] }),
  playfill: STATIC(`${A4}&xp=off&am=instant&tlk=fill`, { moves: 4 }),
  border: STATIC(`${A4}&xp=off&am=instant&tlk=border`),
  both: STATIC(`${A4}&xp=off&am=instant&tlk=both`),
  colours: STATIC(`${A4}&xp=off&am=instant&cs=strands&pal=jewel`),
  mono: STATIC(`${A4}&xp=off&am=instant&cs=mono`),
  hc: STATIC(`${A4}&xp=off&am=instant`, { media: [{ name: "prefers-contrast", value: "more" }] }),
  fog: STATIC(`${A4}&xp=fog&am=instant`, { moves: 3 }),
  threads: STATIC(`${A4}&xp=threads&am=instant`, { moves: 3 }),
  play: STATIC(`${A4}&xp=off&am=instant`, { moves: 4 }),
  hover: STATIC(`${A4}&xp=off&am=instant`, { hover: true }),
  knot: STATIC(`${A4}&mf=0&am=instant`),
  pluck: { q: `${A4}&mf=0&am=instant`, kind: "pluck" },
  burn: { q: `${A4}&xp=off&am=trace-burn`, kind: "reveal" },
  rainbow: { q: `${A4}&xp=off&am=trace-rainbow`, kind: "reveal" },
  loss: { q: `${A4}&xp=off&am=instant`, kind: "loss" },
  resize: { q: `${A4}&xp=off&am=instant`, kind: "resize" },
  noworker: { q: `${A4}&xp=off&am=instant`, kind: "static", gfWorkerOff: true },
  noWorkerApi: { q: `${A4}&xp=off&am=instant`, kind: "static", killWorker: true, nophw: true },
  physworker: { q: `${A4}&xp=off&am=instant`, kind: "static", nophw: true },
};
const rows = rowsArg === "all" ? Object.keys(ROWS) : rowsArg.split(",");
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const gfState = (page) => page.evaluate(() => { const g = globalThis.__knotGf; const s = g?.stats ?? {}; return { gf: !!g, switched: (s.switchedMs ?? -1) > 0, fallback: s.fallback ?? null, composites: s.composites ?? 0, lost: window.__lost ?? 0, ctx: window.__knotContext?.() ?? null, state: window.__knotPerf?.()?.state }; });
async function load(name, row, gf) {
  const page = await browser.newPage();
  page.__errs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") page.__errs.push(`[${m.type()}] ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => page.__errs.push(`pageerror ${e.message.slice(0, 200)}`));
  if (row.media) await page.emulateMediaFeatures(row.media);
  await page.evaluateOnNewDocument((opts) => {
    window.__knotLoopMode = "continuous"; window.__lost = 0;
    try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
    if (opts.gfWorkerOff) globalThis.__knotGfOpts = { worker: false };
    if (opts.midReveal) globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), midReveal: true };
    if (opts.killWorker) { try { delete window.Worker; } catch {} window.Worker = undefined; }
    const gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) { if (!this.__h) { this.__h = 1; this.addEventListener("webglcontextlost", () => { if (this.isConnected) window.__lost++; }); } const c = gc.apply(this, a); if (c && a[0] && String(a[0]).startsWith("webgl") && this.isConnected !== undefined) window.__glc = window.__glc ?? c; return c; };
  }, { gfWorkerOff: !!row.gfWorkerOff, midReveal: row.kind === "reveal", killWorker: !!row.killWorker });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  let q = `${row.q}&snd=none&prp=off&bgs=0&fw=0${row.nophw ? "" : "&phw=0"}`;
  if (gf) q += "&rp=gf&gfh=1";
  const t0 = Date.now();
  await page.goto(`${base}/?${q}`, { waitUntil: "load", timeout: 600000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 600000, polling: 200 });
  const loadedMs = Date.now() - t0;
  if (gf && row.kind !== "reveal") {
    try { await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 300000, polling: 300 }); }
    catch { console.log(T(), name, "gf never switched in 300 s"); }
  }
  return { page, loadedMs, switchMs: Date.now() - t0 };
}
async function freezePin(page) {
  return page.evaluate(async () => {
    await window.__knotPhysFreeze(true); await window.__knotStepUntil(20); window.__knotPinClocks?.(100);
    window.__knotLoop?.({ continuous: true });
    const d = await window.__knotPhysDump(); const h = d?.hashes ?? d; return String(h?.all ?? JSON.stringify(h).slice(0, 80));
  });
}
async function redraw(page, gf) {
  if (gf) { const c0 = await page.evaluate(() => { const g = globalThis.__knotGf; if (!g) return -1; globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; g.redraw?.(); return g.stats.composites; }); if (c0 >= 0) await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 60000, polling: 200 }, c0).catch(() => {}); }
  const f0 = await page.evaluate(() => window.__knotLoop().frames);
  await page.waitForFunction((f) => window.__knotLoop().frames > f + 6, { timeout: 60000, polling: 200 }, f0).catch(() => {});
  await sleep(500);
}
async function compositesOver(page, ms) { const a = await gfState(page); await sleep(ms); const b = await gfState(page); return b.composites - a.composites; }
async function moves(page, n) {
  const got = [];
  for (let k = 0; k < n; k++) {
    const f = await page.evaluate(() => { const f = window.__knotFabric?.(); if (!f) return null; return { head: f.head, ch: (f.choices ?? []).map((c) => ({ cost: c.cost, x: c.screen.x, y: c.screen.y, dead: c.farDeadEnd })) }; });
    if (!f || !f.ch.length) break;
    const c = [...f.ch].sort((a, b) => a.cost - b.cost)[0];
    await page.mouse.click(c.x, c.y);
    got.push(c);
    await page.waitForFunction((h) => { const f = window.__knotFabric?.(); return f && f.head !== h && !f.animating; }, { timeout: 20000, polling: 100 }, f.head).catch(() => {});
    await sleep(300);
  }
  return got.length;
}
for (const name of rows) {
  const row = ROWS[name];
  if (!row) { console.log("no row", name); continue; }
  for (const gf of [false, true]) {
    const tag = gf ? "gf" : "today";
    let page;
    try {
      const L = await load(name, row, gf); page = L.page;
      const rec = { row: name, r: tag, loadedMs: L.loadedMs, switchMs: L.switchMs };
      if (row.kind === "static") {
        await waitViewStill(page).catch(() => null);
        if (row.moves) rec.moves = await moves(page, row.moves);
        if (row.hover) { const p = await page.evaluate(() => { const c = window.__knotFabric?.()?.choices?.[0]; return c ? c.screen : null; }); if (p) { await page.mouse.move(p.x, p.y); rec.hover = p; await sleep(600); } }
        rec.hash = await freezePin(page);
        await waitViewStill(page).catch(() => null);
        await redraw(page, gf);
        await page.screenshot({ path: join(outDir, `${name}_${tag}.png`) });
      } else if (row.kind === "pluck") {
        await waitViewStill(page).catch(() => null);
        rec.hash = await freezePin(page);
        await redraw(page, gf);
        await page.evaluate(() => { window.__knotPluck?.(0, 8, { gain: 1 }); });
        for (const at of [120, 400]) { await sleep(at === 120 ? 120 : 280); await page.screenshot({ path: join(outDir, `${name}${at}_${tag}.png`) }); }
        rec.pluck = await page.evaluate(() => { try { const s = window.__knotPluckState?.(); return JSON.stringify(s).slice(0, 160); } catch (e) { return String(e).slice(0, 80); } });
      } else if (row.kind === "reveal") {
        const t1 = Date.now();
        for (const at of [1500, 3000]) { await sleep(Math.max(0, at - (Date.now() - t1))); await page.screenshot({ path: join(outDir, `${name}${at}_${tag}.png`) }); rec[`at${at}`] = await gfState(page); rec[`rv${at}`] = await page.evaluate(() => { try { const r = window.__knotReveal?.(); return r ? { mode: r.mode, clock: +(r.clock ?? -1).toFixed?.(2), done: r.complete ?? r.done } : null; } catch { return null; } }); }
      } else if (row.kind === "loss") {
        await waitViewStill(page).catch(() => null);
        rec.before = await gfState(page);
        const ok = await page.evaluate(() => { const cv = document.querySelector("canvas"); const gl = cv?.getContext("webgl2") ?? cv?.getContext("webgl"); const ext = gl?.getExtension("WEBGL_lose_context"); if (!ext) return false; window.__lce = ext; ext.loseContext(); return true; });
        rec.lossOk = ok;
        await sleep(1500);
        rec.lostState = await gfState(page);
        await page.evaluate(() => window.__lce?.restoreContext());
        await sleep(8000);
        rec.after = await gfState(page);
        rec.compAfter2s = await compositesOver(page, 2000);
        await page.screenshot({ path: join(outDir, `${name}_${tag}.png`) });
      } else if (row.kind === "resize") {
        await waitViewStill(page).catch(() => null);
        await page.setViewport({ width: 1100, height: 800, deviceScaleFactor: 1 });
        await sleep(2500);
        rec.small = await gfState(page);
        await page.screenshot({ path: join(outDir, `${name}1100_${tag}.png`) });
        await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.5 });
        await sleep(2500);
        rec.dpr = await gfState(page);
        await page.screenshot({ path: join(outDir, `${name}dpr15_${tag}.png`) });
      }
      rec.end = await gfState(page);
      rec.errs = page.__errs.slice(0, 6);
      appendFileSync(join(outDir, "rows.jsonl"), JSON.stringify(rec) + "\n");
      console.log(T(), name, tag, `switched=${rec.end.switched} fb=${rec.end.fallback} lost=${rec.end.lost} errs=${page.__errs.length}`);
    } catch (e) {
      console.log(T(), name, tag, "FAILED", String(e).slice(0, 200));
      appendFileSync(join(outDir, "rows.jsonl"), JSON.stringify({ row: name, r: tag, failed: String(e).slice(0, 300) }) + "\n");
    } finally { try { await page?.close(); } catch {} }
  }
}
await browser.close();
console.log(T(), "PAR DONE");
