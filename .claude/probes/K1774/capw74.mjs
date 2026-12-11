// K1774 s2: real-scene fixtures for the worker gap bake's bit-for-bit test (test/render/gf_gap_worker.test.ts). A dev
// server on this worktree with __knotGfOpts.gww = false (main bakes at every install, as on master); at a values() call
// gwSnap makes, it records what the worker's input is made of at that moment (lean_input.ts exportChain / exportPass on
// the renderer's samples and the passes, as gatherSceneInputLean makes it), the look's GfGapArg, the installed tables'
// gfJointArcs fields, and main's table (its sha256, nPos). Not a timing.
//   node capw74.mjs <port> <outFile> <query> <rest|drag> [skip]   (rest: the last bake before the knot sleeps)
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
const [, , port, outFile, query, stand, skipArg] = process.argv;
const SKIP = +(skipArg ?? 6), SETTLE_S = +(process.env.SETTLE_S ?? 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + "s", ...a);
const prof = join(process.env.TEMP, `k1774s2_capw_${Date.now()}`);
const vp = { width: 1600, height: 900 };
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const hook = () => {
  window.__knotGfOpts = Object.assign(window.__knotGfOpts ?? {}, { gww: false });
  window.__kw = { cap: null, want: false, skip: 0, calls: 0 };
  return Promise.all([import("/src/render/gpu_field/gf_gap.ts"), import("/src/render/field/lean_input.ts"), import("/src/render/gpu_field/gf_pack.ts")]).then(([m, lean, pk]) => {
    const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const ta = (a) => ({ t: a.constructor.name, b: b64(a) });
    const TK = ["nK", "kThru", "kCa", "kCb", "kSa", "kSb", "cV0", "cNV", "cClosed", "cLen", "vs", "kCx", "kCy", "vx", "vy", "kTight", "kTheta", "kFar"];
    const P = m.GfGapTable.prototype; const orig = P.values;
    P.values = function (r, out) {
      const V = orig.call(this, r, out);
      const K = window.__kw; K.calls++;
      if (!K.want && !K.every) return V;
      if (K.skip > 0) { K.skip--; return V; }
      if (!K.every) K.want = false;
      const R = window.__knotRenderer(); const ps = R.ps; const T = window.__knotGf.tables;
      const chains = ps.chains.map((pc, c) => {
        const e = lean.exportChain(R.chainSamples[c], pc.length, [false, false]);
        return { closed: e.closed, count: e.count, positions: ta(e.positions), totalLength: e.totalLength, cal: ta(e.controlArcLengths), particles: pc.length };
      });
      const Tf = {};
      for (const k of TK) { const v = T[k]; if (v === undefined) continue; Tf[k] = typeof v === "number" ? v : ta(v); }
      const len = Math.max(1, Math.ceil(this.nPos / pk.GF_TW)) * pk.GF_TW * 4;
      K.cap = {
        t: performance.now(), nChainSamples: R.chainSamples.length, chains,
        crossings: ps.crossings.map((x) => ({ over: lean.exportPass(x.over), under: lean.exportPass(x.under) })),
        gw: { fillHalf: r.fillHalf, margin: r.margin, fade: r.fade, jointClear: r.jointClear, joints: Array.from(r.joints.entries()).map(([c, l]) => [c, l.map((j) => j.ctrl)]) },
        T: Tf, nPos: this.nPos, len, out: b64(V.subarray(0, len)),
      };
      return V;
    };
    return true;
  });
};
async function dragPoint(page) {
  return page.evaluate((cx, cy) => {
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
}
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/?${query}`, { waitUntil: "load", timeout: 300000 });
  const nav0 = Date.now();
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  log("gf passes");
  await page.evaluate(hook);
  if (stand === "rest") await page.evaluate(() => { window.__kw.every = true; });
  while (Date.now() - nav0 < SETTLE_S * 1000) {
    const p = await page.evaluate(() => { const p = window.__knotPerf?.(1); return p ? { asleep: p.asleep, state: p.state } : null; });
    if (p && p.asleep && p.state !== "loading") { log("asleep"); break; }
    await sleep(1000);
  }
  await sleep(2000);
  if (stand === "rest") {
    // the last install before sleep: every bake since the hook is recorded, the last kept (a rebuild at rest installs nothing)
  } else {
    const pt = await dragPoint(page);
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    await page.evaluate((k) => { window.__kw.want = true; window.__kw.skip = k; }, SKIP);
    for (let s = 1; s <= 250; s++) {
      const u = s / 250;
      await page.mouse.move(pt.x + 150 * u, pt.y + (95 * Math.sin(u * Math.PI * 0.9) + 30 * u));
      await sleep(40);
      if (!(await page.evaluate(() => window.__kw.want))) break;
    }
    await page.mouse.up();
  }
  const c = await page.evaluate(() => window.__kw.cap);
  log(`calls ${await page.evaluate(() => window.__kw.calls)} captured ${!!c}`);
  if (c) {
    c.sha = createHash("sha256").update(Buffer.from(c.out, "base64")).digest("hex");
    delete c.out;
    c.query = query; c.stand = stand;
    writeFileSync(outFile, JSON.stringify(c));
    log(`chains ${c.chains.length}/${c.nChainSamples} crossings ${c.crossings.length} joints ${c.gw.joints.length} nPos ${c.nPos} sha ${c.sha.slice(0, 12)}`);
  }
} finally { await browser.close(); try { rmSync(prof, { recursive: true, force: true }); } catch { /* locked */ } }
