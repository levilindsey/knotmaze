// K1456 S21 step 1: the GPU process's real compile parallelism, in a bare page. One fresh Chrome (fresh profile)
// per config; each config issues its programs together (compile vs, compile fs, link, no status read; then
// KHR_parallel_shader_compile enabled, as the compile worker does) and polls COMPLETION_STATUS_KHR on each
// program and its fragment shader every 10 ms. Every program is salted (comment + #define), so nothing hits a
// cache. cpu21.ps1 samples the Chrome's processes (and the GPU process's threads) meanwhile.
//   node par21.mjs <srcDir> <outJsonl> <config>[,<config>...] [ctx=sep|one]
// config: a list of program letters, e.g. B, BB, BBB, BBBBBB, ABC, A, C (A/B/C = lookrev_a/b/c.frag in srcDir).
import puppeteer from "puppeteer-core";
import { readFileSync, appendFileSync, mkdtempSync, rmSync, writeFileSync, existsSync, readFileSync as rf } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const [, , srcDir, outPath, confS, ctxMode = "sep"] = process.argv;
const vs = readFileSync(join(srcDir, "vs.glsl"), "utf8");
const FS = { A: readFileSync(join(srcDir, "lookrev_a.frag"), "utf8"), B: readFileSync(join(srcDir, "lookrev_b.frag"), "utf8"), C: readFileSync(join(srcDir, "lookrev_c.frag"), "utf8"),
  T: "#version 300 es\nprecision highp float;\nout vec4 o;\nvoid main() { o = vec4(1.0); }\n" };
for (const conf of confS.split(",")) {
  const prof = mkdtempSync(join(tmpdir(), "k1456s21-par-"));
  const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
    protocolTimeout: 900000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=800,600",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
  const cpuCsv = join(dirname(outPath), `cpu-${conf}-${ctxMode}-${Date.now()}.csv`);
  const stop = cpuCsv + ".stop";
  const smp = spawn("pwsh", ["-NoProfile", "-File", join(here, "cpu21.ps1"), "-BrowserPid", String(b.process().pid), "-Out", cpuCsv, "-Stop", stop, "-Ms", "200"], { stdio: "ignore" });
  try {
    const p = await b.newPage();
    await p.goto("about:blank");
    // env AFFINITY=<hex mask>: pin this browser's GPU process to those logical processors (0x555555 = one per core)
    if (process.env.AFFINITY) {
      const { spawnSync } = await import("node:child_process");
      const ps = `$g = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.ParentProcessId -eq ${b.process().pid} -and $_.CommandLine -match '--type=gpu-process' } | Select-Object -First 1; (Get-Process -Id $g.ProcessId).ProcessorAffinity = [IntPtr]${process.env.AFFINITY}; "gpu $($g.ProcessId) affinity $((Get-Process -Id $g.ProcessId).ProcessorAffinity)"`;
      console.error(spawnSync("pwsh", ["-NoProfile", "-Command", ps], { encoding: "utf8" }).stdout.trim());
    }
    await new Promise((r) => setTimeout(r, 2500)); // sampler warm, Chrome settled
    const specs = [...conf].map((L, k) => {
      const salt = `// s21 salt ${conf} ${k} ${Date.now()} ${Math.random()}\n#define S21_SALT_${Math.floor(Math.random() * 1e9)} 1\n`;
      return { L, fs: FS[L].replace(/^(#version 300 es\r?\n)/, `$1${salt}`) };
    });
    const t0Epoch = Date.now();
    const res = await p.evaluate(async (vs, specs, one) => {
      const KHR = 0x91b1;
      const mkCtx = () => { const cv = document.createElement("canvas"); cv.width = 8; cv.height = 8; return cv.getContext("webgl2"); };
      const shared = one ? mkCtx() : null;
      const T0 = performance.now();
      const jobs = specs.map((s) => {
        const gl = shared ?? mkCtx();
        const ti = performance.now();
        const mk = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
        const v = mk(gl.VERTEX_SHADER, vs); const f = mk(gl.FRAGMENT_SHADER, s.fs);
        const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
        return { L: s.L, gl, v, f, pr, issue: ti - T0, issued: performance.now() - T0, fsDone: -1, done: -1 };
      });
      for (const j of jobs) j.gl.getExtension("KHR_parallel_shader_compile");
      const tEn = performance.now() - T0;
      for (;;) {
        let left = 0;
        for (const j of jobs) {
          if (j.done >= 0) continue;
          if (j.fsDone < 0 && j.gl.getShaderParameter(j.f, KHR)) j.fsDone = performance.now() - T0;
          if (j.gl.getProgramParameter(j.pr, KHR)) { j.done = performance.now() - T0; if (j.fsDone < 0) j.fsDone = j.done; } else left++;
        }
        if (!left) break;
        await new Promise((r) => setTimeout(r, 10));
      }
      return { tEn, jobs: jobs.map((j) => ({ L: j.L, issue: Math.round(j.issue), issued: Math.round(j.issued), fsDone: Math.round(j.fsDone), done: Math.round(j.done),
        ok: !!j.gl.getProgramParameter(j.pr, j.gl.LINK_STATUS) })) };
    }, vs, specs, ctxMode === "one");
    const row = { conf, ctx: ctxMode, t0Epoch, cpuCsv, ...res };
    appendFileSync(outPath, JSON.stringify(row) + "\n");
    console.log(`${conf} ${ctxMode}: ` + res.jobs.map((j) => `${j.L} fs ${j.fsDone} done ${j.done}${j.ok ? "" : " FAIL"}`).join(" | "));
  } finally {
    writeFileSync(stop, "1");
    await new Promise((r) => smp.on("exit", r));
    await b.close();
    try { rmSync(prof, { recursive: true, force: true }); } catch {}
    try { rmSync(stop); } catch {}
  }
}
