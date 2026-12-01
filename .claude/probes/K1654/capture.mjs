// K1654 s1: record the FULL GfGapSource that gf_app.ts's gwSnap hands GfGapTable.values in a real page (joint arcs,
// lats, partners and wedges included, which test/render/gf_gap_fixtures/ lack), at rest and mid-drag, plus the
// page's own output digest, so the Node bench (bench.ts) runs values() on exactly what the app runs it on.
// Needs a Vite DEV server (the module is patched through the dev server's shared module URL).
//   node capture.mjs <port> <outDir> <name> <query> [drag=1]
import puppeteer from "puppeteer-core";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
const [, , port, outDir, name, query, dragArg, earlyArg] = process.argv;
const EARLY = earlyArg === "1"; // patch before the app's first build (a scene that sleeps rebuilds nothing later)
const DRAG = (dragArg ?? "1") === "1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(outDir, { recursive: true });
const prof = join(outDir, `prof_cap_${name}_${Date.now()}`);
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const ser = (want0) => {
  // runs in the page: patch GfGapTable.prototype.values to keep the next calls' sources (serialized) and outputs
  window.__k1654 = { caps: [], want: want0 };
  return Promise.all([import("/src/render/gpu_field/gf_look.ts"), import("/src/render/gpu_field/gf_pack.ts")]).then(([m, pk]) => {
    const P = m.GfGapTable.prototype; const orig = P.values;
    const arr = (a) => a == null ? null : { t: a.constructor.name, v: Array.from(a) };
    const map = (M) => M == null ? null : Array.from(M.entries()).map(([k, v]) => [k, Array.isArray(v) ? v.map((e) => (typeof e === "object" && e !== null ? { ...e } : e)) : Array.from(v)]);
    P.values = function (r, out) {
      const V = orig.call(this, r, out);
      if (window.__k1654.want > 0) {
        window.__k1654.want--;
        const kcv = r.kcv.map((c) => { const o = {}; for (const [k, v] of Object.entries(c)) if (typeof v === "number" || typeof v === "boolean") o[k] = v; return o; });
        window.__k1654.caps.push({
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
try {
  const page = await browser.newPage();
  if (EARLY) await page.evaluateOnNewDocument(`(${ser.toString()})(1)`);
  await page.goto(`http://127.0.0.1:${port}/?${query}`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  if (!EARLY) {
    await page.evaluate(ser, 0);
    await sleep(3000);
    // at rest: the next build
    await page.evaluate(() => { window.__k1654.want = 1; });
  }
  for (let i = 0; i < 60 && (await page.evaluate(() => window.__k1654.caps.length)) < 1; i++) await sleep(500);
  if (DRAG) {
    // a drag across a thread near the centre (pointer held, moved in small steps), capture two builds mid-drag
    const vw = 1600, vh = 900;
    await page.mouse.move(vw * 0.5, vh * 0.5); await page.mouse.down();
    await page.evaluate(() => { window.__k1654.want = 2; window.__k1654.dragFrom = window.__k1654.caps.length; });
    for (let s = 0; s < 120; s++) { await page.mouse.move(vw * 0.5 + s * 1.5, vh * 0.5 + s * 0.8); await sleep(16); if ((await page.evaluate(() => window.__k1654.want)) === 0) break; }
    await page.mouse.up();
  }
  const caps = await page.evaluate(() => window.__k1654.caps);
  caps.forEach((c, i) => {
    const tag = i === 0 ? "rest" : `drag${i}`;
    const o = new Float32Array(c.out);
    c.outSha = createHash("sha256").update(Buffer.from(o.buffer)).digest("hex");
    delete c.out;
    writeFileSync(join(outDir, `${name}_${tag}.json`), JSON.stringify(c));
    console.log(`${name}_${tag}: chains ${c.kcv.length} crossings ${c.crossings.length} nPos ${c.nPos} ms ${c.ms.toFixed(2)} jointArcs ${c.jointArcs ? c.jointArcs.length : 0} sha ${c.outSha.slice(0, 12)}`);
  });
} finally { await browser.close(); try { rmSync(prof, { recursive: true, force: true }); } catch { /* locked */ } }
