// K1643 s3 probe (never lands in src): the share of dAt's segment visits whose chunk AABB
// (8 segments) lower bound is not below the final best (centre, and both borders when wantB).
// Needs a probe build (gf_look.ts P43 counter behind window.__k43gap). Real-time headed Chrome.
//   node gap_share.mjs <base> <query> <out.json>
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [, , base, query, outFile] = process.argv;
const E = process.env;
const vp = { width: 1600, height: 900 };
const profileDir = E.PROFILE ?? `${dirname(outFile)}/prof_share_${Date.now()}`;
mkdirSync(dirname(outFile), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(1) + "s";
const log = (...a) => console.log(T(), ...a);

const INIT = () => {
  window.__k43gap = { calls: 0, wantB: 0, visits: 0, prunable: 0, prunableC: 0 };
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
};
const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000, args });
const out = { base, query, startedAt: new Date().toISOString() };
const save = () => writeFileSync(outFile, JSON.stringify(out, null, 1));
const readGap = (page) => page.evaluate(() => ({ ...window.__k43gap, gw: (globalThis.__knotGf?.stats?.gwMs ?? []).length }));
const share = (g) => (g && g.visits ? { calls: g.calls, wantB: g.wantB, visits: g.visits, prunable: g.prunable, prunableC: g.prunableC,
  share: +(g.prunable / g.visits).toFixed(4), shareC: +(g.prunableC / g.visits).toFixed(4) } : null);

try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => log("pageerror", String(e.message).slice(0, 160)));
  await page.evaluateOnNewDocument(`(${INIT.toString()})()`);
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 600000 });
  // wait for gf's switch-in, then for sleep (settle) or a cap
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    const s = await page.evaluate(() => ({ sw: globalThis.__knotGf?.stats?.switchedMs ?? 0, p: window.__knotPerf?.(1) ?? null })).catch(() => null);
    if (s && s.sw > 0 && s.p && s.p.asleep && s.p.state !== "loading") break;
    if (s && s.sw > 0 && Date.now() - t0 > 90000) break;
    await sleep(1000);
  }
  out.settle = share(await readGap(page)); save();
  log("settle", JSON.stringify(out.settle));
  // drag window: reset, then the k1643 scripted drag
  await page.evaluate(() => { const g = window.__k43gap; g.calls = 0; g.wantB = 0; g.visits = 0; g.prunable = 0; g.prunableC = 0; });
  const pt = await page.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform;
    let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y, c, i }; }
      }
    }
    return best;
  }, vp.width / 2, vp.height / 2);
  out.dragPoint = pt;
  if (pt) {
    const sc = vp.width / 1600;
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    const sec = +(E.DRAG_S ?? 12), steps = Math.floor(sec * 1000 / 40);
    for (let s = 1; s <= steps; s++) {
      const u = s / steps;
      await page.mouse.move(pt.x + sc * 150 * u, pt.y + sc * (95 * Math.sin(u * Math.PI * 0.9) + 30 * u));
      await sleep(40);
    }
    await page.mouse.up();
    await sleep(2000);
  }
  out.drag = share(await readGap(page)); save();
  log("drag", JSON.stringify(out.drag));
  log("DONE");
} catch (e) { out.error = String(e?.stack ?? e).slice(0, 800); save(); console.error("FAILED", out.error); process.exitCode = 2; }
await browser.close().catch(() => {});
if (!E.PROFILE) rmSync(profileDir, { recursive: true, force: true });
