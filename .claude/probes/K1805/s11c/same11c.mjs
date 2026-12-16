// K1805 s11a (same11.mjs): s9d's same9d.mjs under the keys s11a compares. Tags: gl (the plain link: today's WebGL),
// gk (&gfb=gl), au (&gfb=auto: on a profile with no record, WebGPU), wg (&gfb=wgpu). An au load waits like wg (its
// first WebGPU composite) unless it chose WebGL. Each record adds the backend's why. Scenes added (env):
//   REVPIN=<frac>   the intro reveal pinned at frac of its duration as soon as it exists (renderer.revealPin), so the
//                   shot is a reveal mid-way (its wait-out is skipped);
//   PANEL=1         the panel open (knotmaze.panelOpen 1: the view clamps beside it; the DOM stays hidden unless HIDE=0);
//   RESIZE=WxH      after the freeze, the viewport resized to W x H (same DSF), then the view waited still (s11c:
//                   REPIN=1 pins the clocks again after it, which redraws WebGL's backdrop the first pin froze);
//   TABHIDE=<ms>    after the freeze, a second tab brought to the front for ms (document.hidden, counted), then this one.
// K1805 s9d (same9d.mjs): s9c's same9c.mjs with a third tag, wgr: the link + gfb=wgpu + gfw=rgba (the canvas forced to
// rgba8unorm, Android's preferred format), and the WebGPU canvas format recorded (wg.format). wg against wgr is s9d's
// rgba8unorm against bgra8unorm check (diff9d.mjs A=wg B=wgr).
// K1805 s9c (same9c.mjs): s7's same7.mjs with
//   - UNDER=0 / PLOV=0 hiding by `visible = false` (gf_app's underHide / plovFrame own the layers' `renderable` under
//     the key, so s7's renderable hide was undone there; both builds honour `visible`);
//   - RIPPLE=<look>:<t>:head  the ripple on the thread point nearest the head glow (fabric.glowSprite), chain and ctrl
//     found in the page and recorded (rip.head);
//   - PLUCK=<gain>:<holdMs>[:<t>]  the pluck at that gain (default 0, s7's), its clock stopped holdMs after it starts, with <t>: pinned to t s (ghost phase 0); RIPPLE=none:0 plucks with no ripple
//     (renderer.tickPlucks no-op'd): a mid-pluck frame, the same state in both builds;
//   - gf's s9c counters recorded (gf.povFrames, wg.bentImages / povDraws / povCopies).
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
const say = (m) => console.log(`${new Date().toTimeString().slice(0, 8)} ${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`);
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: PROFILE, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ...(process.env.FLAGS ? process.env.FLAGS.split(" ").filter(Boolean) : [])], // s11a: FLAGS (task 5: --disable-features=WebGPU)
});
let bad = 0;
try {
  for (const pr of pairs) for (const tag of TAGS) {
    const k = pr.indexOf("=");
    const name = pr.slice(0, k), q = pr.slice(k + 1);
    const wg = tag === "wg" || tag === "wgr" || tag === "au";
    const key = tag === "au" ? "&gfb=auto" : tag === "gk" ? "&gfb=gl" : tag === "wg" || tag === "wgr" ? "&gfb=wgpu" : "";
    const tNew = Date.now();
    const page = await browser.newPage();
    say(`${name}_${tag}: newPage ${((Date.now() - tNew) / 1000).toFixed(2)} s`);
    const errs = [];
    let lost = 0;
    page.on("pageerror", (e) => errs.push("pageerror " + e.message));
    page.on("console", (m) => { const t = m.text(); if (m.type() === "error" || /K1805|webgpu|WebGPU/.test(t)) errs.push(`console.${m.type()} ${t.slice(0, 300)}`); });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
    // s11a: NOGPU=1 takes navigator.gpu away (Chrome 158 keeps it under --disable-features=WebGPU and --disable-blink-features=WebGPU)
    if (process.env.NOGPU === "1") await page.evaluateOnNewDocument(() => { Object.defineProperty(Navigator.prototype, "gpu", { get: () => undefined, configurable: true }); });
    await page.evaluateOnNewDocument((clear, panel) => {
      window.__knotLoopMode = "continuous";
      try { if (clear) localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", panel ? "1" : "0"); } catch {}
      window.__s11hid = 0;
      document.addEventListener("visibilitychange", () => { if (document.hidden) window.__s11hid++; });
    }, process.env.NOCLEAR === "1" ? false : /daily/.test(q), process.env.PANEL === "1");
    await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
    say(`${name}_${tag}: page ready ${((Date.now() - tNew) / 1000).toFixed(2)} s after newPage began`);
    // s11c: KEYS replaces the kit's keys (default "&snd=none&phw=0&fw=0"); NOCLEAR=1 keeps localStorage on daily links
    const KEYS = process.env.KEYS ?? "&snd=none&phw=0&fw=0";
    const url = `${base}/?${q}${KEYS}${key}${tag === "wgr" ? "&gfw=rgba" : ""}`;
    let extra = {};
    // s11c: phase marks (s since this load's goto) and the record before the load
    const tL = Date.now(); const ph = {}; const mark = (k) => { ph[k] = +((Date.now() - tL) / 1000).toFixed(2); };
    try {
      await page.goto(url, { waitUntil: "load", timeout: 600000 });
      mark("load");
      extra.recBefore = await page.evaluate(() => { try { return localStorage.getItem("knotmaze.gfWgpu"); } catch { return "err"; } });
      await page.evaluate(() => { const c = document.querySelector("canvas"); c?.addEventListener("webglcontextlost", () => { window.__s7lost = (window.__s7lost ?? 0) + 1; }); });
      await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 600000, polling: 300 });
      mark("state");
      await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: 600000, polling: 300 });
      mark("pass1");
      if (wg) await page.waitForFunction(() => (globalThis.__knotGfWg?.comps ?? 0) > 0 || !!globalThis.__knotGfWg?.fail || globalThis.__knotGfBackend === "gl", { timeout: 600000, polling: 300 });
      mark("comp1");
      extra.early = await page.evaluate(() => { const s = globalThis.__knotGfWg; return { now: performance.now(), backend: globalThis.__knotGfBackend ?? null,
        wg: s ? { startAt: s.startAt, adapterAt: s.adapterAt, deviceAt: s.deviceAt, firstDrawAt: s.firstDrawAt, firstCompAt: s.firstCompAt,
          jobs: (s.jobs ?? []).map((j) => [j.kind, Math.round(j.at), j.from, Math.round(j.readyAt ?? -1)]) } : null,
        rec: (() => { try { return localStorage.getItem("knotmaze.gfWgpu"); } catch { return "err"; } })() }; });
      say(`${name}_${tag}: phases ${JSON.stringify(ph)} early ${JSON.stringify(extra.early).slice(0, 900)}`);
      if (process.env.REVPIN) {
        await page.waitForFunction(() => !!window.__knotReveal?.(), { timeout: 60000, polling: 50 });
        extra.revpin = await page.evaluate((f) => {
          const r0 = window.__knotReveal(); const t = f * r0.duration;
          return { at: r0.clock, t, duration: r0.duration, ok: window.__knotRenderer().revealPin(t) };
        }, +process.env.REVPIN);
        say(`${name}_${tag}: reveal pinned ${JSON.stringify(extra.revpin)}`);
      }
      mark("revpin");
      await alignFreezeParity(page, SIMT);
      mark("align");
      await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); }, SIMT);
      mark("step");
      if (!process.env.REVPIN) await page.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 });
      mark("reveal");
      await page.evaluate(() => {
        if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
        window.__knotLoop?.({ continuous: true });
      });
      await sleep(2500);
      await waitViewStill(page);
      await page.mouse.move(W - 2, H - 2);
      if (process.env.RESIZE) {
        const [rw, rh] = process.env.RESIZE.split("x").map(Number);
        await page.setViewport({ width: rw, height: rh, deviceScaleFactor: DSF });
        await sleep(1500);
        // s11c: the pin replaced the backdrop layer's tick (__knotPinClocks: L.tick = () => false), and resize() only
        // marks the layer dirty for tick to redraw, so WebGL's resized backdrop stayed empty (rszc's first gl shot had
        // no paper). REPIN=1 pins again after the resize: the pin redraws the layer (L.renderTexture()) at clock 40.
        if (process.env.REPIN === "1") extra.repin = await page.evaluate(() => !!(window.__knotPinClocks && window.__knotPinClocks(100)));
        await waitViewStill(page);
        await page.mouse.move(rw - 2, rh - 2);
        extra.resize = await page.evaluate(() => ({ w: innerWidth, h: innerHeight, canvas: [...document.querySelectorAll("canvas")].map((c) => [c.width, c.height]) }));
        say(`${name}_${tag}: resized ${JSON.stringify(extra.resize)}`);
      }
      if (process.env.TABHIDE) {
        const p2 = await browser.newPage();
        await p2.bringToFront();
        await sleep(+process.env.TABHIDE);
        const during = await page.evaluate(() => ({ hidden: document.hidden, count: window.__s11hid }));
        await page.bringToFront();
        await p2.close();
        await sleep(1500);
        await waitViewStill(page);
        extra.tabhide = { during, after: await page.evaluate(() => ({ hidden: document.hidden, count: window.__s11hid })) };
        say(`${name}_${tag}: tab hidden and shown ${JSON.stringify(extra.tabhide)}`);
      }
      let rip = null;
      if (RIP) {
        const [look, t, chain = "0", ctrl = "8"] = RIP;
        const [pgain = "0", hold = "-1", ppin = ""] = (process.env.PLUCK ?? "").split(":");
        const r0 = await page.evaluate(() => globalThis.__knotGfWg?.rippleComps ?? 0);
        // s9c: chain "head" = the thread point nearest the head glow on screen (ctrl steps of 0.25)
        const head = chain !== "head" ? null : await page.evaluate(() => {
          const R = window.__knotRenderer(), F = window.__knotFabricRenderer(), ps = window.__knotPS();
          const g = F?.glowSprite?.getGlobalPosition?.(); if (!g) return null;
          let best = null;
          for (let c = 0; c < ps.chains.length; c++) {
            const n = ps.chains[c].length;
            for (let k = 0; k < n; k += 0.25) {
              const p = R.pluckPoint(c, { ctrl: k }); if (!p) break;
              const s = R.root.toGlobal(p); const d = Math.hypot(s.x - g.x, s.y - g.y);
              if (!best || d < best.d) best = { chain: c, ctrl: k, d, sx: s.x, sy: s.y };
            }
          }
          return { glow: { x: g.x, y: g.y, visible: F.glowSprite.visible, alpha: F.glowSprite.alpha }, ...best };
        });
        const ch = head ? head.chain : +chain, ct = head ? head.ctrl : +ctrl;
        // s9c: look "none" = the pluck alone, no ripple (the overlay stays on Pixi's canvas in both builds)
        rip = await page.evaluate((lk, tt, ch, ct, gn) => {
          if (lk === "none") return { ok: !!window.__knotPluck(ch, ct, { gain: gn }), count: 0 };
          const ok = window.__knotPluck(ch, ct, { ripple: 1, rippleLook: lk, gain: gn });
          return { ok: !!ok, ...window.__knotRipple({ paused: true, t: tt }) };
        }, look, +t, ch, ct, +pgain);
        rip.head = head; rip.chain = ch; rip.ctrl = ct; rip.gain = +pgain;
        // s9c: stop the pluck's clock holdMs in (a mid-pluck frame); PLUCK's third field pins every live pluck's
        // clock to that many seconds and the strobe ghost's phase to 0 (Math.random steps it), the same state in
        // both builds; each lobe's ghost phase and the whole term's (Math.random at the pluck's add) are pinned too
        if (+hold >= 0) {
          await sleep(+hold);
          rip.pluckHeld = await page.evaluate((pt) => {
            const R = window.__knotRenderer(), P = R.pluckHost.plucks;
            let pinned = null;
            if (pt !== "") {
              P.ghostPhase = 0; P.ghostClock = 0;
              pinned = P.active.map((p) => {
                const was = p.t; p.t = +pt;
                if (p.W0 > 0) p.wPhase = 1.1;
                p.lobes.forEach((l, k) => { l.phase = 0.7 + 0.9 * k; });
                return was;
              });
              P.tick(0);
            }
            R.tickPlucks = () => {};
            return { active: window.__knotPluckState?.()?.active?.length ?? null, pinned };
          }, ppin);
        }
        await sleep(800);
        rip.rippleComps = (await page.evaluate(() => globalThis.__knotGfWg?.rippleComps ?? 0)) - r0;
        // s7b: under the key, wait (5 s cap) until the bent composite has drawn, then 10 more frames' worth
        if (wg && rip.rippleComps === 0 && look !== "none") {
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
          const u = i > 0 ? p.children[i - 1] : null; if (!u) return null; u.visible = false; return u.children.length;
        });
        say(`${name}_${tag}: under-weave layer hidden (${hid} children)`);
      }
      // s9b: PLOV=0 hides the pluck overlay's layer (PluckOverlay.layer, over the knot on Pixi's canvas) in both builds
      if (process.env.PLOV === "0") {
        const pl = await page.evaluate(() => {
          const l = window.__knotRenderer().pluckHost?.plucks?.layer; if (!l) return null; l.visible = false;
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
        return { hash: d.hashes.all, simTime: d.simTime, view: window.__knotView(), backend: globalThis.__knotGfBackend ?? null, why: globalThis.__knotGfBackendWhy ?? null,
          reveal: window.__knotReveal?.() ?? null, lost: window.__s7lost ?? 0,
          wg: s ? { fail: s.fail ?? null, format: s.format, comps: s.comps, draws: s.draws, bgPasses: s.bgPasses, bgComps: s.bgComps, rippleComps: s.rippleComps, misses: s.misses,
            bentImages: s.bentImages, povDraws: s.povDraws, povCopies: s.povCopies, underDraws: s.underDraws } : null,
          gf: globalThis.__knotGf?.stats ? { passes: globalThis.__knotGf.stats.passes, composites: globalThis.__knotGf.stats.composites, povFrames: globalThis.__knotGf.stats.povFrames } : null,
          bg: b ? { id: b.id, active: b.active, program: b.program, speed: b.speed, drifting: b.drifting } : null };
      });
      lost = st.lost;
      mark("shot");
      extra.ph = ph;
      extra.recAfter = await page.evaluate(() => { try { return localStorage.getItem("knotmaze.gfWgpu"); } catch { return "err"; } });
      say(`${name}_${tag}: phases ${JSON.stringify(ph)} recBefore ${extra.recBefore} recAfter ${extra.recAfter}`);
      const rec = { name, tag, url, ...st, rip, extra, errs };
      writeFileSync(join(outDir, `${name}_${tag}.json`), JSON.stringify(rec, null, 1));
      say(`${name}_${tag}: backend ${st.backend} (${String(st.why).slice(0, 60)}) hash ${st.hash} sim ${st.simTime} view ${JSON.stringify(st.view)} bg ${JSON.stringify(st.bg)} wg ${JSON.stringify(st.wg)} gf ${JSON.stringify(st.gf)} lost ${lost}${rip ? " rip " + JSON.stringify(rip) : ""} errs ${errs.length}`);
      for (const e of errs.slice(0, 6)) say(`  ${e}`);
      if (wg && st.backend !== "wgpu" && !process.env.FLAGS && process.env.NOGPU !== "1") bad++; // s11a: under FLAGS (no WebGPU) auto is meant to pick gl
      if (Object.keys(extra).length) say(`  extra ${JSON.stringify(extra).slice(0, 400)}`);
    } catch (e) {
      bad++;
      say(`${name}_${tag}: FAILED ${String(e).slice(0, 300)}`);
      for (const x of errs.slice(0, 6)) say(`  ${x}`);
    }
    const tClose = Date.now();
    await page.close();
    say(`${name}_${tag}: page.close ${((Date.now() - tClose) / 1000).toFixed(2)} s`);
  }
} finally {
  await browser.close();
}
process.exit(bad ? 1 : 0);
