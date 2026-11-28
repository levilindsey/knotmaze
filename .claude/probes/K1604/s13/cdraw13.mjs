// K1604 s13: cold link AND first draw of gf programs (s12's ctime.mjs plus the draw stage 12's handoff asked for).
// Reads a sources file (load12.mjs / k11src.mjs / var12.mjs output: {vs, srcs}), launches Chrome on a FRESH throwaway
// profile (deleted after), and per chosen program: links it on one WebGL2 context (D3D11 ANGLE, as the app), polling
// KHR completion (capped at CAP s), then draws it once into a 16x16 RGBA32UI target with a DEPTH24_STENCIL8 buffer and
// the stencil test on (the tier's state in the app), every sampler on its own unit with an empty texture of its type,
// and times the draw to a 1-pixel readPixels (a full sync), then a second draw the same way. A draw that recompiles on
// the GPU main thread shows here as seconds. Reports context loss. Run under the perf lock.
//   node cdraw13.mjs <srcs.json> <out.json> [i,j,...]   env CAP (300)
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
const [, , srcFile, outFile, idxArg] = process.argv;
const CAP = +(process.env.CAP ?? 300);
const S = JSON.parse(readFileSync(srcFile, "utf8"));
const idx = idxArg ? idxArg.split(",").map(Number) : S.srcs.map((_, i) => i);
const lab = (f) => `${f.includes("#define TIER") ? "T" : "F"}${f.length}`;
const res = [];
let browser = null, page = null, prof = null;
const open = async () => {
  prof = mkdtempSync(join(tmpdir(), "k1604s13-cd-"));
  browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
    defaultViewport: { width: 800, height: 600 }, protocolTimeout: 1800000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=900,700",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
  });
  page = await browser.newPage();
  await page.goto("about:blank");
  await page.evaluate(() => {
    const cv = new OffscreenCanvas(1, 1); const gl = cv.getContext("webgl2", { stencil: true });
    globalThis.__gl = gl; globalThis.__ext = gl.getExtension("KHR_parallel_shader_compile"); globalThis.__lost = 0;
    cv.addEventListener("webglcontextlost", () => { globalThis.__lost++; });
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
      while (ext && !gl.getProgramParameter(p, 0x91B1)) { if (performance.now() - t0 > cap * 1000) return { done: false, linkMs: Math.round(performance.now() - t0) }; await new Promise((r) => setTimeout(r, 20)); }
      const ok = gl.getProgramParameter(p, gl.LINK_STATUS); const linkMs = Math.round(performance.now() - t0);
      if (!ok) return { done: true, ok, linkMs, log: (gl.getProgramInfoLog(p) || "").slice(0, 400) };
      // target: RGBA32UI color + DEPTH24_STENCIL8, stencil test on (the tier's draw state)
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      const ct = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ct); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, 16, 16);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ct, 0);
      const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, 16, 16);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, rb);
      const fbOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.viewport(0, 0, 16, 16); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 0, 0xff);
      gl.useProgram(p);
      // every sampler on its own unit, bound to a 1x1 texture of its type (NEAREST, complete)
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let unit = 0; const types = [];
      for (let u = 0; u < n; u++) {
        const a = gl.getActiveUniform(p, u); const isU = a.type === gl.UNSIGNED_INT_SAMPLER_2D, isI = a.type === gl.INT_SAMPLER_2D, isF = a.type === gl.SAMPLER_2D;
        if (!isU && !isI && !isF) continue;
        gl.uniform1i(gl.getUniformLocation(p, a.name), unit); gl.activeTexture(gl.TEXTURE0 + unit);
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texStorage2D(gl.TEXTURE_2D, 1, isU ? gl.RGBA32UI : isI ? gl.RGBA32I : gl.RGBA32F, 1, 1);
        types.push(isU ? "u" : isI ? "i" : "f"); unit++;
      }
      const px = new Uint32Array(4); const draws = [];
      for (let k = 0; k < 2; k++) {
        const d0 = performance.now(); gl.drawArrays(gl.TRIANGLES, 0, 3); const err = gl.getError();
        gl.readPixels(0, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, px);
        draws.push({ ms: +(performance.now() - d0).toFixed(1), err, lost: gl.isContextLost() });
        if (gl.isContextLost()) break;
      }
      return { done: true, ok, linkMs, fbOk, samplers: types.join(""), draws, lost: globalThis.__lost };
    }, S.vs, S.srcs[i], CAP);
    r.idx = i; r.label = lab(S.srcs[i]); res.push(r);
    console.log(JSON.stringify(r));
    if (!r.done || r.lost || r.draws?.some((d) => d.lost)) await close();
  }
} finally { await close(); writeFileSync(outFile, JSON.stringify(res)); }
