// K1713 s1 follow-up: what the border look's extra bakes cost. Loads one link on a port, waits for gf's first
// pass, then samples once a second for SECS s: table builds, FX bakes (stats.fxMs), fillet rebuilds inside them
// (stats.jnMs), lit pulses, asleep; ends with each ring's median and sum. Usage: node q3.mjs <port> "<query>"
import puppeteer from "puppeteer-core";
import { join } from "node:path";
const [port, query] = process.argv.slice(2);
const SECS = +(process.env.SECS ?? 45);
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: join(process.env.TEMP, "k1713-prof-q"),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await page.goto(`http://localhost:${port}/?${query}&phw=0&snd=none&prp=off`, { waitUntil: "load", timeout: 300000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) { if ((await page.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0)) > 0) break; await sleep(250); }
  const rows = [];
  for (let i = 0; i < SECS; i++) {
    rows.push(await page.evaluate(() => {
      const st = globalThis.__knotGf?.stats ?? {};
      const pp = globalThis.__knotRenderer?.()?.paintState?.paintPulses?.length ?? -1;
      return [+(performance.now() / 1000).toFixed(1), (st.tablesMs ?? []).length, st.fxMs?.length ?? -1, st.jnMs?.length ?? -1, pp, window.__knotPerf?.()?.asleep ? 1 : 0];
    }));
    await sleep(1000);
  }
  const fin = await page.evaluate(() => {
    const st = globalThis.__knotGf?.stats ?? {};
    const sum = (a) => { const s = [...(a ?? [])].filter((x) => typeof x === "number" && x === x).sort((x, y) => x - y); return { n: s.length, med: s.length ? +s[s.length >> 1].toFixed(2) : null, p90: s.length ? +s[Math.floor(s.length * 0.9)].toFixed(2) : null, tot: +s.reduce((p, x) => p + x, 0).toFixed(0) }; };
    return { tables: sum(st.tablesMs), fx: sum(st.fxMs), jn: sum(st.jnMs), gpu: sum(globalThis.__knotGf?.gpuMs) };
  });
  console.log("t builds fx jn pulses asleep");
  for (const r of rows) console.log(r.join(" "));
  console.log(JSON.stringify(fin));
} finally { await browser.close(); }
