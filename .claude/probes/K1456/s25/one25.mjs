// K1456 S25: the D3D compile seconds of ONE program at a time, in a cold Chrome (fresh profile, ANGLE D3D11).
// One Chrome per call; every compile is salted (comment + #define after #version), so nothing hits a cache, and
// runs alone (the next starts when the last is done). Variants are interleaved round by round (A B C A B C ...),
// the start rotating per round. Per compile: wall ms from linkProgram to COMPLETION_STATUS_KHR (10 ms poll), and
// the GPU process's CPU ms over the same span (Get-Process TotalProcessorTime; FXC is single-threaded, so CPU ms
// is the compile's own work and grows little when other processes take the cores).
//   node one25.mjs <vs.glsl> <outJsonl> <rounds> <name=frag>[,<name=frag>...]
import puppeteer from "puppeteer-core";
import { readFileSync, appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const [, , vsPath, outPath, roundsS, listS] = process.argv;
const vs = readFileSync(vsPath, "utf8");
const V = listS.split(",").filter(Boolean).map((kv) => { const i = kv.indexOf("="); return { name: kv.slice(0, i), fs: readFileSync(kv.slice(i + 1), "utf8") }; });
const rounds = Number(roundsS);
const ps = (cmd) => execFileSync("pwsh", ["-NoProfile", "-Command", cmd], { encoding: "utf8" }).trim();
const prof = mkdtempSync(join(tmpdir(), "k1456s25-one-"));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=800,600",
    "--disable-gpu-watchdog",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
try {
  const p = await b.newPage();
  await p.goto("about:blank");
  const gpu = ps(`(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.ParentProcessId -eq ${b.process().pid} -and $_.CommandLine -match '--type=gpu-process' } | Select-Object -First 1).ProcessId`);
  const cpu = () => Number(ps(`(Get-Process -Id ${gpu}).TotalProcessorTime.TotalMilliseconds`));
  const load = () => Number(ps(`(Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average`));
  const one = async (fs) => p.evaluate(async (vs, fs) => {
    const KHR = 0x91b1;
    const cv = document.createElement("canvas"); cv.width = 8; cv.height = 8; const gl = cv.getContext("webgl2");
    gl.getExtension("KHR_parallel_shader_compile");
    const mk = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const t0 = performance.now();
    const v = mk(gl.VERTEX_SHADER, vs); const f = mk(gl.FRAGMENT_SHADER, fs);
    const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    while (!gl.getProgramParameter(pr, KHR)) await new Promise((r) => setTimeout(r, 10));
    const ms = performance.now() - t0;
    const ok = !!gl.getProgramParameter(pr, gl.LINK_STATUS);
    const log = ok ? "" : (gl.getProgramInfoLog(pr) || gl.getShaderInfoLog(f) || "").slice(0, 300);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { ms: Math.round(ms), ok, log };
  }, vs, fs);
  const salt = (fs, tag) => fs.replace(/^(#version 300 es\r?\n)/, `$1// s25 salt ${tag} ${Date.now()} ${Math.random()}\n#define S25_SALT_${Math.floor(Math.random() * 1e9)} 1\n`);
  await new Promise((r) => setTimeout(r, 2000));
  await one(salt("#version 300 es\nprecision highp float;\nout vec4 o;\nvoid main() { o = vec4(1.0); }\n", "warm"));
  for (let r = 0; r < rounds; r++) {
    for (let k = 0; k < V.length; k++) {
      const v = V[(k + r) % V.length];
      const l0 = load(); const c0 = cpu();
      const res = await one(salt(v.fs, `${v.name} ${r}`));
      const c1 = cpu();
      const row = { name: v.name, round: r, ms: res.ms, cpu: Math.round(c1 - c0), ok: res.ok, load: l0, log: res.log, at: new Date().toISOString() };
      appendFileSync(outPath, JSON.stringify(row) + "\n");
      console.log(`${v.name} r${r} wall ${res.ms} cpu ${row.cpu} load ${l0}${res.ok ? "" : " FAIL " + res.log}`);
    }
  }
} finally {
  await b.close();
  try { rmSync(prof, { recursive: true, force: true }); } catch {}
}
