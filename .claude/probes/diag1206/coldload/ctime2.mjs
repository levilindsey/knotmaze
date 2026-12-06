// diag1206 coldload: copy of K1673's ctime.mjs; LATE=1 enables KHR_parallel_shader_compile only after linkProgram (as the
// compile worker does, K307). A file named *.nn.* gets no nonce. APP=<url>: load the app in the same page first (phone viewport, 12 s), then compile there.
// K1673 s1: copy of K1456 s2's ctime.mjs; adds HLSL=<dir> (WEBGL_debug_shaders: ANGLE's translated HLSL of each fragment source,
// written to <dir>/<file>.hlsl). Original header:
// K1456 s2: how long the driver takes to compile + link given fragment sources (D3D11 ANGLE, headed Chrome).
// Each source gets a nonce (a dead branch on gl_FragCoord that survives into the HLSL), so Chrome's program
// cache never answers. Every program is issued at once on its own context with KHR_parallel_shader_compile
// enabled, then polled every 20 ms: the GPU process compiles them on its thread pool side by side, so give each
// batch its own control copy of the base source and compare within the batch.
//   node ctime.mjs <vs.glsl> <out.json> <a.frag> [b.frag ...]      (env SERIAL=1: one at a time)
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, basename } from "node:path";
const [, , vsPath, out, ...files] = process.argv;
const vs = readFileSync(vsPath, "utf8");
const nonce = () => (Math.random() * 1e6 + 1e6).toFixed(3);
const srcs = files.map((f) => /\.nn\./.test(basename(f)) ? readFileSync(f, "utf8") : readFileSync(f, "utf8").replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (m) => `${m}\n  if (gl_FragCoord.x < -${nonce()}) discard;`));
const prof = mkdtempSync(join(process.env.TEMP ?? tmpdir(), "diag-coldload-ct-"));
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=400,300",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const p = await b.newPage();
  if (process.env.APP) { await p.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }); await p.goto(process.env.APP, { waitUntil: "load" }); await new Promise((r) => setTimeout(r, 12000)); console.log("app " + JSON.stringify(await p.evaluate(() => { try { const q = globalThis.__knotPerf(30); return { state: q.state, p50: q.p50 }; } catch { return null; } }))); }
  const res = await p.evaluate(async (vs, srcs, serial, wantHlsl, late) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const start = (fs) => {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!late) gl.getExtension("KHR_parallel_shader_compile");
      const mk = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
      const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); const f = mk(gl.FRAGMENT_SHADER, fs); gl.attachShader(pr, f);
      gl.linkProgram(pr);
      if (late) gl.getExtension("KHR_parallel_shader_compile");
      return { gl, pr, f, t0: performance.now(), ms: -1, ok: null, log: "" };
    };
    const finish = async (j) => {
      while (!j.gl.getProgramParameter(j.pr, 0x91b1)) await sleep(20);
      j.ms = Math.round(performance.now() - j.t0);
      j.ok = !!j.gl.getProgramParameter(j.pr, j.gl.LINK_STATUS);
      // K1673: the program info log always (ANGLE appends FXC's warnings and its retries with other flags to it)
      j.log = ((j.ok ? "" : j.gl.getShaderInfoLog(j.f) || "") + (j.gl.getProgramInfoLog(j.pr) || "")).slice(0, 6000);
      const hlsl = wantHlsl ? (j.gl.getExtension("WEBGL_debug_shaders")?.getTranslatedShaderSource(j.f) ?? "") : "";
      j.gl.getExtension("WEBGL_lose_context")?.loseContext();
      return { ms: j.ms, ok: j.ok, log: j.log, hlsl };
    };
    if (serial) { const r = []; for (const s of srcs) r.push(await finish(start(s))); return r; }
    const jobs = srcs.map(start);
    return Promise.all(jobs.map(finish));
  }, vs, srcs, !!process.env.SERIAL, !!process.env.HLSL, process.env.LATE === "1");
  if (process.env.HLSL) { mkdirSync(process.env.HLSL, { recursive: true }); files.forEach((f, i) => writeFileSync(join(process.env.HLSL, basename(f) + ".hlsl"), res[i].hlsl)); }
  for (const r of res) delete r.hlsl;
  const rows = files.map((f, i) => ({ file: basename(f), len: srcs[i].length, ...res[i] }));
  writeFileSync(out, JSON.stringify(rows, null, 1));
  for (const r of rows) console.log(`${String(r.ms).padStart(7)} ms ${r.ok ? "ok " : "ERR"} ${r.file} ${r.len}${r.ok ? "" : " " + r.log.replace(/\n/g, " | ")}`);
} finally { await b.close(); rmSync(prof, { recursive: true, force: true }); }

