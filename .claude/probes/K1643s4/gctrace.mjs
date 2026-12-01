// K1643 s5: the V8 GC trace events on main through a 6 s drag (channel on, or "off"): which GC work grows on the
// channel, where gapWindow's Float64Array allocations cost 3.6x more per install (unminified profile).
// One page per run: load, rest, start a trace (v8.gc, v8), a 6 s touch drag, stop; totals per event name on main.
//   node gctrace.mjs <base url> <link> [gfOptsJSON={}]
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [, , base, link, optsArg] = process.argv;
const gfOpts = optsArg === "off" ? { chan: false } : JSON.parse(optsArg ?? "{}");
const profileDir = process.env.PROFILE ?? join(import.meta.dirname, "out", `prof-gct-${process.pid}`);
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=520,900",
    "--disable-gpu-watchdog", ...(process.env.EXTRA_ARGS ? process.env.EXTRA_ARGS.split("|") : []),
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (page, fn, arg, ms = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(50); }
  return false;
};
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = o; }, gfOpts);
  await page.goto(`${base}/?${link}`, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  await waitFor(page, () => (window.__knotGf?.stats.switchedMs ?? -1) >= 0, undefined, 240000);
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) { const p = await page.evaluate(() => window.__knotPerf?.(1)); if (p && p.asleep && p.state !== "loading") break; await sleep(200); }
  await sleep(800);
  const cdp = await page.createCDPSession();
  const events = [];
  cdp.on("Tracing.dataCollected", (e) => { for (const v of e.value) events.push(v); });
  const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["disabled-by-default-v8.gc", "v8", "devtools.timeline"], recordMode: "recordContinuously" }, transferMode: "ReportEvents" });
  const s0 = await page.evaluate(() => ({ b: window.__knotGf.stats.chanBuilds, r: window.__knotGf.stats.rebuilds ?? 0, g: window.__knotGf.stats.gwMs.length }));
  const [x0, y0, x1, y1] = [150, 330, 265, 455];
  await page.touchscreen.touchStart(x0, y0);
  for (let i = 1; i <= 120; i++) { const u = i / 120; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50); }
  await page.touchscreen.touchEnd();
  const s1 = await page.evaluate(() => ({ b: window.__knotGf.stats.chanBuilds, r: window.__knotGf.stats.rebuilds ?? 0, g: window.__knotGf.stats.gwMs.length, chan: window.__knotGf.stats.chan }));
  await cdp.send("Tracing.end");
  await done;
  // the renderer's main thread: the thread with the most devtools.timeline RunTask-like events named FunctionCall
  const byThread = new Map();
  for (const e of events) if (e.name === "FunctionCall") byThread.set(`${e.pid}:${e.tid}`, (byThread.get(`${e.pid}:${e.tid}`) ?? 0) + 1);
  const main = [...byThread].sort((a, b) => b[1] - a[1])[0]?.[0];
  const tot = new Map();
  for (const e of events) {
    if (`${e.pid}:${e.tid}` !== main || e.ph !== "X" || !/gc|GC|Mark|Scaveng|Sweep|External|Minor|Major|Heap/i.test(e.name)) continue;
    const k = e.name + (e.args?.data?.type ? `(${e.args.data.type})` : "") + (e.args?.reason ? `[${e.args.reason}]` : "");
    const v = tot.get(k) ?? { n: 0, ms: 0 }; v.n++; v.ms += (e.dur ?? 0) / 1000; tot.set(k, v);
  }
  console.log(`chan ${s1.chan}; installs ${s1.g - s0.g}; channel builds ${s1.b - s0.b}; events ${events.length}`);
  for (const [k, v] of [...tot].sort((a, b) => b[1].ms - a[1].ms).slice(0, 25)) console.log(String(v.ms.toFixed(1)).padStart(8), String(v.n).padStart(6), k);
} finally {
  await browser.close();
}