// K1604 s12: what holds a stalled load's frames. Loads <url> on the kept profile <prof>, waits WAIT s (4), traces TR s
// (8) with GPU categories, and prints the longest complete events by process/thread, plus rAF callbacks seen in a
// 3 s in-page window. Run under the perf lock.   node trace12.mjs <prof> <out.json> <url>
import puppeteer from "puppeteer-core";
import { writeFileSync, readFileSync } from "node:fs";
const [, , prof, outFile, url] = process.argv;
const WAIT = +(process.env.WAIT ?? 4), TR = +(process.env.TR ?? 8);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  await sleep(WAIT * 1000);
  const raf = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => res(n), 3200); }));
  const tf = outFile.replace(/\.json$/, "_trace.json");
  await page.tracing.start({ path: tf, categories: ["gpu", "gpu.angle", "toplevel", "viz", "cc", "disabled-by-default-gpu.service", "disabled-by-default-gpu.decoder", "__metadata"] });
  await sleep(TR * 1000);
  await page.tracing.stop();
  const ev = JSON.parse(readFileSync(tf, "utf8")).traceEvents ?? [];
  const names = new Map(); const pn = new Map();
  for (const e of ev) { if (e.ph === "M" && e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args.name); if (e.ph === "M" && e.name === "process_name") pn.set(e.pid, e.args.name); }
  const X = ev.filter((e) => e.ph === "X" && e.dur > 200000).sort((a, b) => b.dur - a.dur).slice(0, 25)
    .map((e) => `${(e.dur / 1000).toFixed(0)}ms ${pn.get(e.pid) ?? e.pid}/${names.get(`${e.pid}:${e.tid}`) ?? e.tid} ${e.name}`);
  const s = await page.evaluate(() => { const s = globalThis.__knotGf?.stats; return s ? [s.compileIssued, s.compileReady, s.compileWorker, s.compileWarmed, s.passes] : null; });
  writeFileSync(outFile, JSON.stringify({ raf, s, X }, null, 1));
  console.log(JSON.stringify({ raf, s }));
  for (const x of X) console.log(x);
} finally { await browser.close(); }
