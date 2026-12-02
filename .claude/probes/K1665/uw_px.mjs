// K1665 s1: a PIXEL check for stale under windows on rp=gf's snapshot channel. trail_px.mjs (K1643s4) compared a
// walked trail mid-drag, channel against posted, but its drag sat away from the trail, so its stale control read
// 0 px. Here the drag GRABS THE WALKED TRAIL itself (a walked move's choice point, 1.5 ctrl into its run, mid-trail),
// so the crossings the yarn dives under slide, and the yarn's under-crossing breaks move.
// One page, rp=gf, the physics worker, interpolation off, phone viewport, am=instant:
//   walk MOVES moves toward the exit, drag the trail (24 moves at 50 ms), freeze the physics mid-drag, pin the clocks
//   (__knotPinClocks), let the overlay's own animations settle, then
//   S = the overlay redrawn on what the channel left (its last install), screenshot;
//   F = channel off, gf's posted build, one main update() at the same frozen state, the overlay redrawn, screenshot.
// HOLD=1 is the CONTROL: every channel install's chanUpdate() is followed by putting the under windows back to their
// values at rest (before the grab), i.e. the windows deliberately held stale; S vs F must then differ.
// Prints the windows S vs F (as uw_stale.mjs) and the pixels S vs F; writes out/uw/<tag>_S.png, _F.png, _mask.png
// and, when pixels differ, _closeup.png (S | F | mask around the differing box, 2x).
// THE YARN IS WHAT READS THE WINDOWS: pass &pv=string. With the default gold look (inferred: painted by the ribbon
// shader, no reader of the windows) the control read 0 px while all 56 chains' windows were held stale (uw2, 2026-12-01).
//   node uw_px.mjs <base url> <tag> [link=4.FGH1HtvQeDjm6e4BII&xp=off] [gfOptsJSON={}]
//   env MOVES (default 12: at 6, explore's control read 0 px), GRABMOVE (whose choice point to grab, default the middle move), HOLD=1, PROFILE (a kept, warm profile; default a fresh one, deleted), WAIT_S (ms, 4000),
//       DX, DY (the drag, CSS px, default 100, 70)
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
const [, , base, tag, linkArg, optsArg] = process.argv;
const link = linkArg ?? "4.FGH1HtvQeDjm6e4BII&xp=off";
const gfOpts = JSON.parse(optsArg ?? "{}");
const HOLD = process.env.HOLD === "1";
const outDir = join(import.meta.dirname, "out", "uw");
mkdirSync(outDir, { recursive: true });
const profileDir = process.env.PROFILE ?? join(tmpdir(), `k1665-uw-${process.pid}`);
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=520,900",
    "--disable-gpu-watchdog",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (page, fn, arg, ms = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(100); }
  return false;
};
const UW = () => {
  const r = window.__knotRenderer();
  r.leanFlushAll?.();
  const w = {};
  for (const [c, v] of r.underWindows) w[c] = Array.from(v);
  return w;
};
const cmpW = (a, b) => {
  let chains = 0, maxD = 0, n = 0;
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[c] ?? [], y = b[c] ?? [];
    let d = x.length !== y.length ? Infinity : 0;
    if (d === 0) for (let i = 0; i < x.length; i++) d = Math.max(d, Math.abs(x[i] - y[i]));
    if (d > 0) chains++;
    if (d !== Infinity) maxD = Math.max(maxD, d);
    n++;
  }
  return `${chains} of ${n} chains differ (max |d| ${maxD.toFixed(4)} ctrl)`;
};
// Pixel compare in a scratch tab (no PNG decoder in node_modules): count, bbox, max channel delta, a mask PNG.
const cmpPng = async (a, b) => {
  const p = await browser.newPage();
  const r = await p.evaluate(async (a64, b64) => {
    const load = async (s) => {
      const bm = await createImageBitmap(await (await fetch("data:image/png;base64," + s)).blob());
      const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext("2d"); g.drawImage(bm, 0, 0);
      return g.getImageData(0, 0, bm.width, bm.height);
    };
    const A = await load(a64), B = await load(b64);
    if (A.width !== B.width || A.height !== B.height) return { err: `size ${A.width}x${A.height} vs ${B.width}x${B.height}` };
    const W = A.width, H = A.height, M = new Uint8ClampedArray(A.data.length);
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, maxd = 0;
    for (let i = 0; i < A.data.length; i += 4) {
      const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
      M[i + 3] = 255;
      if (!d) continue;
      n++; maxd = Math.max(maxd, d);
      const x = (i >> 2) % W, y = ((i >> 2) / W) | 0;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      M[i] = M[i + 1] = M[i + 2] = 255;
    }
    const toB64 = async (cv) => {
      const buf = new Uint8Array(await (await cv.convertToBlob({ type: "image/png" })).arrayBuffer());
      let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const c = new OffscreenCanvas(W, H); c.getContext("2d").putImageData(new ImageData(M, W, H), 0, 0);
    // The close-up: S | F | mask around the bbox (padded 40 px), 2x, nearest.
    let sheet = null;
    if (n) {
      const px0 = Math.max(0, x0 - 40), py0 = Math.max(0, y0 - 40), cw = Math.min(W, x1 + 41) - px0, chh = Math.min(H, y1 + 41) - py0;
      const sc = new OffscreenCanvas(cw * 6 + 8, chh * 2); const g = sc.getContext("2d"); g.imageSmoothingEnabled = false;
      g.fillStyle = "#f0f"; g.fillRect(0, 0, sc.width, sc.height);
      const srcs = [A, B, new ImageData(M, W, H)];
      for (let k = 0; k < 3; k++) {
        const t = new OffscreenCanvas(W, H); t.getContext("2d").putImageData(srcs[k], 0, 0);
        g.drawImage(t, px0, py0, cw, chh, k * (cw * 2 + 4), 0, cw * 2, chh * 2);
      }
      sheet = await toB64(sc);
    }
    return { n, bbox: n ? [x0, y0, x1, y1] : null, maxd, W, H, mask: await toB64(c), sheet };
  }, a.toString("base64"), b.toString("base64"));
  await p.close();
  return r;
};
let bad = false;
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  // The move pad off (a viewer pref): a grab on it is a held move, not a drag (uw4's explore runs walked on through
  // their shots: 549849 px).
  await page.evaluateOnNewDocument((o) => {
    globalThis.__knotGfOpts = o; globalThis.__knotHostOpts = { interpolate: false };
    try { localStorage.setItem("knotmaze.movePad", "0"); } catch { /* none */ }
  }, gfOpts);
  await page.goto(`${base}/?${link}&am=instant&snd=none&rp=gf&gfh=1`, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  const tl = Date.now();
  const sw = await waitFor(page, () => (window.__knotGf?.stats.switchedMs ?? -1) >= 0, undefined, 420000);
  console.log(`switched ${sw} after ${((Date.now() - tl) / 1000).toFixed(1)} s`);
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) { const p = await page.evaluate(() => window.__knotPerf?.(1)); if (p && p.asleep && p.state !== "loading") break; await sleep(200); }
  await sleep(800);
  // Keep the controller the overlay draws with, to redraw it on demand (trail_px.mjs).
  await page.evaluate(() => {
    const f = window.__knotFabricRenderer(); const u = f.update;
    f.update = function (c) { globalThis.__fc = c; return u.call(this, c); };
  });
  let walked = 0;
  const pts = []; // each move's choice point (1.5 ctrl into the run taken): on the trail once walked
  for (let m = 0; m < +(process.env.MOVES ?? 12); m++) {
    const fc = await page.evaluate(() => { const f = window.__knotFabric?.(); return f ? { cm: f.choiceMoves, ch: f.choices } : null; });
    const ch = fc?.cm;
    if (!ch?.length) break;
    ch.sort((a, b) => a.moves - b.moves);
    // Kept in WORLD units: the explore camera moves as the reveal grows.
    const sp = fc.ch.find((c) => c.edge === ch[0].edge)?.screen;
    if (sp) pts.push(await page.evaluate((p) => { const v = window.__knotView(); return { wx: (p.x - v.x) / v.s, wy: (p.y - v.y) / v.s }; }, sp));
    await page.evaluate((e) => window.__knotTurnMove(e), ch[0].edge);
    walked++;
    const t1 = Date.now();
    await sleep(100);
    while (Date.now() - t1 < 8000) { if ((await page.evaluate(() => window.__knotFabric().animating)) === false) break; await sleep(100); }
  }
  await sleep(1500);
  // The grab: a point on the walked trail away from the head (a touch at the head is the head's own gesture):
  // move GRABMOVE's choice point (default the middle move's), through today's view; if that point is off screen or
  // on a DOM control, the nearest move's point that lands on the canvas.
  const gi0 = Math.min(pts.length - 1, +(process.env.GRABMOVE ?? Math.floor(pts.length / 2)));
  const order = pts.map((_, i) => i).sort((a, b) => Math.abs(a - gi0) - Math.abs(b - gi0) || a - b);
  const g = await page.evaluate((pts, order) => {
    const v = window.__knotView();
    for (const i of order) {
      const x = pts[i].wx * v.s + v.x, y = pts[i].wy * v.s + v.y;
      if (x < 20 || y < 20 || x > innerWidth - 110 || y > innerHeight - 80) continue;
      const el = document.elementFromPoint(x, y);
      if (el?.tagName !== "CANVAS") continue;
      return { x, y, gi: i, on: el.tagName, path: window.__knotFabric().pathEdges.length, explore: window.__knotParams?.()?.exploration };
    }
    return null;
  }, pts, order);
  if (!g) throw new Error("no walked move's point lands on the canvas");
  const gi = g.gi;
  const R = await page.evaluate(UW);
  if (HOLD) {
    await page.evaluate((R) => {
      const r = window.__knotRenderer(); const cu = r.chanUpdate;
      globalThis.__holds = 0;
      r.chanUpdate = function () {
        cu.call(this);
        this.leanFlushAll?.(); // run the lazy marches now, so no later read appends fresh windows
        this.underWindows.clear();
        for (const [c, v] of Object.entries(R)) this.underWindows.set(+c, v.slice());
        globalThis.__holds++;
      };
    }, R);
  }
  const DX = +(process.env.DX ?? 100), DY = +(process.env.DY ?? 70);
  await page.touchscreen.touchStart(g.x, g.y);
  for (let i = 1; i <= 24; i++) { const u = i / 24; await page.touchscreen.touchMove(g.x + DX * u, g.y + DY * u); await sleep(50); }
  const during = await page.evaluate(() => ({ chan: window.__knotGf.stats.chan, builds: window.__knotGf.stats.chanBuilds, holds: globalThis.__holds ?? 0 }));
  await page.evaluate(async () => { await window.__knotPhysFreeze(true); window.__knotPinClocks(100); });
  // The edge indicators (DOM, K73) animate on their own clock: under explore the exit's read 5896-6443 px between
  // S and F in uw4's CHECKS. They hold no under window; hide them for both shots.
  await page.addStyleTag({ content: ".km-ind{visibility:hidden!important}" });
  await sleep(+(process.env.WAIT_S ?? 4000)); // the overlay's own animations (yarn growth, hints) settle
  const redraw = () => { if (globalThis.__fc) window.__knotFabricRenderer().update(globalThis.__fc); return !!globalThis.__fc; };
  const hadFc = await page.evaluate(redraw);
  await sleep(400);
  const S = await page.evaluate(UW);
  const sS = await page.evaluate(() => ({ chan: window.__knotGf.stats.chan, builds: window.__knotGf.stats.chanBuilds, holds: globalThis.__holds ?? 0 }));
  const pngS = await page.screenshot();
  await page.evaluate(() => { window.__knotGfOpts.chan = false; window.__knotGf.redraw(); });
  await sleep(300);
  await page.evaluate(() => { window.__knotRenderer().update(); });
  await sleep(+(process.env.WAIT_S ?? 4000));
  await page.evaluate(redraw);
  await sleep(400);
  const F = await page.evaluate(UW);
  const sF = await page.evaluate(() => ({ chan: window.__knotGf.stats.chan, upd: window.__knotRenderer().updateCount }));
  const pngF = await page.screenshot();
  await page.touchscreen.touchEnd();
  writeFileSync(join(outDir, `${tag}_S.png`), pngS);
  writeFileSync(join(outDir, `${tag}_F.png`), pngF);
  const px = await cmpPng(pngS, pngF);
  if (px.mask) writeFileSync(join(outDir, `${tag}_mask.png`), Buffer.from(px.mask, "base64"));
  if (px.sheet) writeFileSync(join(outDir, `${tag}_closeup.png`), Buffer.from(px.sheet, "base64"));
  console.log(`${HOLD ? "CONTROL (windows held at rest)" : "CHECK"} ${tag}: link ${link}; explore ${g.explore}; walked ${walked} (path ${g.path}), grab move ${gi}'s point at ${g.x.toFixed(0)},${g.y.toFixed(0)} drag ${DX},${DY}; fc ${hadFc}`);
  console.log(`  during the drag: chan "${during.chan}" builds ${during.builds} holds ${during.holds}; S chan "${sS.chan}" builds ${sS.builds} holds ${sS.holds}; F chan "${sF.chan}" updates ${sF.upd}`);
  console.log(`  windows: S vs F ${cmpW(S, F)}; rest vs F ${cmpW(R, F)} (the drag must move them)`);
  console.log(`  pixels S vs F: ${px.err ?? `${px.n} px differ (max delta ${px.maxd}), bbox ${JSON.stringify(px.bbox)} of ${px.W}x${px.H}`}`);
  const moved = cmpW(R, F);
  if (!sw || !hadFc || sS.chan !== "open" || moved.startsWith("0 of")) bad = true;
  if (moved.startsWith("0 of")) console.log("  NO WINDOW MOVED: the drag did not reach a crossing (not a test)");
} finally {
  await browser.close();
  if (!process.env.PROFILE) { await sleep(1500); try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* in use */ } }
}
process.exit(bad ? 1 : 0);
