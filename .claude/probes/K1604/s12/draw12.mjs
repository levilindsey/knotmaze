// K1604 s12: which gf draw holds a stalled load. Loads <url> on the kept profile <prof> for SEC s (40). In the page's
// main context it tags every linked gf program (a fragment with `#define MAXP`; T = has `#define TIER`, its length, its
// #defines), and around every draw of one it logs "D" before and, after a gl.getError() (a sync round trip that
// waits for the GPU process to decode the draw, its draw-time compile included; WebGL's finish() is only a flush in
// Chrome), "F" with the ms. Only the page's main context: the gf compile worker's links are not seen.
// The log streams over the console, so a draw that never finishes shows as a D with no F. Run under the perf lock.
//   node draw12.mjs <prof> <out.json> <url>
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , prof, outFile, url] = process.argv;
const SEC = +(process.env.SEC ?? 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const log = []; const t0 = Date.now();
try {
  const page = await browser.newPage();
  page.on("console", (m) => { const t = m.text(); if (t.startsWith("[d12]")) log.push(`${((Date.now() - t0) / 1000).toFixed(2)} ${t.slice(6)}`); });
  page.on("pageerror", (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
  await page.evaluateOnNewDocument(() => {
    const P = WebGL2RenderingContext.prototype; const src = new WeakMap(); const frag = new WeakMap(); const tag = new WeakMap();
    let cur = null; let n = 0; let id = 0;
    const o = { ss: P.shaderSource, at: P.attachShader, lp: P.linkProgram, up: P.useProgram, da: P.drawArrays, de: P.drawElements, cs: P.createShader };
    P.createShader = function (ty) { const s = o.cs.call(this, ty); if (s) src.set(s, { ty, s: "" }); return s; };
    P.shaderSource = function (s, t) { const r = src.get(s); if (r) r.s = t; return o.ss.call(this, s, t); };
    P.attachShader = function (p, s) { const r = src.get(s); if (r && r.ty === this.FRAGMENT_SHADER) frag.set(p, r.s); return o.at.call(this, p, s); };
    P.linkProgram = function (p) {
      const f = frag.get(p) ?? ""; const res = o.lp.call(this, p);
      if (f.length > 20000 && /#define MAXP\b/.test(f)) { const d = [...new Set((f.match(/#define [A-Z0-9_]+/g) ?? []).map((x) => x.slice(8)))].slice(0, 12).join(","); const k = `p${id++}${/#define TIER\b/.test(f) ? "T" : "F"}${f.length}`; tag.set(p, k); console.log(`[d12] L ${k} ${d}`); }
      return res;
    };
    P.useProgram = function (p) { cur = p; return o.up.call(this, p); };
    const wrap = (fn) => function (...a) {
      const k = cur && tag.get(cur); if (!k) return fn.apply(this, a);
      const i = n++; const s = performance.now(); if (i < 400) console.log(`[d12] D ${i} ${k}`);
      const r = fn.apply(this, a); this.getError(); const ms = performance.now() - s;
      if (i < 400 || ms > 200) console.log(`[d12] F ${i} ${k} ${ms.toFixed(1)}ms`);
      return r;
    };
    P.drawArrays = wrap(o.da); P.drawElements = wrap(o.de);
  });
  page.goto(url, { waitUntil: "load", timeout: 300000 }).catch((e) => log.push(`goto ${String(e).slice(0, 120)}`));
  await sleep(SEC * 1000);
} finally {
  writeFileSync(outFile, JSON.stringify({ log }, null, 1));
  const L = log.filter((x) => / L /.test(x)); const D = log.filter((x) => / [DF] /.test(x));
  console.log(L.slice(0, 16).join("\n")); console.log(`draw lines ${D.length}; first 12:`); console.log(D.slice(0, 12).join("\n"));
  console.log("last 8:"); console.log(D.slice(-8).join("\n"));
  await Promise.race([browser.close(), sleep(15000)]); try { browser.process()?.kill("SIGKILL"); } catch {}
}
