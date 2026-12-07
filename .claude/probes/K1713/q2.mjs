// K1713 s1: builds and gf pass time at rest. Loads one link on a port, waits for gf's first passes, then reads
// __knotGf's table-build count, pass count and GPU pass ms at three times 15 s apart. Usage: node q2.mjs <port> "<query>"
import puppeteer from "puppeteer-core";
import { join } from "node:path";
const [port, query] = process.argv.slice(2);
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
  while (Date.now() - t0 < 240000) { if ((await page.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0)) > 0) break; await sleep(1000); }
  const read = () => page.evaluate(() => {
    const G = globalThis.__knotGf, st = G?.stats ?? {};
    const sum = (a) => { if (!Array.isArray(a)) return a; const s = [...a].filter((x) => typeof x === "number").sort((x, y) => x - y); return { n: s.length, med: s.length ? +s[s.length >> 1].toFixed(2) : null, last: a.slice(-8).map((x) => typeof x === "number" ? +x.toFixed(2) : x) }; };
    return { t: +(performance.now() / 1000).toFixed(1), builds: (st.tablesMs ?? []).length, passes: st.passes, gpuMs: sum(G?.gpuMs), timed: G?.timed, asleep: window.__knotPerf?.()?.asleep };
  });
  const out = [];
  for (let i = 0; i < 3; i++) { await sleep(15000); out.push(await read()); }
  console.log(JSON.stringify(out));
} finally { await browser.close(); }
