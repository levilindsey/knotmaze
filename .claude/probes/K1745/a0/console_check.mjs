// K1745 a0: load links exactly as written (no probe keys) and report console errors, page errors, the stamp and
// whether the page left "loading". node console_check.mjs <profileDir> <url>...
import puppeteer from "puppeteer-core";
const [, , profileDir, ...urls] = process.argv;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  for (const url of urls) {
    const page = await browser.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(`pageerror ${e.message.slice(0, 200)}`));
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warn") errs.push(`${m.type()} ${m.text().slice(0, 200)}`); });
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: "load", timeout: 300000 });
    await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 300000, polling: 300 });
    await new Promise((r) => setTimeout(r, 5000));
    const info = await page.evaluate(() => ({
      state: window.__knotPerf?.()?.state,
      stamp: ([...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? "").slice(0, 40),
      search: location.search,
    }));
    console.log(`URL ${url.replace(/^http:\/\/localhost:\d+/, "")} state ${info.state} stamp ${info.stamp} now ${info.search} errors ${errs.length}`);
    for (const e of errs) console.log(`  ${e}`);
    await page.close();
  }
} finally { await browser.close(); }
