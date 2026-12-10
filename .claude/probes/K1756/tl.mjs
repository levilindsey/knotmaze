// K1756 s1: where one cold load's time goes. Loads <url> on a fresh profile (real time, headed, off-screen) and
// records, on the page clock (ms from navigation): navigation and paint timing, every script/worker resource (start,
// end, transfer and decoded bytes), the k:* performance marks of a marks.ps1 build (none on a plain build), the
// loader's opacity ops, long tasks (main thread), WebGL status reads that blocked over 2 ms (program link / shader
// compile waits), the lifecycle state's changes (__knotPerf().state, 20 ms poll) and, at the first picture (state
// leaving "loading", or gf's first pass on an rp=gf link), __knotSettle() and __knotPerf().host. [throttle] > 1 sets
// CDP CPU throttling before navigation. Writes <out.json>; prints one summary line.
//   node tl.mjs <url> <freshProfileDir> <out.json> [throttle=1] [capSecs=120]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , url, prof, out, thrArg = "1", capArg = "120"] = process.argv;
const thr = +thrArg;
const gfm = /[?&]rp=gf\b/.test(url);
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, thr, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  res.console = [];
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") res.console.push(m.type() + ": " + m.text().slice(0, 300)); });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument((gfm, nogl) => {
    const now = () => performance.now();
    const T = (globalThis.__tl = { ops: [], st: [], gl: [], glMs: 0, glN: 0, lt: [], pic: -1, atPic: null });
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) T.lt.push([Math.round(e.startTime), Math.round(e.duration)]); })
        .observe({ type: "longtask", buffered: true });
    } catch { /* none */ }
    for (const C of nogl ? [] : [globalThis.WebGL2RenderingContext, globalThis.WebGLRenderingContext]) {
      if (!C) continue;
      for (const m of ["getProgramParameter", "getShaderParameter"]) {
        const o = C.prototype[m];
        C.prototype[m] = function (...a) {
          const t = now();
          const r = o.apply(this, a);
          const d = now() - t;
          T.glN++;
          T.glMs += d;
          if (d > 2) T.gl.push([Math.round(t), Math.round(d)]);
          return r;
        };
      }
    }
    let lastOp = null, lastSt = null, saw = false;
    const iv = setInterval(() => {
      const l = document.getElementById("knot-loading");
      const op = l ? `${l.style.opacity}|${getComputedStyle(l).display}` : "none";
      if (op !== lastOp) { T.ops.push([Math.round(now()), op]); lastOp = op; }
      let st = null; try { st = globalThis.__knotPerf?.()?.state ?? null; } catch { /* not yet */ }
      if (st !== lastSt) { T.st.push([Math.round(now()), st]); lastSt = st; }
      if (st === "loading") saw = true;
      const gfPass = (globalThis.__knotGf?.stats?.passes ?? 0) > 0;
      if (T.pic < 0 && (gfm ? gfPass : st && st !== "loading" && saw)) {
        T.pic = now();
        try { T.atPic = { settle: globalThis.__knotSettle?.(), host: globalThis.__knotPerf?.()?.host }; } catch (e) { T.atPic = String(e); }
      }
      if (T.pic >= 0 && now() - T.pic > 1500) clearInterval(iv);
    }, 10);
  }, gfm, process.env.NOGL === "1");
  const s = await p.createCDPSession();
  if (thr > 1) await s.send("Emulation.setCPUThrottlingRate", { rate: thr });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const st = await p.evaluate(() => ({ pic: globalThis.__tl.pic, now: performance.now() }));
    if (st.pic > 0 && st.now - st.pic > 2000) break;
    if (Date.now() - t0 > +capArg * 1000) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 250));
  }
  Object.assign(res, await p.evaluate(() => {
    const T = globalThis.__tl;
    const nav = performance.getEntriesByType("navigation")[0];
    const r = (x) => Math.round(x);
    return {
      ...T,
      nav: nav ? { reqStart: r(nav.requestStart), respEnd: r(nav.responseEnd), domInteractive: r(nav.domInteractive), dcl: r(nav.domContentLoadedEventEnd), load: r(nav.loadEventEnd) } : null,
      paint: performance.getEntriesByType("paint").map((e) => [e.name, r(e.startTime)]),
      res: performance.getEntriesByType("resource").filter((e) => /\.(js|wasm|json|png|svg|css)(\?|$)/.test(e.name))
        .map((e) => [e.name.replace(/^.*\//, ""), e.initiatorType, r(e.startTime), r(e.responseEnd), e.transferSize, e.decodedBodySize]),
      marks: performance.getEntriesByType("mark").filter((e) => e.name.startsWith("k:")).map((e) => [e.name, r(e.startTime)]),
      stamp: document.querySelector(".kp-ver, .km-stamp")?.textContent ?? null,
      gfStats: (() => { const G = globalThis.__knotGf?.stats; return G ? { passes: G.passes, ready: G.compileReady, issued: G.compileIssued, worker: G.compileWorker } : null; })(),
    };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res));
const m = Object.fromEntries((res.marks ?? []).map(([k, v]) => [k, v]));
const ltSum = (res.lt ?? []).filter(([s]) => s < (res.pic ?? 0)).reduce((a, [, d]) => a + d, 0);
console.log(`pic ${Math.round(res.pic)} fp ${JSON.stringify(res.paint)} marks ${JSON.stringify(m)} glWaits ${(res.gl ?? []).length}/${Math.round(res.glMs ?? 0)}ms longtask<pic ${ltSum}ms errors ${(res.errors ?? []).length}${res.capped ? " CAPPED" : ""}`);
