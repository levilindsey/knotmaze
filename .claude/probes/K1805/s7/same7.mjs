// K1805 s7 (same7.mjs): one frozen state per link, shot on WebGL (gl) and WebGPU (wg: the link + gfb=wgpu), the final
// canvas (a page screenshot, the DOM chrome hidden unless HIDE=0). The load is the sameness kit's (scripts/gf_same/
// cap.mjs): phw=0, fw=0, snd=none, freeze at SIMT through the parity aligner, the reveal waited out, clocks pinned,
// continuous frames, a bit-still view. For what the kit's scenes do not cover: the background effects (bg=<id>&bgs=0),
// the fog backdrop (xp=fog), the ripple, and the chrome over the knot. The diff is diff7.mjs.
//   node same7.mjs <base> <outDir> <name>=<query> [...]     -> <outDir>/<name>_<tag>.png + .json
//   env PROFILE=<dir> (required)  TAGS=gl,wg  SIMT=40  W=1200 H=800 DSF=2  HIDE=1
//       RIPPLE=<look>:<t>[:<chain>:<ctrl>]  a pluck's ripple (strength 1, the pluck's own gain 0) at chain/ctrl (0:8),
//       its clock held at t seconds, then frames until gf's WebGPU composite has drawn it (rippleComps)
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";

const [base, outDir, ...pairs] = process.argv.slice(2);
if (!base || !outDir || !pairs.length) { console.error("usage: same7.mjs <base> <outDir> <name>=<query>..."); process.exit(2); }
const W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800), DSF = +(process.env.DSF ?? 2), SIMT = +(process.env.SIMT ?? 40);
const TAGS = (process.env.TAGS ?? "gl,wg").split(",").filter(Boolean);
const PROFILE = process.env.PROFILE;
if (!PROFILE) { console.error("PROFILE= required"); process.exit(2); }
const RIP = process.env.RIPPLE ? process.env.RIPPLE.split(":") : null;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const say = (m) => console.log(`${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`);
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: PROFILE, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
let bad = 0;
try {
  for (const pr of pairs) for (const tag of TAGS) {
    const k = pr.indexOf("=");
    const name = pr.slice(0, k), q = pr.slice(k + 1);
    const wg = tag === "wg";
    const page = await browser.newPage();
    const errs = [];
    let lost = 0;
    page.on("pageerror", (e) => errs.push("pageerror " + e.message));
    page.on("console", (m) => { const t = m.text(); if (m.type() === "error" || /K1805|webgpu|WebGPU/.test(t)) errs.push(`console.${m.type()} ${t.slice(0, 300)}`); });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
    await page.evaluateOnNewDocument((clear) => { window.__knotLoopMode = "continuous"; try { if (clear) localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} }, /daily/.test(q));
    await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
    const url = `${base}/?${q}&snd=none&phw=0&fw=0${wg ? "&gfb=wgpu" : ""}`;
    try {
      await page.goto(url, { waitUntil: "load", timeout: 600000 });
      await page.evaluate(() => { const c = document.querySelector("canvas"); c?.addEventListener("webglcontextlost", () => { window.__s7lost = (window.__s7lost ?? 0) + 1; }); });
      await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 600000, polling: 300 });
      await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: 600000, polling: 300 });
      if (wg) await page.waitForFunction(() => (globalThis.__knotGfWg?.comps ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: 600000, polling: 300 });
      await alignFreezeParity(page, SIMT);
      await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); }, SIMT);
      await page.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 });
      await page.evaluate(() => {
        if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
        window.__knotLoop?.({ continuous: true });
      });
      await sleep(2500);
      await waitViewStill(page);
      await page.mouse.move(W - 2, H - 2);
      let rip = null;
      if (RIP) {
        const [look, t, chain = "0", ctrl = "8"] = RIP;
        const r0 = await page.evaluate(() => globalThis.__knotGfWg?.rippleComps ?? 0);
        rip = await page.evaluate((lk, tt, ch, ct) => {
          const ok = window.__knotPluck(ch, ct, { ripple: 1, rippleLook: lk, gain: 0 });
          return { ok: !!ok, ...window.__knotRipple({ paused: true, t: tt }) };
        }, look, +t, +chain, +ctrl);
        await sleep(800);
        rip.rippleComps = (await page.evaluate(() => globalThis.__knotGfWg?.rippleComps ?? 0)) - r0;
        // s7b: under the key, wait (5 s cap) until the bent composite has drawn, then 10 more frames' worth
        if (wg && rip.rippleComps === 0) {
          const t1 = Date.now();
          while (Date.now() - t1 < 5000 && (await page.evaluate(() => globalThis.__knotGfWg?.rippleComps ?? 0)) - r0 === 0) await sleep(100);
          rip.waitMs = Date.now() - t1;
          await sleep(200);
          rip.rippleComps = (await page.evaluate(() => globalThis.__knotGfWg?.rippleComps ?? 0)) - r0;
        }
        rip.after = await page.evaluate(() => window.__knotRipple({}));
      }
      // s7b: UNDER=0 hides the under-weave layer (fabric.underContainer: the head glow, the reveal halo; the world
      // root's child just below the ribbon renderer's root, app/scene.ts) in both builds
      if (process.env.UNDER === "0") {
        const hid = await page.evaluate(() => {
          const rr = window.__knotRenderer().root; const p = rr.parent; const i = p ? p.children.indexOf(rr) : -1;
          const u = i > 0 ? p.children[i - 1] : null; if (!u) return null; u.renderable = false; return u.children.length;
        });
        say(`${name}_${tag}: under-weave layer hidden (${hid} children)`);
      }
      // s9b: PLOV=0 hides the pluck overlay's layer (PluckOverlay.layer, over the knot on Pixi's canvas) in both builds
      if (process.env.PLOV === "0") {
        const pl = await page.evaluate(() => {
          const l = window.__knotRenderer().pluckHost?.plucks?.layer; if (!l) return null; l.renderable = false;
          return { children: l.children.length, active: window.__knotRenderer().pluckHost.plucks.activeCount };
        });
        say(`${name}_${tag}: pluck overlay hidden ${JSON.stringify(pl)}`);
      }
      await page.evaluate(() => { window.__knotRenderer().update(); });
      await sleep(400);
      if (process.env.HIDE !== "0") await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) if (el.tagName !== "CANVAS" && !el.querySelector("canvas")) el.style.visibility = "hidden"; });
      await sleep(400);
      writeFileSync(join(outDir, `${name}_${tag}.png`), await page.screenshot({ type: "png" }));
      const st = await page.evaluate(async () => {
        const d = await window.__knotPhysDump({});
        const s = globalThis.__knotGfWg;
        const b = globalThis.__knotBackground?.() ?? null;
        return { hash: d.hashes.all, simTime: d.simTime, view: window.__knotView(), backend: globalThis.__knotGfBackend ?? null, lost: window.__s7lost ?? 0,
          wg: s ? { fail: s.fail ?? null, comps: s.comps, draws: s.draws, bgPasses: s.bgPasses, bgComps: s.bgComps, rippleComps: s.rippleComps, misses: s.misses } : null,
          gf: globalThis.__knotGf?.stats ? { passes: globalThis.__knotGf.stats.passes, composites: globalThis.__knotGf.stats.composites } : null,
          bg: b ? { id: b.id, active: b.active, program: b.program, speed: b.speed, drifting: b.drifting } : null };
      });
      lost = st.lost;
      const rec = { name, tag, url, ...st, rip, errs };
      writeFileSync(join(outDir, `${name}_${tag}.json`), JSON.stringify(rec, null, 1));
      say(`${name}_${tag}: backend ${st.backend} hash ${st.hash} sim ${st.simTime} view ${JSON.stringify(st.view)} bg ${JSON.stringify(st.bg)} wg ${JSON.stringify(st.wg)} gf ${JSON.stringify(st.gf)} lost ${lost}${rip ? " rip " + JSON.stringify(rip) : ""} errs ${errs.length}`);
      for (const e of errs.slice(0, 6)) say(`  ${e}`);
      if (wg && st.backend !== "wgpu") bad++;
    } catch (e) {
      bad++;
      say(`${name}_${tag}: FAILED ${String(e).slice(0, 300)}`);
      for (const x of errs.slice(0, 6)) say(`  ${x}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
process.exit(bad ? 1 : 0);
