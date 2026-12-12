// K1456 S28: does each fragment source pass ANGLE's GLSL translator (compileShader + COMPILE_STATUS, no link, so no
// FXC run: well under a second each)? A stub that fails here would waste a timed round. Fresh profile, deleted after.
//   node val28.mjs <dir or file>...
import puppeteer from "puppeteer-core";
import { readFileSync, readdirSync, statSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const files = process.argv.slice(2).flatMap((a) => statSync(a).isDirectory() ? readdirSync(a).filter((f) => f.endsWith(".frag")).map((f) => join(a, f)) : [a]);
const prof = mkdtempSync(join(tmpdir(), "k1456s28-val-"));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=400,300"] });
try {
  const p = await b.newPage();
  await p.goto("about:blank");
  let bad = 0;
  for (const f of files) {
    const fs = readFileSync(f, "utf8");
    const r = await p.evaluate((fs) => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const x = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(x, fs); gl.compileShader(x);
      const ok = !!gl.getShaderParameter(x, gl.COMPILE_STATUS);
      const log = ok ? "" : (gl.getShaderInfoLog(x) || "").slice(0, 400);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return { ok, log };
    }, fs);
    if (!r.ok) bad++;
    console.log(`${r.ok ? "ok  " : "FAIL"} ${f.split(/[\\/]/).pop()}${r.ok ? "" : " " + r.log.replace(/\s+/g, " ")}`);
  }
  console.log(`${files.length - bad}/${files.length} ok`);
} finally {
  await b.close();
  try { rmSync(prof, { recursive: true, force: true }); } catch {}
}
