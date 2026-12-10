// K1738 s1: the frames of one cold rp=gf load, from navigation to 5 s after gf's first pass (fresh profile, real
// time, headed, off-screen). A CDP screencast (PNG, 480x270) runs from before the navigation; per frame: ink = px more
// than 24 levels (any channel) off the frame's corner colour, split into the centre box (x 0.3-0.7, y 0.25-0.75 of the
// frame: the loader's trefoil) and outside it (a knot). The page's own clock marks gf's first pass (stats.passes > 0),
// the loader's opacity changes and today's renderer's root visibility; each frame is put on that clock
// (timeOrigin + now = the screencast's epoch). A frame after the loader went up and before gf's first pass whose
// corner colour is more than 24 levels off the loader's (dark navy 21,27,40; gf and today's renderer draw light paper)
// is a frame of something other than the loader (notLoader); a frame after the loader went up with no ink at all is
// blank. Ink outside the centre box is NOT a test: the open panel and the trefoil's arms put 9,100-12,800 px there on
// every loader frame (outC, kept as information). Before the loader goes up every build fades white -> navy (0.5-0.8 s).
//   node fcap.mjs <url> <freshProfileDir> <outDir> [capSecs=200]
// Writes <outDir>/fcap.json and frames/<n>.png for every 40th frame, the 12 frames either side of the first pass and
// of the loader's fade, and every flagged frame; prints a summary.
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../diag1206/pulses/png.mjs";

const [, , url, prof, outDir, capArg = "200"] = process.argv;
const fdir = join(outDir, "frames");
mkdirSync(fdir, { recursive: true });
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const frames = [];
const res = { url, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const ep = () => performance.timeOrigin + performance.now();
    const K = (globalThis.__fc = { pass1: -1, ops: [], root: [], lost: 0, nav: performance.timeOrigin });
    let lastOp = null, lastRoot = null;
    addEventListener("webglcontextlost", () => { K.lost++; }, true);
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = ep();
      const l = document.getElementById("knot-loading");
      const op = l ? `${l.style.opacity}|${getComputedStyle(l).display}` : "none";
      if (op !== lastOp) { K.ops.push({ t: ep(), op }); lastOp = op; }
      let rv = null; try { rv = !!globalThis.__knotRenderer?.()?.root?.visible; } catch { /* none yet */ }
      if (rv !== lastRoot) { K.root.push({ t: ep(), v: rv }); lastRoot = rv; }
    }, 10);
  });
  const s = await p.createCDPSession();
  s.on("Page.screencastFrame", async (f) => {
    frames.push({ ts: f.metadata.timestamp * 1000, data: f.data });
    try { await s.send("Page.screencastFrameAck", { sessionId: f.sessionId }); } catch { /* closed */ }
  });
  await s.send("Page.startScreencast", { format: "png", maxWidth: 480, maxHeight: 270, everyNthFrame: 1 });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const st = await p.evaluate(() => ({ pass1: globalThis.__fc.pass1, now: performance.timeOrigin + performance.now() }));
    if (st.pass1 > 0 && st.now - st.pass1 > 5000) break;
    if (Date.now() - t0 > +capArg * 1000) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 200));
  }
  try { await s.send("Page.stopScreencast"); } catch { /* closed */ }
  Object.assign(res, await p.evaluate(() => globalThis.__fc));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
// classify
const rel = (t) => (t - res.nav) / 1000;
for (const [i, f] of frames.entries()) {
  const img = decodePNG(Buffer.from(f.data, "base64"));
  const { W, H, ch, data } = img;
  const c0 = [data[(2 * W + 2) * ch], data[(2 * W + 2) * ch + 1], data[(2 * W + 2) * ch + 2]];
  let inC = 0, outC = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * ch;
    const m = Math.max(Math.abs(data[k] - c0[0]), Math.abs(data[k + 1] - c0[1]), Math.abs(data[k + 2] - c0[2]));
    if (m <= 24) continue;
    if (x >= 0.3 * W && x < 0.7 * W && y >= 0.25 * H && y < 0.75 * H) inC++; else outC++;
  }
  f.n = i; f.t = rel(f.ts); f.inC = inC; f.outC = outC; f.c0 = c0.join(",");
}
const pass1 = res.pass1 > 0 ? rel(res.pass1) : null;
const loaderUp = res.ops?.find((o) => o.op.startsWith("1|"));
const loaderUpT = loaderUp ? rel(loaderUp.t) : null;
const fadeT = (() => { const o = res.ops?.find((x, j) => j > 0 && x.op.startsWith("0|") && loaderUp && x.t > loaderUp.t); return o ? rel(o.t) : null; })();
const pre = frames.filter((f) => pass1 !== null && f.t < pass1);
const post = frames.filter((f) => pass1 !== null && f.t >= pass1);
const lc = frames.find((f) => loaderUpT !== null && f.t >= loaderUpT)?.c0.split(",").map(Number);
const offLoader = (f) => !lc || f.c0.split(",").some((v, k) => Math.abs(+v - lc[k]) > 24);
const notLoader = pre.filter((f) => loaderUpT !== null && f.t >= loaderUpT && offLoader(f));
const blank = frames.filter((f) => loaderUpT !== null && f.t >= loaderUpT && f.inC + f.outC < 50);
const keep = new Set();
frames.forEach((f, i) => { if (i % 40 === 0) keep.add(i); });
const near = (t) => { if (t === null) return; const j = frames.findIndex((f) => f.t >= t); if (j < 0) return; for (let k = Math.max(0, j - 12); k < Math.min(frames.length, j + 12); k++) keep.add(k); };
near(pass1); near(fadeT);
for (const f of [...notLoader, ...blank].slice(0, 60)) keep.add(f.n);
for (const i of keep) writeFileSync(join(fdir, `${String(i).padStart(5, "0")}.png`), Buffer.from(frames[i].data, "base64"));
const summary = {
  frames: frames.length, pass1, loaderUpT, fadeT, ops: res.ops?.map((o) => `${rel(o.t).toFixed(2)}:${o.op}`),
  root: res.root?.map((o) => `${rel(o.t).toFixed(2)}:${o.v}`), lost: res.lost, capped: !!res.capped, errors: res.errors,
  pre: pre.length, post: post.length, preMaxOut: Math.max(0, ...pre.filter((f) => loaderUpT !== null && f.t >= loaderUpT).map((f) => f.outC)),
  notLoader: notLoader.map((f) => `${f.n}@${f.t.toFixed(2)}:${f.outC}`).slice(0, 20),
  blank: blank.map((f) => `${f.n}@${f.t.toFixed(2)}`).slice(0, 20),
  postMinInk: Math.min(...post.map((f) => f.inC + f.outC)), postOut: post.slice(0, 16).map((f) => `${f.n}@${f.t.toFixed(2)}:${f.inC}/${f.outC}`),
  firstFrameT: frames[0] ? frames[0].t : null, beforeLoader: frames.filter((f) => loaderUpT !== null && f.t < loaderUpT).length,
};
writeFileSync(join(outDir, "fcap.json"), JSON.stringify({ summary, frames: frames.map(({ n, t, inC, outC, c0 }) => ({ n, t: +t.toFixed(3), inC, outC, c0 })) }));
console.log(JSON.stringify(summary));
