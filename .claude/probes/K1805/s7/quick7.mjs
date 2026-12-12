// K1805 s7: a quick look at one link (or several) under the key: load, wait for gf's WebGPU composites, settle,
// screenshot the page (both canvases composited; DOM chrome left on unless HIDE=1), print gf_wgpu's stats.
//   node quick7.mjs <base> <outDir> <name>=<query> [<name>=<query> ...]
//   env W=1200 H=800 DSF=2 SETTLE=6000 HIDE=0 PROFILE=<dir> RIPPLE=0 (RIPPLE=1: a tap-pluck at the centre, paused at t)
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [base, outDir, ...pairs] = process.argv.slice(2);
if (!base || !outDir || !pairs.length) { console.error("usage: quick7.mjs <base> <outDir> <name>=<query>..."); process.exit(2); }
const W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800), DSF = +(process.env.DSF ?? 2), SETTLE = +(process.env.SETTLE ?? 6000);
const PROFILE = process.env.PROFILE;
if (!PROFILE) { console.error("PROFILE= required (the kit's own profile dir)"); process.exit(2); }
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: PROFILE, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  for (const pr of pairs) {
    const k = pr.indexOf("=");
    const name = pr.slice(0, k), q = pr.slice(k + 1);
    const page = await browser.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push("pageerror " + e.message));
    page.on("console", (m) => { const t = m.text(); if (m.type() === "error" || m.type() === "warning" || /K1805/.test(t)) errs.push(`console.${m.type()} ${t.slice(0, 300)}`); });
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
    await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
    const url = `${base}/?${q}`;
    await page.goto(url, { waitUntil: "load", timeout: 300000 });
    const wg = /gfb=wgpu/.test(q);
    if (wg) await page.waitForFunction(() => (globalThis.__knotGfWg?.comps ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: 300000, polling: 200 }).catch(() => errs.push("no composite in 300 s"));
    else await page.waitForFunction(() => (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 300000, polling: 200 }).catch(() => errs.push("no gf composite in 300 s"));
    await sleep(SETTLE);
    await page.mouse.move(W - 2, H - 2);
    if (process.env.HIDE === "1") await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) if (el.tagName !== "CANVAS" && !el.querySelector("canvas")) el.style.visibility = "hidden"; });
    await sleep(400);
    writeFileSync(join(outDir, `${name}.png`), await page.screenshot({ type: "png" }));
    const st = await page.evaluate(() => {
      const s = globalThis.__knotGfWg;
      const bgl = globalThis.__knotBackground?.();
      return { backend: globalThis.__knotGfBackend ?? null, stamp: document.body.innerText.match(/P\d[^\n]{0,80}/)?.[0] ?? null,
        wg: s ? { fail: s.fail, comps: s.comps, draws: s.draws, bgPasses: s.bgPasses, bgComps: s.bgComps, rippleComps: s.rippleComps, jobs: (s.jobs ?? []).map((j) => `${j.kind}:${j.from}:${Math.round(j.readyAt)}`).join(" ") } : null,
        gf: globalThis.__knotGf?.stats ? { composites: globalThis.__knotGf.stats.composites } : null, bgl: bgl ?? null };
    });
    console.log(JSON.stringify({ name, url, ...st, errs: errs.slice(0, 12) }));
    writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ name, url, ...st, errs }, null, 1));
    await page.close();
  }
} finally {
  await browser.close();
}
