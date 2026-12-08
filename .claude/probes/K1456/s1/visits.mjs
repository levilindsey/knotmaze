// K1456 S1f: does Chrome keep a build's gf program across restarts? One build, one throwaway profile, N visits:
// each visit is a new Chrome on the same profile that loads A_4 fill (rp=gf) to its first gf pass and closes
// cleanly (Browser.close); after each, the profile's GPU cache folders are measured (bytes, files, largest file).
//   node visits.mjs <outFile.jsonl> <profileDir> <base e.g. http://localhost:5970/m> [N=3] [waitS=10] [extraArg ...]
// Prints one summary line per visit. Extra args go to Chrome (e.g. --gpu-program-cache-size-kb=65536).
import puppeteer from "puppeteer-core";
import { appendFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const [, , outFile, profileDir, baseArg, nS = "3", waitS = "10", ...extra] = process.argv;
if (!outFile || !profileDir || !baseArg) { console.error("usage: visits.mjs <out.jsonl> <profileDir> <base> [N] [waitS] [chromeArg ...]"); process.exit(2); }
const N = +nS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URLQ = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&tlk=fill&prp=off&phw=0&fw=0&bg=none&snd=none&rp=gf&gfh=1";

function walk(dir) {
  const out = { bytes: 0, files: 0, max: 0, top: [] };
  const sizes = [];
  const rec = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name);
    if (e.isDirectory()) rec(p); else { const s = statSync(p).size; out.bytes += s; out.files++; sizes.push(s); } } };
  rec(dir);
  sizes.sort((a, b) => b - a); out.max = sizes[0] ?? 0; out.top = sizes.slice(0, 4);
  return out;
}
function caches() {
  const r = {};
  for (const sub of ["", "Default"]) {
    const d = join(profileDir, sub);
    if (!existsSync(d)) continue;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory() && /(GPUCache|ShaderCache|Dawn)/i.test(e.name)) r[(sub ? sub + "/" : "") + e.name] = walk(join(d, e.name));
    }
  }
  return r;
}

for (let v = 1; v <= N; v++) {
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", ...extra],
  });
  const bases = baseArg.split(","); const base = bases[(v - 1) % bases.length]; // "a,b": visits alternate builds
  const rec = { visit: v, base, extra, at: new Date().toISOString() };
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log(`  v${v} pageerror ${e.message.slice(0, 200)}`));
    await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
    const t0 = Date.now();
    await page.goto(`${base}/?${URLQ}`, { waitUntil: "load", timeout: 900000 });
    rec.loadS = (Date.now() - t0) / 1000;
    await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 200 });
    rec.passS = (Date.now() - t0) / 1000;
    rec.gf = await page.evaluate(() => { const s = globalThis.__knotGf?.stats ?? {}; const nav = performance.timeOrigin;
      return { compileIssued: s.compileIssued, compileReady: s.compileReady, compileFirstMs: s.compileFirstMs, switchedMs: s.switchedMs,
        compileWorker: s.compileWorker, compileWarmed: s.compileWarmed, waitFrames: s.waitFrames, now: performance.now(), stamp: document.title }; });
    await page.close();
  } catch (e) { rec.error = String(e.message ?? e).slice(0, 300); }
  await browser.close();
  await sleep(+waitS * 1000);
  rec.caches = caches();
  appendFileSync(outFile, JSON.stringify(rec) + "\n");
  const g = rec.gf ?? {};
  const cs = Object.entries(rec.caches).map(([k, c]) => `${k} ${(c.bytes / 1048576).toFixed(2)}MB/${c.files}f max ${(c.max / 1048576).toFixed(2)}MB`).join("; ");
  console.log(`v${v}${bases.length > 1 ? " " + base.split("/").pop() : ""} pass ${rec.passS ?? "-"} s (load ${rec.loadS ?? "-"}) switched ${g.switchedMs?.toFixed?.(0)} ms worker '${g.compileWorker}' warmed ${g.compileWarmed} ready ${g.compileReady}/${g.compileIssued}${rec.error ? " ERROR " + rec.error : ""} | ${cs}`);
}
