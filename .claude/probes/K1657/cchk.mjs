// K1657 s2: compile check for a look-program patch (cap40pin's PATCH hook): load the page, wait for a patched look
// shader to compile, print every compile / link error and whether a patched program linked.
//   node cchk.mjs <profileDir> <url> <patch.json>
import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
const [, , profileDir, url, patchFile] = process.argv;
const PT = JSON.parse(readFileSync(patchFile, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 800, height: 600, deviceScaleFactor: 1 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--disable-gpu-watchdog"],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument((PT) => {
    window.__ck = { hits: 0, errs: [], linked: 0, linkErr: [] };
    const P = WebGL2RenderingContext.prototype; const ss = P.shaderSource; const cs = P.compileShader; const lp = P.linkProgram;
    const patched = new WeakSet();
    P.shaderSource = function (sh, src) { if (src.includes("lkGap")) { for (const [a, b] of PT) { const n = src.split(a).length - 1; window.__ck.hits += n; src = src.split(a).join(b); } patched.add(sh); } return ss.call(this, sh, src); };
    P.compileShader = function (sh) { cs.call(this, sh); if (patched.has(sh) && !this.getShaderParameter(sh, this.COMPILE_STATUS)) window.__ck.errs.push(this.getShaderInfoLog(sh)); };
    P.linkProgram = function (pr) { lp.call(this, pr); const shs = this.getAttachedShaders(pr) || []; if (shs.some((s) => patched.has(s))) { if (this.getProgramParameter(pr, this.LINK_STATUS)) window.__ck.linked++; else window.__ck.linkErr.push(this.getProgramInfoLog(pr)); } };
  }, PT);
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    const ck = await page.evaluate(() => window.__ck);
    if (ck.errs.length || ck.linkErr.length || ck.linked) { console.log(JSON.stringify(ck, null, 1).slice(0, 4000)); break; }
    await sleep(2000);
  }
} finally { await browser.close(); }
