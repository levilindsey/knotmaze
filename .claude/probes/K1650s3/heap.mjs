// K1650 s2 part 2: a heap series. One Chrome, headed, hardware GPU, real time.
//   node heap.mjs <base> <query> <out.json>
// env: PROFILE=<dir> (kept; else a temp profile, removed), MIN (10: series minutes), EVERY_S (30), LOADCAP_S (240),
// DRAG=1 (a slow drag loop between samples: 5 s arcs about the centre's nearest thread point, 1 s apart),
// SNAPS="180,540" (seconds at which main's heap snapshot is written to <out>.<s>.heapsnapshot; "" none).
// Each sample: for main and every worker, Runtime.getHeapUsage BEFORE a GC, then HeapProfiler.collectGarbage, then
// getHeapUsage AFTER; performance.memory (main); the app context's texture and renderbuffer bytes (k1650perf's
// counters, read from its INIT) and its GL buffers (count, bytes) from a bufferData wrapper; __knotPerf's frames,
// asleep, physMs; __knotGf.stats.
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, basename } from "node:path";

const [, , base, query, outFile] = process.argv;
const E = process.env;
const MIN = +(E.MIN ?? 10), EVERY_S = +(E.EVERY_S ?? 30), LOADCAP_S = +(E.LOADCAP_S ?? 240), DRAG = E.DRAG === "1";
const SNAPS = (E.SNAPS ?? "").split(",").filter(Boolean).map(Number);
const vp = { width: 1600, height: 900 };
const profileDir = E.PROFILE ?? `${dirname(outFile)}/prof_tmp_${Date.now()}`;
mkdirSync(dirname(outFile), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(1) + "s";
const log = (...a) => console.log(T(), ...a);

// k1650perf's INIT (lines 32-132): frame recorder, GPU segments, texture + renderbuffer byte counters, __k43recount
const src = readFileSync(new URL("../K1650/k1650perf.mjs", import.meta.url), "utf8").split(/\r?\n/);
const INIT_TXT = src.slice(31, 132).join("\n");
if (!/^const INIT = \(gfopts\) => \{/.test(INIT_TXT) || !/^\};$/.test(src[131])) throw new Error("k1650perf INIT moved");
const INIT_SRC = `(() => { ${INIT_TXT}\n INIT(null); })()`;
const BUFS = () => {
  const P = WebGL2RenderingContext.prototype; const st = new WeakMap(); // gl -> {bound: Map(target->buf), bytes: Map(buf->n)}
  const S = (gl) => { let s = st.get(gl); if (!s) { s = { bound: new Map(), bytes: new Map() }; st.set(gl, s); } return s; };
  const w = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, o, a); }; };
  w("createBuffer", function (o, a) { const b = o.apply(this, a); if (b) S(this).bytes.set(b, 0); return b; });
  w("deleteBuffer", function (o, a) { S(this).bytes.delete(a[0]); return o.apply(this, a); });
  w("bindBuffer", function (o, a) { S(this).bound.set(a[0], a[1]); return o.apply(this, a); });
  w("bufferData", function (o, a) { const s = S(this); const b = s.bound.get(a[0]); if (b) s.bytes.set(b, typeof a[1] === "number" ? a[1] : a[1]?.byteLength ?? 0); return o.apply(this, a); });
  const ctxs = new Set();
  w("drawElements", function (o, a) { ctxs.add(this); return o.apply(this, a); });
  w("drawArrays", function (o, a) { ctxs.add(this); return o.apply(this, a); });
  window.__k50bufs = () => { const r = []; for (const gl of ctxs) { const s = S(gl); let n = 0, b = 0; for (const v of s.bytes.values()) { n++; b += v; } r.push({ n, mb: +(b / 1048576).toFixed(2) }); } return r; };
};

const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--enable-precise-memory-info"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000, args });
const out = { base, query, min: MIN, every: EVERY_S, drag: DRAG, startedAt: new Date().toISOString(), samples: [] };
const save = () => writeFileSync(outFile, JSON.stringify(out, null, 1));
const workers = new Map();
const label = (u) => { const b = basename(u.split("?")[0]); return b.replace(/-[\w-]{8}\.js$/, "").replace(/\.js$/, ""); };

async function dragPoint(page) {
  return page.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform;
    let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y, c, i }; }
      }
    }
    return best;
  }, vp.width / 2, vp.height / 2);
}
async function dragArc(page, pt, sec, dir = 1) {
  await page.mouse.move(pt.x, pt.y); await page.mouse.down();
  const steps = Math.floor(sec * 1000 / 40);
  for (let s = 1; s <= steps; s++) { const u = s / steps; await page.mouse.move(pt.x + dir * 150 * u, pt.y + (95 * Math.sin(u * Math.PI * 0.9) + 30 * u)); await sleep(40); }
  await page.mouse.up();
}

try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => log("pageerror", String(e.message).slice(0, 160)));
  page.on("workercreated", (w) => { const l = label(w.url()); let n = l, i = 2; while (workers.has(n)) n = `${l}#${i++}`; workers.set(n, w.client); });
  page.on("workerdestroyed", (w) => { for (const [k, c] of workers) if (c === w.client) workers.delete(k); });
  await page.evaluateOnNewDocument(INIT_SRC);
  await page.evaluateOnNewDocument(`(${BUFS.toString()})()`);
  const main = await page.target().createCDPSession();
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 600000 });
  const gfLink = query.includes("rp=gf");
  const t0 = Date.now();
  while (Date.now() - t0 < LOADCAP_S * 1000) {
    const r = await page.evaluate(() => ({ p: window.__knotPerf?.(1) ?? null, gf: globalThis.__knotGf?.stats?.passes ?? 0 }));
    if (r.p && r.p.state !== "loading" && (!gfLink || r.gf > 0)) break;
    await sleep(500);
  }
  out.readyS = +((Date.now() - T0) / 1000).toFixed(1);
  log("ready", out.readyS, "workers", [...workers.keys()].join(","));
  const sample = async (k) => {
    const s = { k, t: +((Date.now() - T0) / 1000).toFixed(1), pre: {}, post: {} };
    // K1650 s3: the probe's own recorder (k1650perf INIT's __k43 frame and GPU-segment arrays) grew main's heap
    // by about one frame's worth of entries a frame; empty it before each GC so the slope is the app's (CLEAR=0 keeps it).
    if (process.env.CLEAR !== "0") s.cleared = await page.evaluate(() => {
      const K = window.__k43; if (!K) return 0; let n = 0;
      for (const key of ["lt", "ft", "fms", "fn", "gseg", "gsegT"]) if (Array.isArray(K[key])) { n += K[key].length; K[key].length = 0; }
      return n;
    });
    for (const [name, c] of [["main", main], ...workers.entries()]) {
      try {
        await c.send("HeapProfiler.enable");
        s.pre[name] = +((await c.send("Runtime.getHeapUsage")).usedSize / 1048576).toFixed(2);
        await c.send("HeapProfiler.collectGarbage");
        s.post[name] = +((await c.send("Runtime.getHeapUsage")).usedSize / 1048576).toFixed(2);
      } catch (e) { s.post[name] = String(e).slice(0, 60); }
    }
    Object.assign(s, await page.evaluate(() => {
      const g = window.__k43recount(); const p = window.__knotPerf?.(1) ?? {}; const gs = globalThis.__knotGf?.stats ?? {};
      return { texMB: +(g.tex / 1048576).toFixed(1), texN: g.texN, rbMB: +(g.rb / 1048576).toFixed(1), bufs: window.__k50bufs(), lost: window.__k43.lost,
        perf: { frames: p.totalFrames, asleep: p.asleep, physMs: p.physMs != null ? Math.round(p.physMs) : null, state: p.state },
        gf: { passes: gs.passes, rebuilds: gs.rebuilds }, pm: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(2) : null };
    }));
    out.samples.push(s); save();
    log("s", k, "main", s.pre.main, "->", s.post.main, "w", Object.entries(s.post).filter(([n]) => n !== "main").map(([n, v]) => v).join("/"), "tex", s.texMB, "rb", s.rbMB, "bufs", JSON.stringify(s.bufs), "frames", s.perf.frames, "asleep", s.perf.asleep);
  };
  const n = Math.round(MIN * 60 / EVERY_S);
  const start = Date.now(); const snapsLeft = [...SNAPS];
  for (let k = 0; k <= n; k++) {
    const due = start + k * EVERY_S * 1000;
    if (DRAG) { let d = 0; while (Date.now() + 6500 < due) { const pt = await dragPoint(page); if (pt) await dragArc(page, pt, 5, d++ % 2 ? -1 : 1); await sleep(1000); } }
    while (Date.now() < due) await sleep(200);
    await sample(k);
    const el = (Date.now() - start) / 1000;
    if (snapsLeft.length && el >= snapsLeft[0]) {
      const at = snapsLeft.shift(); const f = `${outFile}.${at}.heapsnapshot`; const chunks = [];
      const h = (e) => chunks.push(e.chunk); main.on("HeapProfiler.addHeapSnapshotChunk", h);
      await main.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false, captureNumericValue: false });
      main.off("HeapProfiler.addHeapSnapshotChunk", h); writeFileSync(f, chunks.join("")); log("snapshot", f);
      (out.snaps ??= []).push({ at, t: +((Date.now() - T0) / 1000).toFixed(1), file: basename(f) });
    }
  }
  out.endedAt = new Date().toISOString(); save();
} catch (e) { out.error = String(e?.stack ?? e).slice(0, 800); save(); console.error("FAILED", out.error); process.exitCode = 2; }
await browser.close().catch(() => {});
if (!E.PROFILE) rmSync(profileDir, { recursive: true, force: true });
