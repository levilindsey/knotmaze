// K1643 s13: K1654's capture.mjs, extended: record N CONSECUTIVE GfGapSources gwSnap hands GfGapTable.values in a real
// page (a dev server on this worktree), on a named stand, so the Node bench runs values() on what the app runs it on
// and the repeat between installs can be counted.
//   node cap13.mjs <port> <outDir> <name> <query> <stand> [n]
//   stand: rest  = load, settle (to sleep or SETTLE_S), REST_S of rest, then the next n installs (D's flow rows)
//          drag  = load, settle to sleep, REST_S, then stage 12's dragArc; skips SKIP installs, then n consecutive
//          ldrag = load, then the drag right after it (stage 9's stand), same capture
// Not a timing: run it anywhere (the serialization slows the frames it captures).
import puppeteer from "puppeteer-core";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
const [, , port, outDir, name, query, stand, nArg] = process.argv;
const N = +(nArg ?? 6), SETTLE_S = +(process.env.SETTLE_S ?? 60), REST_S = +(process.env.REST_S ?? 3), SKIP = +(process.env.SKIP ?? 4);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + "s", ...a);
mkdirSync(outDir, { recursive: true });
const prof = join(process.env.TEMP, `k1643s13_cap_${name}_${Date.now()}`);
const vp = { width: 1600, height: 900 };
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const ser = () => {
  window.__k13 = { caps: [], want: 0, skip: 0, calls: 0 };
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  return Promise.all([import("/src/render/gpu_field/gf_look.ts"), import("/src/render/gpu_field/gf_pack.ts")]).then(([m, pk]) => {
    const P = m.GfGapTable.prototype; const orig = P.values;
    const arr = (a) => a == null ? null : { t: a.constructor.name, v: Array.from(a) };
    const map = (M) => M == null ? null : Array.from(M.entries()).map(([k, v]) => [k, Array.isArray(v) ? v.map((e) => (typeof e === "object" && e !== null ? { ...e } : e)) : Array.from(v)]);
    P.values = function (r, out) {
      const V = orig.call(this, r, out);
      const K = window.__k13; K.calls++;
      if (K.want > 0) {
        if (K.skip > 0) { K.skip--; return V; }
        K.want--;
        const kcv = r.kcv.map((c) => { const o = {}; for (const [k, v] of Object.entries(c)) if (typeof v === "number" || typeof v === "boolean") o[k] = v; return o; });
        K.caps.push({
          t: performance.now(),
          geom: arr(r.kd.geom), kcv,
          chainSamples: r.chainSamples.map((s) => s ? { positions: arr(s.positions), count: s.count } : null),
          crossings: r.crossings.map((x) => ({ ...x })), fillHalf: r.fillHalf, margin: r.margin, fade: r.fade,
          joints: map(r.joints), jointClear: r.jointClear ?? null,
          jointArcs: map(r.jointArcs), jointLats: map(r.jointLats), jointPartners: map(r.jointPartners), jointWedges: map(r.jointWedges),
          out: Array.from(V.subarray(0, Math.max(1, Math.ceil(this.nPos / pk.GF_TW)) * pk.GF_TW * 4)), outLen: V.length, nPos: this.nPos, ms: this.ms,
        });
      }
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
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  log("gf switched in");
  await page.evaluate(ser);
  if (stand !== "ldrag") {
    while (Date.now() - nav0 < SETTLE_S * 1000) {
      const p = await page.evaluate(() => { const p = window.__knotPerf?.(1); return p ? { asleep: p.asleep, state: p.state } : null; });
      if (p && p.asleep && p.state !== "loading") { log("asleep"); break; }
      await sleep(1000);
    }
    await sleep(REST_S * 1000);
  }
  if (stand === "rest") {
    await page.evaluate((n) => { window.__k13.want = n; }, N);
    for (let i = 0; i < 120 && (await page.evaluate(() => window.__k13.want)) > 0; i++) await sleep(500);
  } else {
    const pt = await dragPoint(page);
    await page.mouse.move(pt.x, pt.y); await page.mouse.down();
    await page.evaluate((n, k) => { window.__k13.want = n; window.__k13.skip = k; }, N, SKIP);
    const steps = 250;
    for (let s = 1; s <= steps; s++) {
      const u = s / steps;
      await page.mouse.move(pt.x + 150 * u, pt.y + (95 * Math.sin(u * Math.PI * 0.9) + 30 * u));
      await sleep(40);
      if ((await page.evaluate(() => window.__k13.want)) === 0) break;
    }
    await page.mouse.up();
  }
  const caps = await page.evaluate(() => window.__k13.caps);
  log(`calls ${await page.evaluate(() => window.__k13.calls)} captured ${caps.length}`);
  caps.forEach((c, i) => {
    const o = new Float32Array(c.out);
    c.outSha = createHash("sha256").update(Buffer.from(o.buffer)).digest("hex");
    delete c.out;
    writeFileSync(join(outDir, `${name}_${i}.json`), JSON.stringify(c));
    log(`${name}_${i}: chains ${c.kcv.length} crossings ${c.crossings.length} nPos ${c.nPos} ms ${c.ms.toFixed(2)} jointArcs ${c.jointArcs ? c.jointArcs.length : 0} sha ${c.outSha.slice(0, 12)}`);
  });
} finally { await browser.close(); try { rmSync(prof, { recursive: true, force: true }); } catch { /* locked */ } }
