// K1604 s12 (from s11's k11src.mjs, on a FRESH throwaway profile, deleted after): a cold load's gf programs. Captures the sources and issue orders the app posts
// to gf_compile_worker.ts (Worker.prototype.postMessage), and the worker's replies, for SEC seconds; then, with
// LINK=1, links the first unlinked source on a fresh WebGL2 context in the page, polling KHR completion, capped at
// CAP s. Run under the perf lock.
//   node load12.mjs <out.json> <url>   env SEC (20, the timeout with UNTIL=1), UNTIL, PROF (keep this profile), LINK, CAP (120)
// timeline rows: [s, [issued, mainReady, worker state, warmed, passes, worker-replied sources, sources]]
import puppeteer from "puppeteer-core";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
const [, , outFile, url] = process.argv;
const KEEP = process.env.PROF; // a kept profile (warmed by this load, reused by later probes); else a fresh one, deleted after
const profileDir = KEEP || mkdtempSync(join(tmpdir(), "k1604s12-load-"));
const SEC = +(process.env.SEC ?? 20), CAP = +(process.env.CAP ?? 120);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    const W = globalThis.Worker; const pm = W.prototype.postMessage;
    globalThis.__k11 = { srcs: null, orders: [], replies: [] };
    W.prototype.postMessage = function (m, ...a) {
      try {
        if (m && Array.isArray(m.sources)) { globalThis.__k11.srcs = m.sources.map((s) => s[1]); globalThis.__k11.vs = m.sources[0][0]; }
        if (m && Array.isArray(m.order)) globalThis.__k11.orders.push([Math.round(performance.now()), m.order.slice()]);
        if (m && Array.isArray(m.sources)) this.addEventListener("message", (e) => globalThis.__k11.replies.push([Math.round(performance.now()), e.data]));
      } catch { /* probe only */ }
      return pm.call(this, m, ...a);
    };
  });
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  // poll gf's compile state every 2 s; with UNTIL=1 stop once the compile worker has replied for EVERY source (12: each is then in the
  // profile's program cache), else at SEC s (K1604 s13: requested = linked stopped a load whose app had asked for only some programs)
  const tl = []; const tNav = Date.now(); let stoppedBy = "timeout";
  while (Date.now() - tNav < SEC * 1000) {
    await sleep(2000);
    const s = await page.evaluate(() => { const st = globalThis.__knotGf?.stats; const k = globalThis.__k11; const n = k.srcs ? k.srcs.length : 0; const w = new Set(k.replies.filter(([, d]) => d && typeof d.idx === "number").map(([, d]) => d.idx)).size; return st ? [st.compileIssued, st.compileReady, st.compileWorker, st.compileWarmed, st.passes, w, n] : null; });
    tl.push([Math.round((Date.now() - tNav) / 100) / 10, s]);
    if (process.env.UNTIL === "1" && s && s[6] > 0 && s[5] >= s[6]) { stoppedBy = "all"; break; }
  }
  const gfSt = await page.evaluate(() => { const g = globalThis.__knotGf; const s = g && g.stats; return s ? { passes: s.passes, compileWorker: s.compileWorker, switchedMs: s.switchedMs, fallback: s.fallback, tiers: s.tiers ?? s.tier ?? null } : null; });
  const r = await page.evaluate(() => {
    const k = globalThis.__k11; const lab = (f) => { const p = /#define MAXP (\d+)/.exec(f), q = /#define MAXK (\d+)/.exec(f); return `${p ? p[1] : "?"}/${q ? q[1] : "?"} len ${f.length}`; };
    return { n: k.srcs ? k.srcs.length : 0, labels: k.srcs ? k.srcs.map(lab) : [], orders: k.orders, replies: k.replies, srcs: k.srcs, vs: k.vs };
  });
  if (process.env.LINK === "1" && r.srcs) {
    const linked = new Set(r.replies.filter(([, d]) => typeof d.idx === "number").map(([, d]) => d.idx));
    const last = r.orders.length ? r.orders[r.orders.length - 1][1] : [];
    const i = last.find((x) => !linked.has(x)) ?? r.srcs.findIndex((_, x) => !linked.has(x));
    r.linkTry = await page.evaluate(async (vs, fs, cap) => {
      const cv = new OffscreenCanvas(1, 1); const gl = cv.getContext("webgl2"); const ext = gl.getExtension("KHR_parallel_shader_compile");
      const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
      const t0 = performance.now(); const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      while (ext && !gl.getProgramParameter(p, 0x91B1)) { if (performance.now() - t0 > cap * 1000) return { done: false, ms: performance.now() - t0 }; await new Promise((r) => setTimeout(r, 50)); }
      const ok = gl.getProgramParameter(p, gl.LINK_STATUS);
      return { done: true, ok, ms: performance.now() - t0, log: ok ? "" : (gl.getProgramInfoLog(p) || "").slice(0, 600) };
    }, r.vs, r.srcs[i], CAP);
    r.linkTry.idx = i;
  }
  r.gf = gfSt; r.timeline = tl; r.stoppedBy = stoppedBy; r.timeoutS = SEC;
  writeFileSync(outFile, JSON.stringify(r));
  console.log(JSON.stringify({ n: r.n, stoppedBy, gf: r.gf, last: tl[tl.length - 1], orders: r.orders, replies: r.replies.map(([t, x]) => [t, typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== "bin")) : x]), linkTry: r.linkTry }));
} finally { await browser.close(); if (!KEEP) try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* best effort */ } }


