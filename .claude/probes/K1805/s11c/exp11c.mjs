// K1805 s11c (exp11c.mjs, from s11b exp11b.mjs): one Chrome launch (the kit's flags plus env XARGS, '|'-separated) on
// <profile>, opening exp11c.html with each query in turn (a new tab each, the previous closed), printing each page's
// window.__r as one json line. A query "gpu" instead saves chrome://gpu's text to env GPUTXT and prints its Dawn lines.
//   node exp11c.mjs <base url of exp11c.html> <profile> <query>[|<query>...]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , base, prof, qs] = process.argv;
const xargs = (process.env.XARGS ?? "").split("|").filter(Boolean);
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=900,600",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", ...xargs],
});
try {
  await new Promise((r) => setTimeout(r, 3000));
  for (const q of qs.split("|")) {
    const p = await b.newPage();
    if (q === "gpu") {
      await p.goto("chrome://gpu");
      await new Promise((r) => setTimeout(r, 4000));
      const txt = await p.evaluate(() => {
        // chrome://gpu renders into shadow roots: walk them
        const out = [];
        const walk = (n) => { if (n.shadowRoot) walk(n.shadowRoot); for (const c of n.childNodes ?? []) { if (c.nodeType === 3) out.push(c.textContent); else walk(c); } if (n.tagName === "TR" || n.tagName === "LI" || n.tagName === "DIV" || n.tagName === "H3") out.push("\n"); };
        walk(document.body);
        return out.join("").replace(/\n\s*\n+/g, "\n");
      });
      if (process.env.GPUTXT) writeFileSync(process.env.GPUTXT, txt);
      console.log(JSON.stringify({ q, chars: txt.length, dawn: txt.split("\n").filter((l) => /dawn|toggle|dxc|blob|cache|D3D12/i.test(l)).slice(0, 60) }));
    } else {
      await p.goto(`${base}?${q}`);
      await p.waitForFunction(() => window.__r, { timeout: 300000, polling: 100 });
      const r = await p.evaluate(() => window.__r);
      console.log(JSON.stringify({ q, xargs, ...r }));
    }
    await p.close();
    await new Promise((r) => setTimeout(r, 1000));
  }
} finally { await b.close(); }
