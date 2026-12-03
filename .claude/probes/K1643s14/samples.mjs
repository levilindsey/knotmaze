// K1643 s14: are the main thread's spline samples the same bits on two builds? One frozen state (in-thread
// physics, aligned freeze at SIMT, clocks pinned, flowTime set: K1650's exact.mjs recipe), a few frames so the
// renderer resamples at that state, then FNV-1a over every chain's samples (positions and tangents as raw
// Float32 bits, totalLength and controlArcLengths as Float64 bits), per chain and in all.
//   node .claude/probes/K1643s14/samples.mjs <base> <out.json> <profileDir> <query>
//     env SIMT=60 INTRO=1 FLOWT=37 HASH=<physics hash to match> TRIES=6
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { alignFreezeParity } from "../freeze_parity.mjs";
const [, , base, outFile, profileDir, query] = process.argv;
const SIMT = +(process.env.SIMT ?? 60), TRIES = +(process.env.TRIES ?? 6);
const INTRO = process.env.INTRO === "1";
const HASH = process.env.HASH ?? "";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const hooks = () => {
  window.__knotLoopMode = "continuous";
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
};
let result = null;
for (let k = 0; k < TRIES && !result; k++) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
  await page.evaluateOnNewDocument(hooks);
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.goto(`${base}/?${query}&phw=0&prp=off`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  // K1682: and the reveal-front pool drained (appearFxAlive 0): a burn-smoke mote still fading at the pin stays frozen in the capture.
  if (INTRO) await page.waitForFunction(() => { const r = window.__knotRenderer(); return !r.fxLive && !r.revealOn && (typeof r.appearFxAlive !== "function" || r.appearFxAlive() === 0); }, { timeout: 300000, polling: 300 });
  await sleep(500);
  await alignFreezeParity(page, SIMT);
  const r = await page.evaluate(async (t, FT) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    const R = window.__knotRenderer();
    R.advanceClocks = () => {}; R.paintClock = 100; R.pulseBorn = 0;
    if (window.__knotPinClocks) window.__knotPinClocks(100);
    if (FT >= 0) R.flowTime = FT;
    window.__knotLoop?.({ continuous: true });
    const d = await window.__knotPhysDump();
    const hh = d?.hashes ?? d;
    const phys = String(hh?.all ?? JSON.stringify(hh).slice(0, 80));
    // let the renderer resample at the frozen state (flow redraws every other frame)
    for (let i = 0; i < 12; i++) await new Promise((res) => requestAnimationFrame(() => res()));
    const fnv = (h, u8) => { for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } return h; };
    const f64 = new Float64Array(1), b64 = new Uint8Array(f64.buffer);
    const one = (s) => {
      let h = 2166136261;
      h = fnv(h, new Uint8Array(s.positions.buffer, s.positions.byteOffset, s.positions.byteLength));
      h = fnv(h, new Uint8Array(s.tangents.buffer, s.tangents.byteOffset, s.tangents.byteLength));
      f64[0] = s.totalLength; h = fnv(h, b64);
      for (const v of s.controlArcLengths) { f64[0] = v; h = fnv(h, b64); }
      return h;
    };
    const read = () => {
      const per = R.chainSamples.map((s) => (s ? one(s).toString(16).padStart(8, "0") : null));
      let all = 2166136261;
      for (const p of per) { all = fnv(all, new TextEncoder().encode(String(p))); }
      return { per, all: all.toString(16).padStart(8, "0") };
    };
    const a = read();
    // the samples are fresh arrays each update: count the updates between the two reads
    const s0 = R.chainSamples.find(Boolean);
    for (let i = 0; i < 12; i++) await new Promise((res) => requestAnimationFrame(() => res()));
    const b = read();
    const resampled = R.chainSamples.find(Boolean) !== s0;
    const counts = R.chainSamples.reduce((acc, s) => acc + (s ? s.count : 0), 0);
    const flowT = R.flowTime;
    return { phys, all: a.all, again: b.all, stable: a.all === b.all, resampled, chains: a.per.length, live: a.per.filter(Boolean).length, counts, flowT, per: a.per };
  }, SIMT, +(process.env.FLOWT ?? 37));
  if (HASH && r.phys !== HASH) { console.log(`phys ${r.phys} != ${HASH}, reload`); await page.close(); continue; }
  result = r;
}
if (!result) { console.log("no load reached the hash"); await browser.close(); process.exit(2); }
writeFileSync(outFile, JSON.stringify({ base, query, ...result }, null, 1));
console.log(`${base} ?${query}: phys ${result.phys} samples ${result.all} again ${result.again} (resampled ${result.resampled}) chains ${result.chains} (live ${result.live}) counts ${result.counts} flowT ${result.flowT}`);
await browser.close();
