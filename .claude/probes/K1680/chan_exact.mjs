// K1680 s1: K1643s4/chan_exact.mjs plus the slice count (stats.pool) of each capture. K1643 s4: is the default snapshot channel exact, at am=instant and during an intro? (K1369 s4's check, k1369s4_chan.mjs,
// extended for K1390.) One page, rp=gf, the physics worker, interpolation off, phone viewport. At each frozen state:
// C = what gf builds with the page's own options (the channel when it is open, else the posted path), M = main's own
// path (chan = false: renderer.update() from main's mirror, then a posted build of main's gather). Compares per-chain
// sample hashes and every table field (FNV-1a). Exit 1 on any mismatch.
//   node chan_exact.mjs <base url> instant [link=b.FMKB4DIQ] [gfOptsJSON={}]
//   node chan_exact.mjs <base url> intro   [link=196lh5l&fw=0] [gfOptsJSON={}]
// instant: at rest and frozen mid-drag (the control: rest vs drag must differ).
// intro (am default): frozen mid-reveal (revealOn), in the FX tail (revealOn false, fxLive true: main's gate can still
// hide crossings, K1390's window) with the FX clock pinned, and after fxLive drops (the channel's first open).
// Pass '{"chan":true}' to run a build where the channel is opt-in (master before K1643 s4).
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rmSync } from "node:fs";

const [, , base, mode = "instant", linkArg, optsArg] = process.argv;
const link = linkArg ?? (mode === "intro" ? "196lh5l&fw=0" : "b.FMKB4DIQ");
const gfOpts = JSON.parse(optsArg ?? "{}");
const profileDir = process.env.PROFILE ?? join(tmpdir(), `k1643s4-chan-${process.pid}`); // PROFILE: a kept (warm) profile
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=520,900",
    "--disable-gpu-watchdog",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CAP = () => {
  const r = window.__knotRenderer?.(); const g = window.__knotGf;
  if (!r || !g || !g.tables) return { err: "no renderer or tables" };
  const fnv = (u8) => { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
  const bytes = (v) => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  const s = r.chainSamples.map((x) => x && [x.count, x.closed, x.totalLength,
    fnv(bytes(x.positions.subarray(0, x.count * 2))), fnv(bytes(x.tangents.subarray(0, x.count * 2))), fnv(bytes(Float64Array.from(x.controlArcLengths)))].join(" "));
  const T = {};
  for (const [k, v] of Object.entries(g.tables)) {
    if (k === "ms") continue;
    T[k] = ArrayBuffer.isView(v) ? `${v.constructor.name}:${v.length}:${fnv(bytes(v))}` : JSON.stringify(v);
  }
  // K1643 s6: the gap windows the pass holds (their used texels), and who baked the last channel install's
  const gw = g.gw;
  if (gw) { const n = gw.texels > 0 ? 4 * gw.texels : gw.V.length; T.gw = `${gw.gi}:${gw.texels}:${gw.nPos}:${n}:${fnv(bytes(gw.V.subarray(0, n)))}`; }
  const st = g.stats;
  const v = window.__knotView?.();
  return { s, T, chan: st.chan, chanBuilds: st.chanBuilds, chanOpens: st.chanOpens, rebuilds: st.rebuilds,
    revealOn: r.revealOn, fxLive: r.fxLive, gateOpenAt: r.gateOpenAt, cam: v ? [v.x, v.y, v.s].join(",") : "",
    pool: st.pool, chanGw: st.chanGw, chanGwMain: st.chanGwMain, chanGwErr: st.chanGwErr };
};
// The camera eases on its own (the intro's fit); the tables' grid and aa follow it, so A and B need the same camera.
const camStill = async (page, ms = 10000) => {
  const t0 = Date.now(); let prev = "";
  while (Date.now() - t0 < ms) {
    const v = await page.evaluate(() => { const c = window.__knotView?.(); return c ? [c.x, c.y, c.s].join(",") : ""; });
    if (v && v === prev) return true;
    prev = v; await sleep(400);
  }
  return false;
};
const diff = (a, b) => {
  const out = [];
  a.s.forEach((x, c) => { if (x !== b.s[c]) out.push(`chain ${c}`); });
  for (const k of new Set([...Object.keys(a.T), ...Object.keys(b.T)])) if (a.T[k] !== b.T[k]) out.push(`T.${k}`);
  return out;
};
const waitFor = async (page, fn, arg, ms = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(50); }
  return false;
};
const setChan = (page, v) => page.evaluate((v) => {
  if (v === undefined) delete window.__knotGfOpts.chan; else window.__knotGfOpts.chan = v;
  window.__knotGf.redraw();
}, v);
// M: the channel off, main's own update from its mirror, a posted build of main's gather.
const mainPath = async (page) => {
  if (!(await camStill(page))) console.log("camera never settled");
  const n0 =await page.evaluate(() => window.__knotGf.stats.rebuilds);
  await setChan(page, false);
  await waitFor(page, () => window.__knotGf.stats.chan === "off" || window.__knotGf.stats.chan === "" || !window.__knotGf.stats.chan.startsWith("open"));
  await page.evaluate(() => { window.__knotRenderer().update(); window.__knotGf.rebuild(); });
  const ok = await waitFor(page, (n) => window.__knotGf.stats.rebuilds > n, n0);
  await sleep(300);
  return { ok, cap: await page.evaluate(CAP) };
};
// C: the page's own options back; when the channel opens, its first build; otherwise a posted build of main's gather.
const ownPath = async (page) => {
  const b0 = await page.evaluate(() => window.__knotGf.stats.chanBuilds);
  const n0 = await page.evaluate(() => window.__knotGf.stats.rebuilds);
  await setChan(page, gfOpts.chan);
  const opened = await waitFor(page, (b) => window.__knotGf.stats.chan === "open" && window.__knotGf.stats.chanBuilds > b, b0, 2500);
  if (!opened) {
    await page.evaluate(() => { window.__knotRenderer().update(); window.__knotGf.rebuild(); });
    await waitFor(page, (n) => window.__knotGf.stats.rebuilds > n, n0);
  }
  await sleep(400);
  return { ok: true, opened, cap: await page.evaluate(CAP) };
};
let bad = false;
const verdict = (label, C, M) => {
  const d = C.ok && M.ok && !C.cap.err && !M.cap.err ? diff(C.cap, M.cap) : ["not captured"];
  if (C.cap.cam !== M.cap.cam) d.push(`camera moved (${M.cap.cam} -> ${C.cap.cam}): not a same-state A/B`);
  console.log(`${label}: C via ${C.opened ? "channel" : "posted"} (chan "${C.cap.chan}", chanBuilds ${C.cap.chanBuilds}, pool C ${C.cap.pool} M ${M.cap.pool}) | gw worker ${C.cap.chanGw} main ${C.cap.chanGwMain}${C.cap.chanGwErr ? " err " + C.cap.chanGwErr : ""} | revealOn ${C.cap.revealOn} fxLive ${C.cap.fxLive} gateOpenAt ${C.cap.gateOpenAt} | chains ${C.cap.s?.length} fields ${Object.keys(C.cap.T ?? {}).length} | ${d.length ? `MISMATCH (${d.length}) ` + d.slice(0, 8).join("; ") : "exact"}`);
  if (d.length) bad = true;
};
const pin = (page, on) => page.evaluate(async (on) => {
  const r = window.__knotRenderer();
  if (on) r.advanceClocks = () => {}; else delete r.advanceClocks;
  await window.__knotPhysFreeze(on);
}, on);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = o; globalThis.__knotHostOpts = { interpolate: false }; }, gfOpts);
  if (mode === "instant") {
    await page.goto(`${base}/?${link}&am=instant&snd=none&rp=gf&gfh=1`, { waitUntil: "load", timeout: 60000 });
    await page.bringToFront();
    const t0 = Date.now();
    while (Date.now() - t0 < 45000) { const p = await page.evaluate(() => window.__knotPerf?.(1)); if (p && p.asleep && p.state !== "loading" && p.totalFrames > 30) break; await sleep(200); }
    // gf must have taken over (K1643 s4: the channel opens only then); a cold profile compiles for a minute or more.
    const sw = await waitFor(page, () => (window.__knotGf?.stats.switchedMs ?? -1) >= 0, undefined, 240000);
    console.log(`switched: ${sw} after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    await sleep(800);
    const C0 = { ok: await waitFor(page, () => window.__knotGf?.stats.chan === "open" && window.__knotGf.stats.chanBuilds > 0), opened: true, cap: await page.evaluate(CAP) };
    console.log(`default channel at rest: "${C0.cap.chan}" opens ${C0.cap.chanOpens} builds ${C0.cap.chanBuilds}`);
    const M0 = await mainPath(page);
    verdict("rest", C0, M0);
    await setChan(page, gfOpts.chan);
    await sleep(500);
    const [x0, y0, x1, y1] = [150, 330, 265, 455];
    await page.touchscreen.touchStart(x0, y0);
    for (let i = 1; i <= 24; i++) { const u = i / 60; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50); }
    const during = await page.evaluate(() => ({ chan: window.__knotGf.stats.chan, chanBuilds: window.__knotGf.stats.chanBuilds, gated: window.__knotGf.stats.gated }));
    console.log("during drag:", JSON.stringify(during));
    await page.evaluate(async () => { await window.__knotPhysFreeze(true); });
    await sleep(400);
    // As left: what the channel's last install shows after the freeze, before anything asks for a new build.
    const Ca = { ok: true, opened: true, cap: await page.evaluate(CAP) };
    const M1 = await mainPath(page);
    const C1 = await ownPath(page);
    verdict("drag", C1, M1);
    verdict("drag, as left at the freeze", Ca, M1);
    const ctl = C0.cap.s && C1.cap.s ? C0.cap.s.filter((x, c) => x !== C1.cap.s[c]).length : 0;
    console.log(`control (rest vs drag): ${ctl} of ${C0.cap.s?.length} chains differ`);
    if (!(ctl > 0)) bad = true;
    await page.touchscreen.touchEnd();
    await page.evaluate(async () => { await window.__knotPhysFreeze(false); });
  } else {
    await page.goto(`${base}/?${link}&snd=none&rp=gf&gfh=1`, { waitUntil: "load", timeout: 60000 });
    await page.bringToFront();
    const ready = () => { const r = window.__knotRenderer?.(); return !!(r && window.__knotGf?.tables && r.revealOn && r.fxLive); };
    if (!(await waitFor(page, ready, undefined, 60000))) throw new Error("no reveal with gf tables");
    await sleep(900);
    const chans = [];
    // S1: mid-reveal. The reveal animator runs on its own (advanceClocks does not stop it) and the camera follows
    // it, so pin the reveal itself (revealPin: anim time, FX clock) and release it after (prototype tick back).
    await page.evaluate(async () => {
      const r = window.__knotRenderer(); r.revealFx.revealPin(r.revealFx.revealAnim.t); await window.__knotPhysFreeze(true);
    });
    await sleep(300);
    let M = await mainPath(page);
    let C = await ownPath(page);
    verdict("intro mid-reveal", C, M);
    chans.push(C.cap.chan);
    await page.evaluate(async () => {
      const r = window.__knotRenderer(); const a = r.revealFx.revealAnim; if (a) delete a.tick; delete r.advanceClocks;
      await window.__knotPhysFreeze(false);
    });
    // S2: the FX tail (the reveal clock done, its FX still live).
    const tail = await waitFor(page, () => { const r = window.__knotRenderer(); return !r.revealOn && r.fxLive && r.revealFx.fxEnd < Infinity; }, undefined, 60000);
    if (!tail) { console.log("FX tail not seen"); bad = true; }
    else {
      await pin(page, true);
      const st = await page.evaluate(() => ({ chan: window.__knotGf.stats.chan, chanOpens: window.__knotGf.stats.chanOpens }));
      console.log("at the tail, before the A/B:", JSON.stringify(st));
      await sleep(300);
      M = await mainPath(page);
      C = await ownPath(page);
      verdict("intro FX tail", C, M);
      chans.push(C.cap.chan);
      await pin(page, false);
    }
    // S3: after fxLive drops - the channel's first open on this page.
    const after = await waitFor(page, () => { const r = window.__knotRenderer(); return !r.fxLive; }, undefined, 30000);
    if (!after) { console.log("fxLive never dropped"); bad = true; }
    await waitFor(page, () => window.__knotGf.stats.chan === "open" && window.__knotGf.stats.chanBuilds > 0, undefined, 8000);
    await sleep(300);
    await page.evaluate(async () => { await window.__knotPhysFreeze(true); });
    await sleep(300);
    M = await mainPath(page);
    C = await ownPath(page);
    verdict("intro after fxLive", C, M);
    await page.evaluate(async () => { await window.__knotPhysFreeze(false); });
  }
  console.log(bad ? `CHECK ${mode}: MISMATCH` : `CHECK ${mode}: exact`);
} finally {
  await browser.close();
  if (!process.env.PROFILE) try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* in use */ }
}
process.exit(bad ? 1 : 0);

