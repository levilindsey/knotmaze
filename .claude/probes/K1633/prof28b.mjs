// K1633 28B: one rest-state build round trip on A_4 (gwms12.mjs's stand, all of __knotGf.stats).
// gwMs (main gap+inherit), tablesMs/keysMs/workMs (worker; pooled: rows ride in keysMs), gatherMs/mainMs
// (main per build), packMs/uploadMs (install), latencyMs (post to reply). n of gwMs over SEC = builds.
//   node prof28b.mjs <profileDir> <out.json> <url>   env SEC (default 30)
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , profileDir, outFile, url] = process.argv;
const SEC = +(process.env.SEC ?? 30);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  let lost = 0;
  await page.exposeFunction("__k28lost", () => { lost++; });
  await page.evaluateOnNewDocument(() => { addEventListener("webglcontextlost", () => window.__k28lost(), true); });
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  const keys = ["gwMs", "tablesMs", "keysMs", "exportMs", "workMs", "latencyMs", "gatherMs", "mainMs", "packMs", "uploadMs", "lkMs", "lkPosMs", "lkUpMs", "ptMs", "dynMs", "rtMs", "rvMs", "showMs"];
  const n0 = await page.evaluate((keys) => { const st = globalThis.__knotGf.stats; const o = {}; for (const k of keys) o[k] = (st[k] ?? []).length; return o; }, keys);
  await sleep(SEC * 1000);
  const r = await page.evaluate((n0, keys) => {
    const st = globalThis.__knotGf.stats; const p = window.__knotPerf ? window.__knotPerf() : null;
    const s = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); const q = (f) => +b[Math.min(b.length - 1, Math.floor(f * b.length))].toFixed(2); return { n: b.length, p50: q(0.5), p90: q(0.9), max: +b[b.length - 1].toFixed(2) }; };
    const o = { stamp: (document.body?.innerText ?? "").match(/P4 v\S+ \S+/)?.[0] ?? null, inhRows: st.inhRows ?? null, passes: st.passes, rebuilds: st.rebuilds,
      workerBuilds: st.workerBuilds, threadBuilds: st.threadBuilds, superseded: st.superseded, pool: st.pool,
      compileIssued: st.compileIssued, compileReady: st.compileReady, compileWarmed: st.compileWarmed, switchedMs: st.switchedMs,
      fallback: st.fallback, perf: p ? { state: p.state, asleep: p.asleep } : null };
    for (const k of keys) o[k] = s((st[k] ?? []).slice(n0[k] ?? 0));
    return o;
  }, n0, keys);
  r.contextLost = lost; r.url = url; r.SEC = SEC;
  writeFileSync(outFile, JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r));
} finally { await browser.close(); }
