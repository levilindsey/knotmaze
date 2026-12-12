// K1805 s2 (wg1.mjs): one load of a link in a headed, off-screen Chrome (a fresh profile the caller names and owns),
// its console and page errors printed, until gf's first composites; then gf's WebGPU timeline (__knotGfWg), gf's
// stats, and a screenshot of the page (chrome hidden).
//   node wg1.mjs <url> <profileDir> <out.png> [settleMs]
import puppeteer from "puppeteer-core";
import { writeFileSync, mkdirSync } from "node:fs";

const [, , url, profileDir, out, settle = "4000"] = process.argv;
if (!url || !profileDir || !out) { console.error("usage: wg1.mjs <url> <profileDir> <out.png> [settleMs]"); process.exit(2); }
const W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800), DSF = +(process.env.DSF ?? 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  const t0 = Date.now();
  const st = (m) => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${m}`);
  page.on("console", (m) => { const t = m.text(); if (/K1805|gf|WebGPU|wgsl|error/i.test(t) || m.type() === "error" || m.type() === "warn") st(`console.${m.type()} ${t.slice(0, 600)}`); });
  page.on("pageerror", (e) => st(`pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  // env DUMP=<dir>: keep every program text sent to the WGSL translator (Worker.postMessage({id, src})) in <dir>
  if (process.env.DUMP) await page.evaluateOnNewDocument(() => {
    window.__wgSrcs = []; const pm = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (m, ...r) { if (m && typeof m.src === "string") window.__wgSrcs.push(m.src); return pm.call(this, m, ...r); };
  });
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  await page.goto(url, { waitUntil: "load", timeout: 600000 }); st("loaded");
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.composites ?? 0) > 2 || !!globalThis.__knotGf?.stats?.fallback || !!globalThis.__knotGfWg?.fail,
    { timeout: 300000, polling: 200 }).catch((e) => st(`wait: ${e.message}`));
  st("first composites (or a failure)");
  await sleep(+settle);
  const info = await page.evaluate(() => ({
    wg: globalThis.__knotGfWg ?? null, backend: globalThis.__knotGfBackend,
    stats: (() => { const s = globalThis.__knotGf?.stats ?? {}; return { passes: s.passes, composites: s.composites, fallback: s.fallback, switchedMs: s.switchedMs, compileWorker: s.compileWorker }; })(),
    stamp: document.querySelector("#build-stamp, .build-stamp")?.textContent ?? null,
  }));
  console.log(JSON.stringify(info, null, 1));
  if (process.env.DUMP) {
    const srcs = await page.evaluate(() => window.__wgSrcs ?? []);
    mkdirSync(process.env.DUMP, { recursive: true });
    srcs.forEach((s, i) => writeFileSync(`${process.env.DUMP}/src${i}.glsl`, s));
    st(`dumped ${srcs.length} program texts to ${process.env.DUMP}`);
  }
  await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) if (el.tagName !== "CANVAS" && !el.querySelector("canvas")) el.style.visibility = "hidden"; });
  await sleep(300);
  writeFileSync(out, await page.screenshot({ type: "png" }));
  st(`shot ${out}`);
} finally {
  await browser.close();
}
