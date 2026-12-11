// K1774 s2: runtime check of the worker gap bake on a dev page: stats.gwW (taken / main / same / diff) at rest, in a
// drag and after the release, with `__knotGfOpts.gwVerify` (main also bakes and compares bit for bit) and `extra` opts.
//   node vw74.mjs <port> <query> [k=v,...]
import puppeteer from "puppeteer-core";
import { rmSync } from "node:fs";
import { join } from "node:path";
const [, , port, query, optsArg] = process.argv;
const OPTS = { gwVerify: true }; for (const kv of (optsArg ?? "").split(",").filter(Boolean)) { const [k, v] = kv.split("="); OPTS[k] = v === "false" ? false : v === "true" ? true : +v; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + "s", ...a);
const prof = join(process.env.TEMP, `k1774s2_vw_${Date.now()}`);
const vp = { width: 1600, height: 900 };
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const W = (page) => page.evaluate(() => { const s = globalThis.__knotGf?.stats; return JSON.stringify({ gwW: s?.gwW, passes: s?.passes, rebuilds: s?.rebuilds, mism: s?.mismatch?.length }); });
const rest = async (page, capS) => {
  const t = Date.now();
  while (Date.now() - t < capS * 1000) {
    const p = await page.evaluate(() => { const p = window.__knotPerf?.(1); return p ? { asleep: p.asleep, state: p.state } : null; });
    if (p && p.asleep && p.state !== "loading") return true;
    await sleep(1000);
  }
  return false;
};
try {
  const page = await browser.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  await page.evaluateOnNewDocument((o) => { window.__knotGfOpts = Object.assign(window.__knotGfOpts ?? {}, o); }, OPTS);
  await page.goto(`http://127.0.0.1:${port}/?${query}`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  log("gf passes", JSON.stringify(await page.evaluate(() => window.__knotGfOpts)));
  log("asleep", await rest(page, 45), await W(page));
  const pt = await page.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) { const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) { const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y }; } } }
    return best;
  }, vp.width / 2, vp.height / 2);
  await page.mouse.move(pt.x, pt.y); await page.mouse.down();
  for (let s = 1; s <= 200; s++) { const u = s / 200; await page.mouse.move(pt.x + 150 * u, pt.y + (95 * Math.sin(u * Math.PI * 0.9) + 30 * u)); await sleep(40); }
  log("drag", await W(page));
  await page.mouse.up();
  log("asleep", await rest(page, 45), await W(page));
  log("errors", errs.length, errs.slice(0, 3).join(" | "));
} finally { await browser.close(); try { rmSync(prof, { recursive: true, force: true }); } catch { /* locked */ } }
