// K1456 S1c: the move A/B on A_4 with the pulse lit (call under scripts/perf_lock.ps1). stills_tlk's rest recipe
// (fw=0, frozen at SIMT, phw=0, DSF 2, 1600x900), then ONE move (__knotTurnMove on the cheapest choice; physics
// stays frozen), wait for the arrival and a still view, then shoot at pinned pulse clocks CLOCKS (__knotPinClocks:
// paint clock t, pulse born 0) after gf's warm redraws. Builds alternate per look; pairs refuse unless
// __knotView() is bit-equal (view_gate.mjs). Also checks the pulse is lit: __knotPulses() non-empty after the move,
// and the frames of one build differ between clocks.
//   node mv.mjs <outDir> <profileDir> m=<base> b=<base>    env LOOKS=fill,border CLOCKS=100,100.25,100.5,100.78 SIMT=20
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
import { viewGate } from "../../view_gate.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const SIMT = +(process.env.SIMT ?? 20), DSF = 2;
const LOOKS = (process.env.LOOKS ?? "fill,border").split(",");
const CLOCKS = (process.env.CLOCKS ?? "100,100.25,100.5,100.78").split(",").map(Number);
const LQ = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const lines = [];
const say = (s) => { console.log(s); lines.push(s); };
async function redraws(page) {
  for (let k = 0; k < 3; k++) {
    const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
    await sleep(400);
  }
}
async function run(b, look) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => say(`[${b.tag} ${look}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  const url = `${b.base}/?${LQ}&tlk=${look}&prp=off&phw=0&fw=0&bg=none&snd=none&rp=gf&gfh=1`;
  // K1456 S1e: PRELOAD=1 loads to the first gf pass, then again, so every shot takes the warm path (see stills_tlk.mjs)
  if (process.env.PRELOAD === "1") {
    await page.goto(url, { waitUntil: "load", timeout: 900000 });
    await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 });
  }
  await page.goto(url, { waitUntil: "load", timeout: 900000 });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 });
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); window.__knotLoop?.({ continuous: true }); }, SIMT);
  await sleep(1500);
  await waitViewStill(page);
  const pre = await page.evaluate(() => { const f = window.__knotFabric(); const c = [...f.choiceMoves].sort((a, b) => a.moves - b.moves || a.edge - b.edge)[0]; return { head: f.head, edge: c?.edge, pulses: (window.__knotPulses?.() ?? []).length }; });
  const ok = await page.evaluate((e) => window.__knotTurnMove(e), pre.edge);
  if (!ok) throw new Error(`move e${pre.edge} refused on ${b.tag}`);
  for (let i = 0; i < 150; i++) { await sleep(100); const f = await page.evaluate(() => { const k = window.__knotFabric(); return { a: k.animating, h: k.head }; }); if (!f.a && f.h !== pre.head) break; }
  await sleep(500);
  const post = await page.evaluate(() => ({ head: window.__knotFabric().head, pulses: (window.__knotPulses?.() ?? []).length }));
  const shots = [];
  for (const t of CLOCKS) {
    await page.evaluate((tt) => window.__knotPinClocks(tt), t);
    await sleep(300);
    const view = await waitViewStill(page);
    await redraws(page);
    const d = await page.evaluate(async () => (await window.__knotPhysDump({})).hashes.all);
    const v = await page.evaluate(() => window.__knotView());
    const name = `mv_${look}_${t}_${b.tag}`;
    writeFileSync(join(outDir, `${name}.png`), await page.screenshot({ type: "png" }));
    writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ url, pre, post, t, hash: d, view: v, still: view }));
    shots.push({ t, name, hash: d, view: v, file: join(outDir, `${name}.png`) });
  }
  say(`[${b.tag} ${look}] move e${pre.edge} head ${pre.head}->${post.head} pulses ${pre.pulses}->${post.pulses} view ${shots[0].view.x}/${shots[0].view.y}/${shots[0].view.s}`);
  await page.close();
  return shots;
}
function diff(fa, fb) {
  const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
  if (a.W !== b.W || a.H !== b.H) return { any: -1, over: -1, max: -1 };
  let any = 0, over = 0, max = 0;
  for (let i = 0; i < a.W * a.H; i++) {
    let m = 0;
    for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c]));
    if (m > 0) any++; if (m > 24) over++; if (m > max) max = m;
  }
  return { any, over, max };
}
try {
  for (const look of LOOKS) {
    const S = [];
    for (const b of B) S.push(await run(b, look));
    for (let k = 1; k < CLOCKS.length; k++) { const d = diff(S[0][0].file, S[0][k].file); say(`LIT ${look} ${B[0].tag} t${CLOCKS[0]} vs t${CLOCKS[k]}: px ${d.any}`); }
    for (let i = 1; i < S.length; i++) for (let k = 0; k < CLOCKS.length; k++) {
      const a = S[0][k], c = S[i][k];
      const why = viewGate(a.view, c.view);
      if (why) { say(`REFUSED ${a.name} vs ${c.name}: ${why}`); continue; }
      const d = diff(a.file, c.file);
      say(`PAIR ${a.name} vs ${c.name}: hash ${a.hash === c.hash ? "same" : "DIFF"} px ${d.any} over24 ${d.over} max ${d.max}`);
    }
  }
} finally { await browser.close(); writeFileSync(join(outDir, "pairs.txt"), lines.join("\n") + "\n"); }
