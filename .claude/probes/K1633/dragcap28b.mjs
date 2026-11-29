// K1633 28B: three frozen mid-drag states of A_4 under rp=gf, for a 0 px master-vs-fixed compare.
// Deterministic: phw=0 (the cap40pin stand), freeze at SIMT 20 (the pinned rest state), grab the thread
// nearest the canvas centre with the mouse, then advance the drag in fixed sim steps (__knotStepUntil),
// shooting the border look with the pointer still down at steps 15 / 30 / 45. The physics hash at each
// state is recorded: two builds compare only if their hashes agree state by state.
//   node dragcap28b.mjs <profileDir> <outDir> <base>   (base = http://localhost:<port>)
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , profileDir, outDir, base] = process.argv;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const log = [];
try {
  const page = await browser.newPage();
  let lost = 0;
  await page.exposeFunction("__k28lost", () => { lost++; });
  await page.evaluateOnNewDocument(() => { addEventListener("webglcontextlost", () => window.__k28lost(), true); });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  const q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&phw=0&snd=none&prp=off&rp=gf&tlk=border&bgs=0&fw=0";
  await page.goto(`${base}/?${q}`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 300000, polling: 300 });
  const hash = () => page.evaluate(async () => { const d = await window.__knotPhysDump(); const h = d?.hashes ?? d; return String(h?.all ?? JSON.stringify(h).slice(0, 80)); });
  await page.evaluate(async () => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(20);
    const r = window.__knotRenderer();
    r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
    window.__knotLoop?.({ continuous: true });
  });
  const h0 = await hash();
  const pt = await page.evaluate(() => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform;
    let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i++) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - 800) * (x - 800) + (y - 450) * (y - 450);
        if (d < bd) { bd = d; best = { x, y, c, i }; }
      }
    }
    return best;
  });
  log.push(`rest hash ${h0} point ${JSON.stringify(pt)}`);
  await page.addStyleTag({ content: "body * { visibility: hidden !important; } canvas { visibility: visible !important; }" });
  await page.mouse.move(pt.x, pt.y);
  await page.mouse.down();
  await page.evaluate(() => window.__knotStepUntil(20 + 1 / 60));
  const shot = async (name) => {
    const p0 = await page.evaluate(() => globalThis.__knotGf.stats.passes);
    await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); });
    await page.waitForFunction((p) => (globalThis.__knotGf?.stats?.passes ?? 0) > p + 2, { timeout: 120000, polling: 200 }, p0).catch(() => {});
    await sleep(500);
    await page.screenshot({ path: join(outDir, `${name}.png`) });
    const h = await hash();
    const view = await page.evaluate(() => { const w = window.__knotRenderer().root.worldTransform; return [w.a, w.b, w.c, w.d, w.tx, w.ty].map((x) => x.toPrecision(17)).join(","); });
    log.push(`${name} hash ${h} view ${view}`);
    return h;
  };
  const hashes = { rest: h0 };
  for (let s = 1; s <= 45; s++) {
    const u = s / 45;
    await page.mouse.move(pt.x + 170 * u, pt.y + 110 * Math.sin(u * Math.PI * 0.85) + 36 * u);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.evaluate((t) => window.__knotStepUntil(t), 20 + s / 30);
    if (s === 15) hashes.drag1 = await shot("drag1");
    if (s === 30) hashes.drag2 = await shot("drag2");
    if (s === 45) hashes.drag3 = await shot("drag3");
  }
  await page.mouse.up();
  writeFileSync(join(outDir, "dragcap.json"), JSON.stringify({ hashes, point: pt, contextLost: lost, log }, null, 1));
  console.log(log.join("\n"), "lost", lost);
} finally { await browser.close(); }
