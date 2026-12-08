// K1456 S1c: compile check (no timing, no lock needed): load each build under rp=gf in the given profile (the pt.mjs
// profile, so its later timed loads find the programs cached), wait for a gf pass or an error, print the stamp.
//   node cc.mjs <profileDir> tag=base ...
import puppeteer from "puppeteer-core";
const [, , profileDir, ...builds] = process.argv;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  for (const s of builds) {
    const i = s.indexOf("="); const tag = s.slice(0, i), base = s.slice(i + 1);
    const page = await browser.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(e.message.slice(0, 300)));
    page.on("console", (m) => { const t = m.text(); if (/error|fail|fallback|compile/i.test(t)) errs.push(t.slice(0, 300)); });
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
    const t0 = Date.now();
    await page.goto(`${base}/?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&tlk=fill&prp=off&phw=0&fw=0&bg=none&snd=none&rp=gf&gfh=1`, { waitUntil: "load", timeout: 900000 });
    const ok = await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 240000, polling: 500 }).then(() => true, () => false);
    const st = await page.evaluate(() => ({ passes: globalThis.__knotGf?.stats?.passes, stamp: ([...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? "").slice(0, 50) }));
    console.log(`${tag}: ${ok ? "gf passes" : "NO gf pass"} ${JSON.stringify(st)} in ${((Date.now() - t0) / 1000).toFixed(0)} s; errors ${errs.length ? errs.join(" | ") : "none"}`);
    await page.close();
  }
} finally { await browser.close(); }
