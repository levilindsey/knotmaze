// diag1206 coldload: ANGLE's HLSL translation of each fragment source, compile only (no link, so FXC never runs).
// Per source: GLSL chars, HLSL chars, functions, loops, [loop]/[unroll] attributes; HLSL written to <dir>/<file>.hlsl.
//   node hlsl.mjs <outDir> <a.frag> [b.frag ...]
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";
const [, , outDir, ...files] = process.argv;
mkdirSync(outDir, { recursive: true });
const srcs = files.map((f) => readFileSync(f, "utf8"));
const prof = mkdtempSync(join(process.env.TEMP, "diag-coldload-hl-"));
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=400,300"],
});
try {
  const p = await b.newPage();
  const res = await p.evaluate((srcs) => srcs.map((s) => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const t0 = performance.now();
    const x = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(x, s); gl.compileShader(x);
    const ok = gl.getShaderParameter(x, gl.COMPILE_STATUS);
    const ms = performance.now() - t0;
    const h = gl.getExtension("WEBGL_debug_shaders")?.getTranslatedShaderSource(x) ?? "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { ok, ms: Math.round(ms), h, log: ok ? "" : "" };
  }), srcs);
  for (let i = 0; i < files.length; i++) {
    const h = res[i].h;
    writeFileSync(join(outDir, basename(files[i]) + ".hlsl"), h);
    const c = (re) => (h.match(re) ?? []).length;
    const g = (re) => (srcs[i].match(re) ?? []).length;
    console.log(`${basename(files[i]).padEnd(10)} glsl ${(srcs[i].length / 1000).toFixed(1)}k (for ${g(/\bfor\s*\(/g)}, while ${g(/\bwhile\s*\(/g)}, if ${g(/\bif\s*\(/g)})  hlsl ${(h.length / 1000).toFixed(1)}k  fns ${c(/^\w[\w\s]*\s+f_\w+\(/gm)}  for ${c(/\bfor\s*\(/g)} [loop] ${c(/\[loop\]/g)} [unroll] ${c(/\[unroll/g)} [branch] ${c(/\[branch\]/g)} [flatten] ${c(/\[flatten\]/g)}  translate ${res[i].ms} ms ${res[i].ok ? "ok" : "ERR"}`);
  }
} finally { await b.close(); rmSync(prof, { recursive: true, force: true }); }
