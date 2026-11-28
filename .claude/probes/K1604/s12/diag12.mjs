// K1604 s12: why a load's main stops issuing programs. Loads <url> on the kept profile <prof> for SEC s (40) and
// every 2 s records gf's compile counters, passes, builds installed (gwMs count), the inherited rows' source, the
// build worker's state, and the physics' asleep flag; plus console errors and page errors. Run under the perf lock.
//   node diag12.mjs <prof> <out.json> <url>
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , prof, outFile, url] = process.argv;
const SEC = +(process.env.SEC ?? 40);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const errs = [];
try {
  const page = await browser.newPage();
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(`${m.type()}: ${m.text()}`.slice(0, 400)); });
  page.on("pageerror", (e) => errs.push(`pageerror: ${String(e)}`.slice(0, 400)));
  page.on("workercreated", (w) => errs.push(`worker ${w.url().slice(-60)}`));
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  const tl = []; const t0 = Date.now();
  while (Date.now() - t0 < SEC * 1000) {
    await sleep(2000);
    tl.push([Math.round((Date.now() - t0) / 100) / 10, await page.evaluate(() => {
      const s = globalThis.__knotGf?.stats; const p = globalThis.__knotPerf?.();
      if (!s) return null;
      return { i: s.compileIssued, r: s.compileReady, cw: s.compileWorker, w: s.compileWarmed, passes: s.passes, gw: s.gwMs?.length, inh: s.inhRows,
        worker: s.worker, inst: s.installs ?? s.builds ?? null, fb: s.fallback, asleep: p?.asleep, state: p?.state,
        posts: s.postDepth?.length, wb: s.workerBuilds, tb: s.threadBuilds, reb: s.rebuilds, sup: s.superseded,
        loop: (() => { const L = globalThis.__knotLoop?.(); return L ? { mode: L.mode, stopped: L.stopped, frames: L.frames, now: L.now, last: L.last, halted: L.halted } : null; })() };
    })]);
  }
  const keys = await page.evaluate(() => { const s = globalThis.__knotGf?.stats; return s ? Object.entries(s).filter(([, v]) => typeof v !== "object").map(([k, v]) => `${k}=${String(v).slice(0, 40)}`).join(" ") : ""; });
  writeFileSync(outFile, JSON.stringify({ tl, errs, keys }, null, 1));
  console.log(JSON.stringify({ first: tl[0], last: tl[tl.length - 1], errs: errs.slice(0, 12) }));
  console.log(keys.slice(0, 1500));
} finally { await browser.close(); }
