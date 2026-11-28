// K1604 s11: which gf program the compile worker is stuck on. Captures the sources and issue orders the app posts
// to gf_compile_worker.ts (Worker.prototype.postMessage), and the worker's replies, for SEC seconds; then, with
// LINK=1, links the first unlinked source on a fresh WebGL2 context in the page, polling KHR completion, capped at
// CAP s. Run under the perf lock.
//   node k11src.mjs <profileDir> <out.json> <url>   env SEC (20), LINK, CAP (120)
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , profileDir, outFile, url] = process.argv;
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
  await sleep(SEC * 1000);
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
  writeFileSync(outFile, JSON.stringify(r));
  console.log(JSON.stringify({ n: r.n, labels: r.labels, orders: r.orders, replies: r.replies, linkTry: r.linkTry }));
} finally { await browser.close(); }
