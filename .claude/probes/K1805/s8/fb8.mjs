// K1805 s8 (fb8.mjs): one cold load of a link on a fresh profile the caller names, for the WebGPU fallbacks (gfw=)
// and the plain WebGL load they are measured against. s6's wgcold6.mjs cut to what s8 reads, plus:
//   - the backend's story: __knotGfBackend over time (bk), __knotGfBackendWhy / Note at the end, the stored record
//     (localStorage knotmaze.gfWgpu), and every K1805 console line with its page time (log);
//   - the fallback's time (fb: the "falling back to WebGL" line);
//   - no flash: the loader gone while gf had drawn no pass (flash), and the failure card (#gf-hold-note) ever shown
//     (card). `full` is the first FULL picture (as wgcold6: the full set's first draw after WebGL's quick tier, else
//     the first pass). Ends 1 s after it (or at the cap); env SHOT=<png> shoots the end state HOLD ms later (default
//     1500). One line to stdout, the whole record to <out.json>.
//   node fb8.mjs <url> <profileDir> <out.json> [capSecs=90]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , url, prof, out, capArg = "90"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error") res.errors.push(("console: " + m.text()).slice(0, 300)); });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, lup: 0, flash: -1, card: -1, fb: -1, lost: 0, bk: [], log: [] });
    for (const lvl of ["warn", "info", "log"]) {
      const o = console[lvl].bind(console);
      console[lvl] = (...a) => {
        const s = a.map(String).join(" ");
        if (/K1805/.test(s)) {
          K.log.push([Math.round(now()), s.slice(0, 300)]);
          if (K.fb < 0 && /falling back to WebGL/.test(s)) K.fb = now();
        }
        o(...a);
      };
    }
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      const be = globalThis.__knotGfBackend ?? null;
      if (!K.bk.length || K.bk[K.bk.length - 1][1] !== be) K.bk.push([Math.round(now()), be]);
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") {
        K.shown = now();
        if (K.pass1 < 0) K.flash = now();
      }
      const c = document.getElementById("gf-hold-note");
      if (K.card < 0 && c && c.offsetParent !== null && getComputedStyle(c).visibility !== "hidden") K.card = now();
    }, 20);
    addEventListener("webglcontextlost", () => { K.lost++; }, true);
  });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => {
      const q = globalThis.__knotGf?.compileLog?.quick;
      return { pass1: globalThis.__k.pass1, now: performance.now(), qs: q?.shown ?? -1, qf: q?.full ?? -1 };
    });
    const full = s.qs >= 0 ? s.qf : s.pass1;
    if (s.pass1 > 0 && full > 0 && s.now - full > 1000) break;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 100));
  }
  Object.assign(res, await p.evaluate(() => {
    const st = globalThis.__knotGf?.stats ?? {};
    const q = globalThis.__knotGf?.compileLog?.quick ?? null;
    let rec = null;
    try { rec = localStorage.getItem("knotmaze.gfWgpu"); } catch { rec = "(no storage)"; }
    const W = globalThis.__knotGfWg ?? null;
    return { k: globalThis.__k, backend: globalThis.__knotGfBackend ?? null, why: globalThis.__knotGfBackendWhy ?? null,
      note: globalThis.__knotGfBackendNote ?? null, record: rec, quick: q,
      wg: W ? { adapterAt: W.adapterAt, deviceAt: W.deviceAt, firstDrawAt: W.firstDrawAt, fail: W.fail ?? null } : null,
      gf: { worker: st.compileWorker, passes: st.passes, composites: st.composites, fallback: st.fallback } };
  }));
  res.full = res.quick && res.quick.shown >= 0 ? res.quick.full : (res.k?.pass1 ?? -1);
  if (process.env.SHOT) {
    await new Promise((r) => setTimeout(r, +(process.env.HOLD ?? 1500)));
    res.canvases = await p.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => {
      const cs = getComputedStyle(c);
      return { w: c.width, h: c.height, pos: cs.position, z: cs.zIndex, vis: cs.visibility, disp: cs.display };
    }));
    await p.screenshot({ path: process.env.SHOT });
  }
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const K = res.k ?? {};
console.log(`full ${s(res.full)} pass1 ${s(K.pass1)} shown ${s(K.shown)} fb ${s(K.fb)} backend ${res.backend} worker ${res.gf?.worker ?? "-"}` +
  ` flash ${K.flash > 0 ? s(K.flash) : "no"} card ${K.card > 0 ? s(K.card) : "no"} lost ${K.lost ?? "-"} | why ${res.why} | note ${res.note}` +
  ` | rec ${res.record ? "yes" : "no"}${res.capped ? " CAPPED" : ""}${res.errors.length ? " | err " + res.errors[0].slice(0, 120) : ""}`);
