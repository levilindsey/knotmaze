// K1805 s11b (exp11b.mjs): one Chrome launch (the kit's flags) on <profile>, opening exp11b.html with each query in
// turn (a new tab each, the previous closed), printing each page's window.__r as one json line.
//   node exp11b.mjs <base url of exp11b.html> <profile> <query>[|<query>...]
import puppeteer from "puppeteer-core";

const [, , base, prof, qs] = process.argv;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=900,600",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  await new Promise((r) => setTimeout(r, 3000));
  for (const q of qs.split("|")) {
    const p = await b.newPage();
    await p.goto(`${base}?${q}`);
    await p.waitForFunction(() => window.__r, { timeout: 120000, polling: 100 });
    const r = await p.evaluate(() => window.__r);
    console.log(JSON.stringify({ q, ...r }));
    await p.close();
    await new Promise((r) => setTimeout(r, 1000));
  }
} finally { await b.close(); }
