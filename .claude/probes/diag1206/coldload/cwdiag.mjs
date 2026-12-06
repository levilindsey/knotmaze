// K1673 s2: copy of K1665/cwdiag.mjs; adds env CONT=1 (keep polling after the switch until the worker posts {all} or an
// error, or <seconds>: every program's link time in the worker's order) and a per-link summary line at the end.
// K1665 s1: what gf's compile worker does on one link, from its own messages. Wraps Worker in the page and logs every
// message to and from "knot-gf-compile" (page time, idx / done / all / error, each posted order), keeps the sources it
// was sent (written to <outDir>/<name>_src/<i>.frag), polls __knotGf.stats every 2 s, and stops at the switch-in or
// at <seconds>. Chrome's own log (GPU process errors, lost contexts) lands in <profile>/chrome_debug.log.
//   node cwdiag.mjs <base> <query> <outDir> <name> [seconds=180]
//   env PROFILE=<dir> (a kept profile: warm; default a fresh one under %TEMP%), VP=phone|desk (default phone, the
//       viewport chan_exact.mjs and gfdiag.mjs use), KEEP=1 (do not delete a fresh profile), WD=0 (--disable-gpu-watchdog,
//       as chan_exact.mjs and gfdiag.mjs pass), GFOPTS=<json> (__knotGfOpts before load; chan_exact passes {})
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";

const [, , base, query, outDir, name, sArg] = process.argv;
const LIMIT = +(sArg ?? 180) * 1000;
const fresh = !process.env.PROFILE;
const profileDir = process.env.PROFILE ?? join(tmpdir(), `k1665-cw-${process.pid}`);
const VP = process.env.VP ?? "phone";
mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    VP === "phone" ? "--window-size=520,900" : "--window-size=1660,1060", "--enable-logging", "--v=0", ...(process.env.WD === "0" ? ["--disable-gpu-watchdog"] : []),
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const out = { base, query, name, vp: VP, profile: profileDir, fresh, polls: [], errs: [], cw: null };
try {
  const page = await browser.newPage();
  if (VP === "phone") await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  else await page.setViewport({ width: 1600, height: 960, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((o) => {
    globalThis.__knotHostOpts = { interpolate: false };
    if (o) globalThis.__knotGfOpts = JSON.parse(o);
    const W = globalThis.Worker;
    const rec = { log: [], sources: null, created: -1, workers: [] };
    globalThis.__cw = rec;
    globalThis.Worker = class extends W {
      constructor(url, opts) {
        super(url, opts);
        rec.workers.push({ t: performance.now(), name: opts?.name ?? "", url: String(url).slice(-60) });
        if (opts?.name !== "knot-gf-compile") return;
        rec.created = performance.now();
        const pm = this.postMessage.bind(this);
        this.postMessage = (m, t) => {
          if (m?.sources) { rec.sources = m.sources; rec.log.push({ t: performance.now(), dir: "in", n: m.sources.length }); }
          if (m?.order) rec.log.push({ t: performance.now(), dir: "in", order: m.order.slice() });
          return pm(m, t);
        };
        this.addEventListener("message", (e) => rec.log.push({ t: performance.now(), dir: "out", ...e.data }));
        this.addEventListener("error", (e) => rec.log.push({ t: performance.now(), dir: "err", msg: String(e.message) }));
        const term = this.terminate.bind(this);
        this.terminate = () => { rec.log.push({ t: performance.now(), dir: "terminate" }); return term(); };
      }
    };
  }, process.env.GFOPTS ?? "");
  page.on("pageerror", (e) => out.errs.push(`${((Date.now() - T0) / 1000).toFixed(1)}s pageerror ${String(e).slice(0, 300)}`));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") out.errs.push(`${((Date.now() - T0) / 1000).toFixed(1)}s ${m.type()}: ${m.text().slice(0, 300)}`); });
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  let lastLog = 0;
  while (Date.now() - T0 < LIMIT) {
    const p = await page.evaluate(() => {
      const s = globalThis.__knotGf?.stats ?? {};
      return { now: performance.now(), compileWorker: s.compileWorker, warmed: s.compileWarmed, issued: s.compileIssued, ready: s.compileReady,
        firstMs: s.compileFirstMs, switchedMs: s.switchedMs, waitFrames: s.waitFrames, fallback: s.fallback ?? null, worker: s.worker,
        cwLog: globalThis.__cw.log.length, cwCreated: globalThis.__cw.created };
    });
    p.wall = +((Date.now() - T0) / 1000).toFixed(1);
    out.polls.push(p);
    const cwl = await page.evaluate((k) => globalThis.__cw.log.slice(k).map((e) => ({ ...e, order: e.order ? e.order.join(",") : undefined })), lastLog);
    for (const e of cwl) console.log(`  cw ${(e.t / 1000).toFixed(1)}s ${JSON.stringify({ ...e, t: undefined })}`);
    lastLog += cwl.length;
    if (out.polls.length % 5 === 1) console.log(`${p.wall}s ${JSON.stringify(p)}`);
    if (p.switchedMs >= 0 && !out.switchedAt) { out.switchedAt = p.switchedMs; console.log(`switched at page ${(p.switchedMs / 1000).toFixed(1)} s (wall ${p.wall} s)`); if (process.env.CONT !== "1") break; }
    if (process.env.CONT === "1" && await page.evaluate(() => globalThis.__cw.log.some((e) => e.all || e.error))) { console.log("worker all/error"); break; }
    await sleep(2000);
  }
  out.cw = await page.evaluate(() => ({ log: globalThis.__cw.log.map((e) => ({ ...e, order: e.order ? e.order.join(",") : undefined })), created: globalThis.__cw.created,
    workers: globalThis.__cw.workers, lens: (globalThis.__cw.sources ?? []).map((s) => [s[0].length, s[1].length]) }));
  const srcs = await page.evaluate(() => globalThis.__cw.sources ?? []);
  const sd = join(outDir, `${name}_src`);
  mkdirSync(sd, { recursive: true });
  srcs.forEach((s, i) => { writeFileSync(join(sd, `${i}.frag`), s[1]); if (i === 0) writeFileSync(join(sd, "vs.vert"), s[0]); });
  out.final = out.polls.at(-1);
  { let prev = out.cw.log.find((e) => e.dir === "in" && e.n)?.t ?? 0; const links = [];
    for (const e of out.cw.log) if (e.dir === "out" && e.idx !== undefined) { links.push({ idx: e.idx, at: +(e.t / 1000).toFixed(1), s: +((e.t - prev) / 1000).toFixed(1) }); prev = e.t; }
    out.links = links; console.log(`created ${(out.cw.created / 1000).toFixed(1)} s; links ${links.map((l) => `${l.idx}:${l.s}s@${l.at}`).join(" ")}`); }
  console.log(`final ${JSON.stringify(out.final)}`);
  console.log(`sources ${out.cw.lens.length}: ${out.cw.lens.map((l) => l[1]).join(" ")}`);
  for (const e of out.errs.slice(0, 12)) console.log(e);
} finally {
  await browser.close();
  const log = join(profileDir, "chrome_debug.log");
  if (existsSync(log)) writeFileSync(join(outDir, `${name}_chrome_debug.log`), readFileSync(log));
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify(out, null, 1));
  if (fresh && process.env.KEEP !== "1") { await sleep(1500); try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* locked */ } }
}
