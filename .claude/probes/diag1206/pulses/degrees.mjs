// diag1206 E: the walk graph's vertex degrees on a link (which junction sizes exist), and for each degree the
// vertices' BFS distance in runs from the start. node degrees.mjs [query]
import puppeteer from "puppeteer-core";
import { join } from "node:path";
const QUERY = process.argv[2] || "k111&am=instant&fw=0&snd=none&pr=8";
const HOST = process.env.PD_HOST || "http://127.0.0.1:5920";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, "diagpulses-prof-today"),
  args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=1200,800",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.goto(`${HOST}/?${QUERY}`, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.__knotFabric && window.__knotFabric(), { timeout: 120000 });
  const r = await page.evaluate(() => {
    const k = window.__knotFabric();
    const n = k.near(0, 0, 1e6);
    const deg = {};
    const byDeg = {};
    for (const v of n.verts ?? n.vertices ?? []) {
      const d = v.edges.length; deg[d] = (deg[d] || 0) + 1;
      (byDeg[d] ||= []).push(v.id + (v.isEnd ? "(end)" : ""));
    }
    return { keys: Object.keys(n), deg, sample: Object.fromEntries(Object.entries(byDeg).map(([d, l]) => [d, l.slice(0, 12)])) };
  });
  console.log(JSON.stringify(r));
} finally { await browser.close(); }
