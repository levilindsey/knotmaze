// K1650 s2: why does link A draw ~29 frames a second at rest with fw=0 (the heap series' side finding)? Loads the
// link, waits for asleep and REST_S more, resets the frame loop's flag ledger, waits WIN_S and prints __knotLoop()
// (which flags kept each frame) and __knotPerf()'s asleep/state, plus gf's pass count over the window.
//   node loopwhy.mjs <base> <query> <out.json>      env REST_S (30), WIN_S (10)
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync } from "node:fs";
import { dirname } from "node:path";
const [, , base, query, outFile] = process.argv;
const REST_S = +(process.env.REST_S ?? 30), WIN_S = +(process.env.WIN_S ?? 10);
const profileDir = `${dirname(outFile)}/loop_tmp_${Date.now()}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 1.5 }, protocolTimeout: 300000, args });
const out = { base, query };
try {
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.goto(`${base}/${query}`, { waitUntil: "load" });
  let ok = false;
  for (let i = 0; i < 480 && !ok; i++) { await sleep(500); ok = await page.evaluate(() => { const p = window.__knotPerf?.(1); return !!p && p.state !== "loading" && p.asleep === true; }); }
  out.asleepAt = ok;
  await sleep(REST_S * 1000);
  out.r = await page.evaluate(async (winMs) => {
    const gf0 = globalThis.__knotGf?.stats?.passes ?? null;
    window.__knotLoop({ reset: true });
    let raf = 0; const t0 = performance.now(); const tick = () => { raf++; if (performance.now() - t0 < winMs) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    await new Promise((r) => setTimeout(r, winMs));
    const L = window.__knotLoop(); const P = window.__knotPerf(1);
    const flags = Object.fromEntries(Object.entries(L.flags ?? {}).filter(([, v]) => v.frames || v.pushes));
    return { winMs, probeRaf: raf, frames: L.frames, mode: L.mode, stopped: L.stopped, now: L.now, last: L.last, flags, empty: L.empty, emptyRuns: L.emptyRuns,
      restarts: L.restarts, ambientOnly: L.ambientOnly, observer: L.observer, asleep: P.asleep, state: P.state,
      gfPasses: (globalThis.__knotGf?.stats?.passes ?? 0) - (gf0 ?? 0), gfMode: globalThis.__knotGf?.stats?.mode ?? null };
  }, WIN_S * 1000);
  console.log(JSON.stringify(out.r));
} catch (e) { out.error = String(e); console.log("ERROR", e); }
finally {
  writeFileSync(outFile, JSON.stringify(out, null, 1));
  await browser.close();
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
