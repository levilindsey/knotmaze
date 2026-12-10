// K1456 s3: ANGLE D3D11's translated HLSL of fragment sources (WEBGL_debug_shaders), no link: <frag>.hlsl beside each.
//   node hlsl.mjs <vs.glsl> <a.frag> [b.frag ...]
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [, , vsPath, ...files] = process.argv;
const prof = mkdtempSync(join(tmpdir(), "k1456s3_hlsl_"));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=800,600",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
try {
  const p = await b.newPage();
  await p.goto("about:blank");
  for (const f of files) {
    const r = await p.evaluate((vs, fs) => {
      const gl = document.createElement("canvas").getContext("webgl2"); const ext = gl.getExtension("WEBGL_debug_shaders");
      if (!ext) return { err: "no WEBGL_debug_shaders" };
      const out = {};
      for (const [k, t, s] of [["vs", gl.VERTEX_SHADER, vs], ["fs", gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return { err: k + ": " + gl.getShaderInfoLog(sh) };
        out[k] = ext.getTranslatedShaderSource(sh);
      }
      return out;
    }, readFileSync(vsPath, "utf8"), readFileSync(f, "utf8"));
    if (r.err) { console.log(`${f}: ${r.err.slice(0, 300)}`); continue; }
    writeFileSync(f + ".hlsl", r.fs); writeFileSync(f + ".vs.hlsl", r.vs);
    console.log(`${f}: hlsl ${r.fs.length} chars`);
  }
} finally { await b.close(); }
