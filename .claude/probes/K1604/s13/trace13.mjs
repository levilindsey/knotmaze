// K1604 s13: which code holds the GPU process during the port's 31 s stall. Loads <url> on the kept profile <prof>
// with a Chrome trace from before navigation (gpu, gpu.angle, decoder and service categories) for SEC s (40), then
// prints every complete event over MINMS (200) ms by thread, and the events nested inside the longest one on its
// thread. The trace file goes to <out>.trace.json (untracked output). Run under the perf lock.
//   node trace13.mjs <prof> <out.json> <url>
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync } from "node:fs";
const [, , prof, outFile, url] = process.argv;
const SEC = +(process.env.SEC ?? 40); const MINMS = +(process.env.MINMS ?? 200);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const tf = outFile.replace(/\.json$/, "") + ".trace.json"; const res = {};
try {
  const page = await browser.newPage();
  await page.tracing.start({ path: tf, categories: ["gpu", "gpu.angle", "toplevel", "disabled-by-default-gpu.service", "disabled-by-default-gpu.decoder", "disabled-by-default-gpu.angle", "__metadata"] });
  page.goto(url, { waitUntil: "load", timeout: 300000 }).catch(() => {});
  await sleep(SEC * 1000);
  await page.tracing.stop();
} finally {
  await Promise.race([browser.close(), sleep(15000)]); try { browser.process()?.kill("SIGKILL"); } catch {}
}
const t = JSON.parse(readFileSync(tf, "utf8")); const ev = t.traceEvents ?? t; const th = {};
for (const e of ev) if (e.ph === "M" && e.name === "thread_name") th[`${e.pid}:${e.tid}`] = e.args.name;
const X = ev.filter((e) => e.ph === "X" && e.dur);
const long = X.filter((e) => e.dur > MINMS * 1000).sort((a, b) => b.dur - a.dur);
res.long = long.slice(0, 40).map((e) => `${(e.dur / 1000).toFixed(0)}ms ${th[`${e.pid}:${e.tid}`]} ${e.cat}:${e.name}`);
if (long.length) {
  const L = long.filter((e) => /CrGpuMain/.test(th[`${e.pid}:${e.tid}`] ?? ""))[0] ?? long[0];
  res.inside = X.filter((e) => e.pid === L.pid && e.tid === L.tid && e.ts >= L.ts && e.ts + e.dur <= L.ts + L.dur && e !== L && e.dur > 1000)
    .sort((a, b) => b.dur - a.dur).slice(0, 30).map((e) => `${(e.dur / 1000).toFixed(1)}ms ${e.cat}:${e.name} ${JSON.stringify(e.args ?? {}).slice(0, 120)}`);
  res.top = `${(L.dur / 1000).toFixed(0)}ms ${th[`${L.pid}:${L.tid}`]} ${L.cat}:${L.name} ${JSON.stringify(L.args ?? {}).slice(0, 200)}`;
}
writeFileSync(outFile, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
