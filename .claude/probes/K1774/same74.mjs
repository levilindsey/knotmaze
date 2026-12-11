// K1774 s1: does the gap bake's output change from one install to the next? In the page, every frame whose
// __knotGf.stats.rebuilds moved, compare __knotGf.gw.V (its first 4 * texels floats) with the last install's copy, and
// the renderer's chainSamples positions likewise: installs, installs with V bit-identical, the share of V's floats
// unchanged. A window at rest (after SETTLE_S), then one in the K1771 drag (k71.mjs's dragArc), then one after release.
//   node same74.mjs <baseUrl> <query> <out.json> [profileDir]   env SETTLE_S=20 WIN_S=5
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , base, query, outFile, profileDir = `${process.env.TEMP}\\k1774-prof-same`] = process.argv;
const SETTLE_S = +(process.env.SETTLE_S ?? 20), WIN_S = +(process.env.WIN_S ?? 5);
const vp = { width: 1600, height: 900 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
const out = { base, query };
try {
  const page = (await browser.pages())[0] ?? await browser.newPage();
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 120000, polling: 250 });
  out.stamp = await page.evaluate(() => document.body.innerText.match(/P\d[^\n]*/)?.[0] ?? null);
  await sleep(SETTLE_S * 1000);
  const start = () => page.evaluate(() => {
    const G = globalThis.__knotGf, R = window.__knotRenderer();
    const w = { chains: 0, chainsSame: 0, installs: 0, vSame: 0, floats: 0, floatsSame: 0, posSame: 0, lenChanged: 0, run: true };
    let last = G.stats.rebuilds, pv = null, pp = null;
    const snapPos = () => R.chainSamples.map((s) => (s ? Float64Array.from(s.positions.subarray ? s.positions.subarray(0, 2 * s.count) : Array.from(s.positions).slice(0, 2 * s.count)) : null));
    const tick = () => {
      if (!w.run) return;
      const rb = G.stats.rebuilds;
      if (rb !== last) {
        last = rb;
        const g = G.gw; const n = g ? 4 * g.texels : 0;
        const v = g ? Float32Array.from(g.V.subarray(0, n)) : null;
        const p = snapPos();
        if (pv && v) {
          w.installs++;
          if (pv.length !== v.length) w.lenChanged++;
          else { let s = 0; for (let i = 0; i < v.length; i++) if (Object.is(v[i], pv[i])) s++; w.floats += v.length; w.floatsSame += s; if (s === v.length) w.vSame++; }
          for (let c = 0; c < Math.min(p.length, pp.length); c++) { const a = p[c], b = pp[c]; if (!a || !b) continue; w.chains++; let e = a.length === b.length; for (let i = 0; e && i < a.length; i++) if (a[i] !== b[i]) e = false; if (e) w.chainsSame++; }
          let ps = pp.length === p.length;
          for (let c = 0; ps && c < p.length; c++) { const a = p[c], b = pp[c]; if (!a || !b || a.length !== b.length) { ps = a === b; continue; } for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { ps = false; break; } }
          if (ps) w.posSame++;
        }
        pv = v; pp = p;
      }
      requestAnimationFrame(tick);
    };
    globalThis.__same74 = w; requestAnimationFrame(tick);
  });
  const stop = () => page.evaluate(() => { const w = globalThis.__same74; w.run = false; return { ...w, shareSame: w.floats ? +(w.floatsSame / w.floats).toFixed(4) : null }; });
  await start(); await sleep(WIN_S * 1000); out.rest = await stop();
  const pt = await page.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform;
    let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    return best;
  }, vp.width / 2, vp.height / 2);
  await start();
  const sc = vp.width / 1600, steps = Math.floor(WIN_S * 1000 / 40);
  await page.mouse.move(pt.x, pt.y); await page.mouse.down();
  for (let s = 1; s <= steps; s++) { const u = s / steps; await page.mouse.move(pt.x + sc * 150 * u, pt.y + sc * (95 * Math.sin(u * Math.PI * 0.9) + 30 * u)); await sleep(40); }
  await page.mouse.up();
  out.drag = await stop();
  await sleep(10000);
  await start(); await sleep(WIN_S * 1000); out.after = await stop();
  out.asleep = await page.evaluate(() => globalThis.__knotGf?.stats?.asleep ?? null);
} catch (e) { out.error = String(e?.stack ?? e); }
await browser.close();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ stamp: out.stamp, rest: out.rest, drag: out.drag, after: out.after, error: out.error?.slice(0, 300) }));
