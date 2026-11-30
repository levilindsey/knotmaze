// K1643 s1: warm one Chrome profile for rp=gf (not a measurement): open each link in its own window of one
// Chrome and wait until every page's gf has switched in (or the cap), so later runs on the profile are warm.
//   node warmup.mjs <profileDir> <capS> <url> [<url>...]
import puppeteer from "puppeteer-core";
const [, , profileDir, capS, ...urls] = process.argv;
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(1) + "s";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 1.5 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
const pages = [];
const first = (await browser.pages())[0];
for (let i = 0; i < urls.length; i++) {
  let p;
  if (i === 0) p = first;
  else { const s = await browser.target().createCDPSession(); const { targetId } = await s.send("Target.createTarget", { url: "about:blank", newWindow: true }); const t = await browser.waitForTarget((t) => t._targetId === targetId || t.targetId?.() === targetId); p = await t.page(); }
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.5 });
  p.goto(urls[i], { waitUntil: "load", timeout: 900000 }).catch((e) => console.log("goto", i, String(e).slice(0, 120)));
  pages.push(p);
}
const st = (p) => p.evaluate(() => { const s = globalThis.__knotGf?.stats; return s ? { cw: s.compileWorker, ready: s.compileReady, sw: s.switchedMs, passes: s.passes, fb: s.fallback } : null; }).catch(() => null);
let last = 0;
while (Date.now() - T0 < +capS * 1000) {
  const ss = await Promise.all(pages.map(st));
  const done = ss.every((s) => s && s.sw > 0);
  if (done || Date.now() - last > 15000) { console.log(T(), JSON.stringify(ss)); last = Date.now(); }
  if (done) break;
  await new Promise((r) => setTimeout(r, 2000));
}
await new Promise((r) => setTimeout(r, 3000)); // let the cache write land
await browser.close();
console.log(T(), "closed");
