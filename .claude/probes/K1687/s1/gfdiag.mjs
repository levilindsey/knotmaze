// K1687 s1: why a timing load never reaches gf's first pass. Prints __knotGf's stats, the perf state and context
// losses every 10 s.   node gfdiag.mjs <profileDir> <url> [seconds=120]
import puppeteer from "puppeteer-core";
const [, , profileDir, url, secArg] = process.argv;
const exe = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await puppeteer.launch({
  executablePath: exe, headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
    window.__knotLoopMode = "continuous"; window.__lost = 0;
    addEventListener("webglcontextlost", () => { window.__lost++; }, true);
  });
  page.on("pageerror", (e) => console.log("pageerror", String(e).slice(0, 200)));
  await page.goto(url, { waitUntil: "load", timeout: 600000 });
  await page.bringToFront();
  for (let t = 0; t < +(secArg ?? 120); t += 10) {
    await new Promise((r) => setTimeout(r, 10000));
    const s = await page.evaluate(() => {
      const g = globalThis.__knotGf; const p = window.__knotPerf ? window.__knotPerf() : null;
      return JSON.stringify({ gf: !!g, keys: g ? Object.keys(g).slice(0, 20) : null, stats: g?.stats ? Object.fromEntries(Object.entries(g.stats).filter(([, v]) => typeof v !== "object").slice(0, 16)) : null,
        state: p?.state, asleep: p?.asleep, lost: window.__lost, rp: window.__knotParams ? window.__knotParams().renderPath ?? null : null });
    }).catch((e) => "eval failed " + e);
    console.log(t + 10, s.slice(0, 600));
    if (s.includes('"passes":') && !s.includes('"passes":0')) break;
  }
} finally { await browser.close(); }
