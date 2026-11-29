import puppeteer from "puppeteer-core";
const [prof, url] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 900000, args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=1660,1060", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("pageerror", String(e).slice(0, 300)));
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("console." + m.type(), m.text().slice(0, 300)); });
await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.5 });
await page.goto(url, { waitUntil: "load", timeout: 900000 });
await new Promise((r) => setTimeout(r, 20000));
const s = await page.evaluate(() => {
    const g = globalThis.__knotGf?.stats;
    return { perf: window.__knotPerf?.()?.state, gf: g ? { passes: g.passes, composites: g.composites, switchedMs: g.switchedMs, gwMs: g.gwMs } : null, href: location.href.slice(0, 120) };
});
console.log(JSON.stringify(s));
await browser.close();
