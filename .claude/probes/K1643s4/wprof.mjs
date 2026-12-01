// K1643 s6: CPU profiles of the gf worker and the physics worker through one drag, to split why the gf worker's
// bake (chanGw) costs more there than on main and why substeps fall with it. Self time per function, top N, plus
// the profile's "(garbage collector)" and "(idle)" shares. Run on the unminified dev server (names intact).
//   node wprof.mjs <base> <link> <gfOptsJSON> <label> [outDir]
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";

const [, , base, link, optsArg, label, outDir = "out/wprof"] = process.argv;
const gfOpts = JSON.parse(optsArg ?? "{}");
const profileDir = process.env.PROFILE ?? join(tmpdir(), `k1643s6-wprof-${process.pid}`);
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=520,900",
    "--disable-gpu-watchdog",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (page, fn, arg, ms = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(50); }
  return false;
};
function selfTimes(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = new Map();
  for (let i = 0; i < profile.samples.length; i++) {
    const d = profile.timeDeltas[i + 1] ?? 0;
    dt.set(profile.samples[i], (dt.get(profile.samples[i]) ?? 0) + d);
  }
  const fn = new Map();
  let total = 0;
  for (const [id, us] of dt) {
    const n = byId.get(id);
    const cf = n.callFrame;
    const url = (cf.url || "").split("/").pop().split("?")[0];
    const key = `${cf.functionName || "(anon)"} ${url}:${cf.lineNumber + 1}`;
    fn.set(key, (fn.get(key) ?? 0) + us);
    total += us;
  }
  // inclusive time of named functions (each counted once per sample however deep it recurs)
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const incl = new Map();
  for (const [id, us] of dt) {
    const seen = new Set();
    for (let k = id; k !== undefined; k = parent.get(k)) {
      const nm = byId.get(k).callFrame.functionName;
      if (INCL.includes(nm) && !seen.has(nm)) { seen.add(nm); incl.set(nm, (incl.get(nm) ?? 0) + us); }
    }
  }
  return { total, rows: [...fn.entries()].sort((a, b) => b[1] - a[1]), incl: Object.fromEntries([...incl].map(([k, us]) => [k, +(us / 1000).toFixed(1)])) };
}
const INCL = ["chanGw", "reply", "gfBuild", "buildTables", "gfKeysFor", "gfInheritRows", "gfInheritGw", "gfInheritFinish", "gfInheritPack",
  "values", "gfJointArcs", "writeGeomTable", "buildFieldSceneLean", "chanReq", "chanSample", "step", "substep"];
const workers = [];
let out = {};
try {
  const page = await browser.newPage();
  page.on("workercreated", (w) => workers.push(w));
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = o; }, gfOpts);
  await page.goto(`${base}/?${link}&am=instant&snd=none&rp=gf&gfh=1`, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  await waitFor(page, () => (window.__knotGf?.stats.switchedMs ?? -1) >= 0, undefined, 240000);
  await waitFor(page, () => window.__knotGf?.stats.chan === "open" && window.__knotGf.stats.chanBuilds > 0);
  await sleep(1500);
  const sess = [];
  for (const w of workers) {
    const c = w.client;
    try { await c.send("Profiler.enable"); await c.send("Profiler.setSamplingInterval", { interval: 200 }); await c.send("Profiler.start"); sess.push({ url: w.url(), c }); } catch { /* gone */ }
  }
  const b0 = await page.evaluate(() => window.__knotGf.stats.chanBuilds);
  const t0 = Date.now();
  const [x0, y0, x1, y1] = [150, 330, 265, 455];
  await page.touchscreen.touchStart(x0, y0);
  for (let i = 1; i <= 80; i++) { const u = i / 80; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50); }
  const wall = Date.now() - t0;
  const b1 = await page.evaluate(() => window.__knotGf.stats.chanBuilds);
  await page.touchscreen.touchEnd();
  out = { label, gfOpts, wallMs: wall, builds: b1 - b0, workers: {} };
  for (const s of sess) {
    const { profile } = await s.c.send("Profiler.stop");
    const name = s.url.split("/").pop().split("?")[0];
    const st = selfTimes(profile);
    out.workers[name] = { totalMs: +(st.total / 1000).toFixed(1), incl: st.incl, top: st.rows.slice(0, 25).map(([k, us]) => [k, +(us / 1000).toFixed(1)]) };
  }
} catch (e) {
  out.error = String(e?.message ?? e);
} finally {
  await browser.close();
}
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, `${label}.json`), JSON.stringify(out, null, 1));
console.log(`${label}: wall ${out.wallMs} ms, builds ${out.builds}${out.error ? ", ERROR " + out.error : ""}`);
for (const [w, r] of Object.entries(out.workers ?? {})) {
  if (/compile|slice/.test(w)) continue;
  console.log(`  ${w} total ${r.totalMs} ms; inclusive ${JSON.stringify(r.incl)}`);
  for (const [k, ms] of r.top.slice(0, 8)) console.log(`    ${String(ms).padStart(7)}  ${k}`);
}
