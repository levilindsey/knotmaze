// K1643 s5: why did gf not switch? Load a link, collect page errors, print gf's stats after N s.  node gfdiag.mjs <url> [s=90]
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [, , url, sArg] = process.argv;
const browser = await puppeteer.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false,
  userDataDir: join(tmpdir(), `k1643s5-diag-${process.pid}`), args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=520,900", "--disable-gpu-watchdog", "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => { globalThis.__knotHostOpts = { interpolate: false }; });
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 300)));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text().slice(0, 300)); });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  const t0 = Date.now();
  while (Date.now() - t0 < +(sArg ?? 90) * 1000) { if (await page.evaluate(() => (window.__knotGf?.stats.switchedMs ?? -1) >= 0)) break; await new Promise((r) => setTimeout(r, 500)); }
  const st = await page.evaluate(() => { const s = window.__knotGf?.stats ?? {}; return { switchedMs: s.switchedMs, chan: s.chan, chanBuilds: s.chanBuilds, fallback: s.fallback ?? s.why ?? null, misc: Object.fromEntries(Object.entries(s).filter(([k, v]) => !Array.isArray(v) && /compile|rebuild|pass|worker|thread|switch|comp/.test(k))) }; });
  console.log(`after ${((Date.now() - t0) / 1000).toFixed(0)} s:`, JSON.stringify(st));
  for (const e of errs.slice(0, 8)) console.log(e);
} finally { await browser.close(); }
