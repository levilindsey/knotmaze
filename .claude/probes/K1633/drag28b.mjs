// K1633 28B: gwMs and builds during a scripted real-time drag on A_4 (threads moving every frame).
// Loads the link, waits for gf and for the knot to sleep (or DRAGWAIT s), slices __knotGf.stats, drags a
// thread along a slow arc for DRAGSEC s with the mouse, slices again. gwMs n over the window = builds.
//   node drag28b.mjs <profileDir> <out.json> <url>   env DRAGSEC (10), DRAGWAIT (120)
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , profileDir, outFile, url] = process.argv;
const DRAGSEC = +(process.env.DRAGSEC ?? 10), DRAGWAIT = +(process.env.DRAGWAIT ?? 120);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  let lost = 0;
  await page.exposeFunction("__k28lost", () => { lost++; });
  await page.evaluateOnNewDocument(() => { addEventListener("webglcontextlost", () => window.__k28lost(), true); });
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  const t0 = Date.now();
  let slept = false;
  while (Date.now() - t0 < DRAGWAIT * 1000) {
    const p = await page.evaluate(() => window.__knotPerf?.() ?? null);
    if (p && p.asleep && p.state !== "loading") { slept = true; break; }
    await sleep(500);
  }
  const pt = await page.evaluate(() => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; const dpr = window.devicePixelRatio;
    let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = (wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx), y = (wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty);
        const d = (x - 800) * (x - 800) + (y - 450) * (y - 450);
        if (d < bd) { bd = d; best = { x, y, c, i }; }
      }
    }
    return best;
  });
  const keys = ["gwMs", "tablesMs", "keysMs", "workMs", "mainMs"];
  const n0 = await page.evaluate((keys) => { const st = globalThis.__knotGf.stats; const o = { passes: st.passes }; for (const k of keys) o[k] = (st[k] ?? []).length; return o; }, keys);
  await page.mouse.move(pt.x, pt.y);
  await page.mouse.down();
  const steps = Math.floor(DRAGSEC * 1000 / 40);
  for (let s = 1; s <= steps; s++) {
    const u = s / steps;
    await page.mouse.move(pt.x + 150 * u, pt.y + 95 * Math.sin(u * Math.PI * 0.9) + 30 * u);
    await sleep(40);
  }
  await page.mouse.up();
  const r = await page.evaluate((n0, keys) => {
    const st = globalThis.__knotGf.stats;
    const s = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); const q = (f) => +b[Math.min(b.length - 1, Math.floor(f * b.length))].toFixed(2); return { n: b.length, p50: q(0.5), p90: q(0.9), max: +b[b.length - 1].toFixed(2) }; };
    const o = { inhRows: st.inhRows ?? null, passesDelta: st.passes - n0.passes, slept: null };
    for (const k of keys) o[k] = s((st[k] ?? []).slice(n0[k] ?? 0));
    return o;
  }, n0, keys);
  r.slept = slept; r.point = pt; r.contextLost = lost; r.url = url; r.DRAGSEC = DRAGSEC;
  writeFileSync(outFile, JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r));
} finally { await browser.close(); }
