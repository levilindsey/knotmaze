// K1688 s1: does a build's gf compile and draw? Loads one url in a headed, off-screen Chrome on <profileDir> (which it
// warms), and ends at the first of: gf's first pass with a composite (exit 0), a "gf: failed" console line (exit 2,
// the line printed), a lost context, or the timeout (exit 3). run18 runs it before any capture, so a shader that does
// not compile stops the run in minutes instead of after every capture's 480 s wait.
//   node glchk.mjs <profileDir> <url> [timeoutS=420]
import puppeteer from "puppeteer-core";
const [, , profileDir, url, tArg] = process.argv;
const T = +(tArg ?? 420) * 1000;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
let code = 3; const t0 = Date.now();
try {
  const page = await browser.newPage();
  let failed = null;
  page.on("console", (m) => { const s = m.text(); if (/gf: failed|shader compile error/.test(s) && !failed) failed = s; });
  await page.evaluateOnNewDocument(() => {
    try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
    window.__lost = 0; addEventListener("webglcontextlost", () => { window.__lost++; }, true);
  });
  await page.goto(url, { waitUntil: "load", timeout: 600000 });
  while (Date.now() - t0 < T) {
    if (failed) { console.log("GLCHK FAIL", failed.slice(0, 1500)); code = 2; break; }
    const s = await page.evaluate(() => ({ p: globalThis.__knotGf?.stats?.passes ?? 0, c: globalThis.__knotGf?.stats?.composites ?? 0, lost: window.__lost })).catch(() => null);
    if (s && s.lost) { console.log("GLCHK LOST", JSON.stringify(s)); code = 4; break; }
    if (s && s.p > 0 && s.c > 0) { console.log("GLCHK OK", Math.round((Date.now() - t0) / 1000) + "s", JSON.stringify(s)); code = 0; break; }
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (code === 3) console.log("GLCHK TIMEOUT", Math.round((Date.now() - t0) / 1000) + "s");
} finally { await browser.close(); }
process.exit(code);
