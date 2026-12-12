// K1773 s2: the browser worker bench. Serves mk.ps1's -Out with a private Vite dev server, opens wb.html (written
// here) in a headed, off-screen Chrome with a profile of its own (removed after, by exact name) and runs
// wb_worker.ts: bench_w's workload in a module worker, nothing else on the page. Run under scripts/perf_lock.ps1.
//   node wb.mjs <Out> <port> <link A|L> <rounds> <out.txt> [natives] [prof] [v=M,CJ,CW] [spin=N]
//   spin=N:  N more workers spinning on float math through the run (CPU contention without gf)
//   natives: --js-flags=--allow-natives-syntax (V8 optimization status of the hot functions; timings then void)
//   prof:    a CPU profile of the worker (250 us sampling); its self-time top 15 goes to the output
import puppeteer from "puppeteer-core";
import { createServer } from "vite";
import { writeFileSync, rmSync, mkdirSync, appendFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [, , OUT, PORT, LINK, ROUNDS, OUTFILE, ...rest] = process.argv;
const NATIVES = rest.includes("natives");
const PROF = rest.includes("prof");
const V = (rest.find((a) => a.startsWith("v=")) ?? "v=M,CJ,CW").slice(2);
const SPIN = +((rest.find((a) => a.startsWith("spin=")) ?? "spin=0").slice(5));
const here = dirname(fileURLToPath(import.meta.url));
const log = (s) => { console.log(s); appendFileSync(OUTFILE, s + "\n"); };
writeFileSync(OUTFILE, "");
writeFileSync(join(OUT, "wb.html"), `<!doctype html>
<html><head><meta charset="utf-8" /><title>K1773 s2 worker bench</title></head>
<body><p>K1773 s2 worker bench</p><script type="module" src="/wb_main.ts"></script></body></html>
`);
const server = await createServer({
  root: OUT, configFile: false, cacheDir: join(OUT, ".vite-wb"), logLevel: "error",
  server: { port: +PORT, strictPort: true, fs: { allow: [OUT] } },
});
await server.listen();
const prof = join(here, "out", `wbprof_${process.pid}`);
mkdirSync(prof, { recursive: true });
const args = ["--window-position=2200,50", "--window-size=800,600", "--disable-features=CalculateNativeWinOcclusion",
  "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--no-first-run", "--no-default-browser-check"];
if (NATIVES) args.push("--js-flags=--allow-natives-syntax");
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: prof, args, defaultViewport: null });
let code = 0;
try {
  log(`${new Date().toISOString()} chrome ${await browser.version()} link ${LINK} rounds ${ROUNDS} v ${V}${NATIVES ? " natives" : ""}${PROF ? " prof" : ""} spin ${SPIN}`);
  const page = (await browser.pages())[0];
  let wclient = null;
  page.on("workercreated", async (w) => {
    if (!w.url().includes("wb_worker")) return;
    wclient = w.client;
    if (PROF) {
      await wclient.send("Profiler.enable");
      await wclient.send("Profiler.setSamplingInterval", { interval: 250 });
      await wclient.send("Profiler.start");
    }
  });
  page.on("pageerror", (e) => log(`pageerror ${e}`));
  await page.goto(`http://localhost:${PORT}/wb.html?link=${LINK}&rounds=${ROUNDS}&v=${V}&spin=${SPIN}`);
  let seen = 0;
  const t0 = Date.now();
  for (;;) {
    await new Promise((r) => setTimeout(r, 2000));
    const s = await page.evaluate(() => ({ lines: window.__wb.lines, done: window.__wb.done, error: window.__wb.error, result: window.__wb.result }));
    for (; seen < s.lines.length; seen++) log(s.lines[seen]);
    if (s.done) {
      if (s.error) { log(`ERROR ${s.error}`); code = 2; }
      else { log(`opt ${JSON.stringify(s.result.opt)}`); if (s.result.diverge) code = 1; }
      break;
    }
    if (Date.now() - t0 > 15 * 60000) { log("TIMEOUT"); code = 3; break; }
  }
  if (PROF && wclient) {
    const { profile } = await wclient.send("Profiler.stop");
    writeFileSync(OUTFILE.replace(/\.txt$/, "") + ".worker.cpuprofile", JSON.stringify(profile));
    const self = new Map();
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const dt = profile.timeDeltas;
    let total = 0;
    for (let i = 0; i < profile.samples.length; i++) {
      const n = byId.get(profile.samples[i]);
      const cf = n.callFrame;
      const key = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`;
      const d = (dt[i + 1] ?? 0) / 1000;
      self.set(key, (self.get(key) ?? 0) + d);
      total += d;
    }
    const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
    log(`profile: ${total.toFixed(0)} ms sampled`);
    for (const [k, v] of top) log(`  ${(100 * v / total).toFixed(1).padStart(5)} %  ${k}`);
  }
} finally {
  await browser.close().catch(() => {});
  await server.close().catch(() => {});
  rmSync(prof, { recursive: true, force: true });
}
process.exit(code);
