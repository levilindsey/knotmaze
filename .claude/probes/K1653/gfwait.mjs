// K1653 s1: why a load does not reach gf's first composite. Polls state, gf stats, lean skips, updates, page errors.
//   node gfwait.mjs <base> <profileDir> <query> [seconds=150]
import puppeteer from "puppeteer-core";
const [, , base, profileDir, query, secs] = process.argv;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: false,
  userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    "--window-size=1660,1060", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message.slice(0, 400)));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(`[${m.type()}] ${m.text().slice(0, 200)}`); });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${base}/?${query}&phw=0&snd=none&prp=off`, { waitUntil: "load", timeout: 300000 });
  await page.bringToFront();
  const t0 = Date.now();
  while (Date.now() - t0 < (+secs || 150) * 1000) {
    await new Promise((r) => setTimeout(r, 10000));
    const s = await page.evaluate(() => {
      const g = globalThis.__knotGf?.stats;
      const R = window.__knotRenderer?.();
      return JSON.stringify({ st: window.__knotPerf?.()?.state, sw: g?.switchedMs, comp: g?.composites, passes: g?.passes,
        cw: g?.compileWorker, fb: g?.fallback, lean: R?.lean, skips: R?.leanSkips, upd: R?.updateCount, fr: window.__knotLoop?.().frames });
    });
    console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s ${s}`);
    if (/"comp":[1-9]/.test(s)) break;
  }
  console.log(`errors ${errs.length}: ${errs.slice(0, 4).join(" || ")}`);
} finally {
  await browser.close();
}
