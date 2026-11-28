// K1604 s12: cold link time of gf programs. Reads the sources k11src.mjs captured (or ksrc12.mts emits), launches
// Chrome on a FRESH throwaway profile (deleted after), and links the chosen programs one at a time on one WebGL2
// context (D3D11 ANGLE, as the app), polling KHR completion; a program over CAP s ends the browser and the next
// program gets a new fresh profile. Each source differs, so each link is cold. Run under the perf lock.
//   node ctime.mjs <srcs.json> <out.json> [i,j,...]   env CAP (300)
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
const [, , srcFile, outFile, idxArg] = process.argv;
const CAP = +(process.env.CAP ?? 300);
const S = JSON.parse(readFileSync(srcFile, "utf8"));
const idx = idxArg ? idxArg.split(",").map(Number) : S.srcs.map((_, i) => i);
const lab = (f) => { const p = /#define MAXP (\d+)/.exec(f), q = /#define MAXK (\d+)/.exec(f); return `${p ? p[1] : "?"}/${q ? q[1] : "?"} len ${f.length}`; };
const res = [];
let browser = null, page = null, prof = null;
const open = async () => {
  prof = mkdtempSync(join(tmpdir(), "k1604s12-cold-"));
  browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
    defaultViewport: { width: 800, height: 600 }, protocolTimeout: 1800000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=900,700",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
  });
  page = await browser.newPage();
  await page.goto("about:blank");
  await page.evaluate(() => {
    const cv = new OffscreenCanvas(1, 1); globalThis.__gl = cv.getContext("webgl2"); globalThis.__ext = globalThis.__gl.getExtension("KHR_parallel_shader_compile");
  });
};
const close = async () => { try { await browser.close(); } catch { /* gone */ } browser = null; try { rmSync(prof, { recursive: true, force: true }); } catch { /* held */ } };
try {
  for (const i of idx) {
    if (!browser) await open();
    const r = await page.evaluate(async (vs, fs, cap) => {
      const gl = globalThis.__gl, ext = globalThis.__ext;
      const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
      const t0 = performance.now(); const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      while (ext && !gl.getProgramParameter(p, 0x91B1)) { if (performance.now() - t0 > cap * 1000) return { done: false, ms: Math.round(performance.now() - t0) }; await new Promise((r) => setTimeout(r, 20)); }
      const ok = gl.getProgramParameter(p, gl.LINK_STATUS);
      return { done: true, ok, ms: Math.round(performance.now() - t0), log: ok ? "" : (gl.getProgramInfoLog(p) || "").slice(0, 400) };
    }, S.vs, S.srcs[i], CAP);
    r.idx = i; r.label = lab(S.srcs[i]); res.push(r);
    console.log(JSON.stringify(r));
    if (!r.done) await close();
  }
} finally { await close(); writeFileSync(outFile, JSON.stringify(res)); }
