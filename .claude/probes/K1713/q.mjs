// K1713 s1: a state query (not a pixel or timing capture): loads one link on a port, waits for gf's
// first passes and prints the gap look's live state. Usage: node q.mjs <port> "<query>" [expr]
import puppeteer from "puppeteer-core";
import { join } from "node:path";
const [port, query, expr0] = process.argv.slice(2);
// an expr of "@<file>" reads the expression from that file
const expr = expr0?.startsWith("@") ? (await import("node:fs")).readFileSync(expr0.slice(1), "utf8") : expr0;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: join(process.env.TEMP, "k1713-prof-q"),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  const PT = process.env.PATCH ? JSON.parse((await import("node:fs")).readFileSync(process.env.PATCH, "utf8")) : [];
  const SEL = (process.env.PATCHSEL ?? "lkGap|uGapM").split("|");
  if (PT.length) await page.evaluateOnNewDocument((PT, SEL) => { const ss = WebGL2RenderingContext.prototype.shaderSource; window.__patchHits = {}; WebGL2RenderingContext.prototype.shaderSource = function (sh, src) { if (SEL.some((k) => src.includes(k))) for (const [a, b] of PT) { const n = src.split(a).length - 1; window.__patchHits[a.slice(0, 30)] = (window.__patchHits[a.slice(0, 30)] ?? 0) + n; src = src.split(a).join(b); } return ss.call(this, sh, src); }; const cs = WebGL2RenderingContext.prototype.compileShader; window.__cerr = []; WebGL2RenderingContext.prototype.compileShader = function (sh) { cs.call(this, sh); }; }, PT, SEL);
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await page.goto(`http://localhost:${port}/?${query}&phw=0&snd=none&prp=off`, { waitUntil: "load", timeout: 300000 });
  const t0 = Date.now();
  while (Date.now() - t0 < Number(process.env.WAITMS ?? 240000)) {
    const n = await page.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0);
    if (n > 0) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  const out = await page.evaluate((e) => {
    const R = window.__knotRenderer?.();
    const G = globalThis.__knotGf;
    const base = { passes: G?.stats?.passes, gapLook: R?.gapLook, gfKeys: G ? Object.keys(G).slice(0, 40) : null };
    if (e) { try { base.expr = (0, eval)(e); } catch (err) { base.expr = "ERR " + err.message; } }
    return JSON.stringify(base).slice(0, 2000);
  }, expr ?? "");
  console.log(out);
  console.log("hits", JSON.stringify(await page.evaluate(() => window.__patchHits ?? null)));
  if (process.env.SHOTS) { await new Promise((r) => setTimeout(r, 3000)); for (let i = 0; i < 6; i++) { await page.screenshot({ path: process.env.SHOTS.replace("#", String(i)) }); await new Promise((r) => setTimeout(r, 400)); } }
  if (process.env.SHOT) { await new Promise((r) => setTimeout(r, 3000)); await page.screenshot({ path: process.env.SHOT }); }
} finally { await browser.close(); }
