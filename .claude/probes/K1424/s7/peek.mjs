// K1424 s7: why a page never reaches its first gf pass - load <url> in a fresh profile, print gf stats every 5 s
// for <secs>, then a screenshot.   node peek.mjs <url> <out.png> [secs=40]
import puppeteer from "puppeteer-core";
import { join } from "node:path";
import { rmSync } from "node:fs";
const [, , url, outPng, secsArg] = process.argv;
const secs = Number(secsArg ?? 40);
const prof = join(process.env.TEMP, `k1424s7-prof-peek-${process.pid}`);
const browser = await puppeteer.launch({
  protocolTimeout: 120000, executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false,
  userDataDir: prof,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1240,960",
    "--disable-gpu-watchdog", "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warn") console.log(m.type(), m.text().slice(0, 200)); });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  for (let t = 0; t < secs; t += 5) {
    await new Promise((r) => setTimeout(r, 5000));
    const s = await page.evaluate(() => { const g = globalThis.__knotGf; const st = g?.stats;
      return JSON.stringify({ gf: !!g, passes: st?.passes, fallback: st?.fallback, rebuilds: st?.rebuilds, stale: st?.stale, href: location.search.slice(0, 60) }); }).catch((e) => "eval " + e.message);
    console.log(t + 5, s);
  }
  await page.screenshot({ path: outPng });
} finally {
  await browser.close();
  rmSync(prof, { recursive: true, force: true });
}
