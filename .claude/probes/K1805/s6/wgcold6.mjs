// K1805 s6 (wgcold6.mjs): s2's wgcold.mjs plus what s6 reads: where each WebGPU program came from (the build-time
// table or the worker; `misses`), the reveal's span (compileLog.rv true -> false: rvOn, rvOff) against the rest form's
// pipelines (jobs requested after the first draw), and env SHOT=<png> (a screenshot HOLD ms after the end, default 0),
// WAITRV=1 (end 1 s after the reveal ends instead of after the first full picture).
// K1805 s2 (wgcold.mjs): one load of a link on a profile the caller names (fresh = cold; the same one again = the
// second visit), K1456 S28's cold28.mjs cut to what s2 compares: from navigation (page performance.now()), gf's first
// pass (__knotGf.stats.passes > 0, the first full picture on either backend), the loader gone, and on gfb=wgpu the
// WebGPU timeline (__knotGfWg: adapter, device, each program's translation and pipeline, first draw, first composite)
// or the fallback. `full` (json) is the first FULL picture: the full set's first draw after WebGL's quick tier
// (compileLog.quick.full) when that tier showed, else the first pass. Ends 1 s after it (or at the cap). One line to stdout, the whole record to <out.json>.
//   node wgcold.mjs <url> <profileDir> <out.json> [capSecs=150]     env PRE=<ms>: wait after launch before navigating
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , url, prof, out, capArg = "150"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, errors: [], warns: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error") res.errors.push(("console: " + t).slice(0, 300));
    else if (/K1805/.test(t)) res.warns.push(t.slice(0, 400));
  });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, lost: 0, rvOn: -1, rvOff: -1 });
    let n = 0;
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      if (K.pass1 > 0 && K.rvOff < 0 && (n++ & 1) === 0) {
        const rv = G?.compileLog?.rv;
        if (rv && K.rvOn < 0) K.rvOn = now();
        else if (rv === false && K.rvOn >= 0) K.rvOff = now();
      }
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
    }, 20);
    addEventListener("webglcontextlost", () => { K.lost++; }, true);
  });
  if (process.env.PRE) { res.pre = +process.env.PRE; await new Promise((r) => setTimeout(r, +process.env.PRE)); }
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    // The first FULL picture: on WebGL a cold load can show K1456 S22's quick tier first (compileLog.quick.shown),
    // and the full set's first draw is then quick.full; with no quick tier (WebGPU never draws one) it is pass1.
    const s = await p.evaluate(() => {
      const q = globalThis.__knotGf?.compileLog?.quick;
      return { pass1: globalThis.__k.pass1, rvOff: globalThis.__k.rvOff, now: performance.now(), fb: globalThis.__knotGf?.stats?.fallback, qs: q?.shown ?? -1, qf: q?.full ?? -1 };
    });
    const full = s.qs >= 0 ? s.qf : s.pass1;
    if (s.pass1 > 0 && full > 0 && s.now - full > 1000 && (!process.env.WAITRV || (s.rvOff > 0 && s.now - s.rvOff > 1000))) break;
    if (s.fb && !res.fallback) res.fallback = s.fb;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 100));
  }
  Object.assign(res, await p.evaluate(() => {
    const st = globalThis.__knotGf?.stats ?? {};
    const q = globalThis.__knotGf?.compileLog?.quick ?? null;
    return { k: globalThis.__k, wg: globalThis.__knotGfWg ?? null, backend: globalThis.__knotGfBackend ?? null, quick: q,
      gf: { worker: st.compileWorker, passes: st.passes, composites: st.composites, fallback: st.fallback } };
  }));
  res.full = res.quick && res.quick.shown >= 0 ? res.quick.full : (res.k?.pass1 ?? -1);
  if (process.env.SHOT) {
    if (process.env.HOLD) await new Promise((r) => setTimeout(r, +process.env.HOLD));
    res.layers = await p.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => {
      const cs = getComputedStyle(c);
      return { w: c.width, h: c.height, pos: cs.position, z: cs.zIndex, bg: cs.backgroundColor, vis: cs.visibility, ctx: c.dataset?.k1805 ?? "" };
    }));
    await p.screenshot({ path: process.env.SHOT });
  }
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const K = res.k ?? {};
const W = res.wg;
let wgs = "";
if (W) {
  const J = W.jobs ?? [];
  const early = J.filter((j) => W.firstDrawAt < 0 || j.at <= W.firstDrawAt), rest = J.filter((j) => W.firstDrawAt >= 0 && j.at > W.firstDrawAt);
  const jobs = early.map((j) => `${j.kind} ${s(j.translatedAt)}/${s(j.readyAt)}`).join(", ");
  const nt = J.filter((j) => j.from === "table").length;
  const restS = rest.length ? ` | rest ${rest.length} asked ${s(Math.min(...rest.map((j) => j.at)))} ready ${s(Math.max(...rest.map((j) => j.readyAt)))}` : " | rest 0";
  wgs = ` | wg adapter ${s(W.adapterAt)} device ${s(W.deviceAt)} draw1 ${s(W.firstDrawAt)} comp1 ${s(W.firstCompAt)} | ${jobs} | table ${nt}/${J.length} misses ${(W.misses ?? []).length}${restS} rv ${s(K.rvOn)}-${s(K.rvOff)}${W.fail ? " | FAIL " + W.fail.slice(0, 120) : ""}`;
}
console.log(`full ${s(res.full)} pass1 ${s(K.pass1)} quick ${s(res.quick?.shown)} shown ${s(K.shown)} backend ${res.backend} worker ${res.gf?.worker ?? "-"} lost ${K.lost ?? "-"}${wgs}` +
  `${res.fallback ? " fb " + res.fallback : ""}${res.capped ? " CAPPED" : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 100) : ""}`);
