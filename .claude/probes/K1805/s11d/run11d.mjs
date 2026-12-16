// K1805 s11d (run11d.mjs, from s11c exp11c.mjs): one Chrome launch (the kit's flags plus env XARGS, '|'-separated) on
// <profile>, opening <page> with each query in turn (a new tab each), printing each page's window.__r as one json
// line. Every console message (Dawn's dump_shaders output arrives this way) is appended to env CONSOLE if set.
//   node run11d.mjs <page url> <profile> <query>[|<query>...]
import puppeteer from "puppeteer-core";
import { appendFileSync } from "node:fs";

const [, , base, prof, qs] = process.argv;
const xargs = (process.env.XARGS ?? "").split("|").filter(Boolean);
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=900,600",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", ...xargs],
});
try {
  await new Promise((r) => setTimeout(r, 3000));
  let nmsg = 0;
  for (const q of qs.split("|")) {
    const p = await b.newPage();
    p.on("console", (m) => { nmsg++; if (process.env.CONSOLE) appendFileSync(process.env.CONSOLE, `\n===== [${q}] ${m.type()} #${nmsg}\n${m.text()}\n`); });
    await p.goto(`${base}?${q}`);
    await p.waitForFunction(() => window.__r, { timeout: 300000, polling: 100 });
    const r = await p.evaluate(() => window.__r);
    console.log(JSON.stringify({ q, xargs, msgs: nmsg, ...r }));
    await new Promise((r) => setTimeout(r, 1500));
    await p.close();
    await new Promise((r) => setTimeout(r, 1000));
  }
} finally { await b.close(); }
