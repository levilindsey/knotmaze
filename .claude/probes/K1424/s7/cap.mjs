// K1424 s1 (copied to s2): one walk, one renderer, same-state captures for the route-band measure.
//   node cap.mjs <origin> <outDir> <maze> <today|gf> [moves]
// Loads the maze link (pulses off: pr=0, snd=none, am=instant, phw=0 so loads agree),
// walks <moves> cheapest-choice moves (k1387_play's walk, as 26C), pins clocks, freezes
// the fabric's per-frame re-declare, then shoots:
//   on.png      the walked state as declared (bands on)
//   nogold.png  the same state with spans, caps, routes and traveled all [] (no gold at all)
//   off.png     the same paint with routes [] only (26C's off frame)
// census.json: walk, stamp, per routed junction its screen centre (today: joinery's
// fieldProbe; gf: CENSUS env = a today census.json of the same walk) and its routes.
// Hold the perf lock around it (pixel-exact captures). Throwaway profile under %TEMP%.
import puppeteer from "puppeteer-core";
import { join } from "node:path";
import { mkdirSync, writeFileSync, rmSync, readFileSync } from "node:fs";

const [, , origin, outDir, maze, mode, movesArg] = process.argv;
const MAZES = {
  // K1424 s7: gfh=1 (the gf configuration; K1745 turns it on everywhere): on 25d18a37a gf without it fails to
  // compile (gf_halves.ts uses KXT, which only retryForm defines), so the page never reaches a pass
  s7: "7&am=instant&mt=hunter&gfh=1&snd=none&fw=0&phw=0&pr=0&bgs=0",
  A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none&fw=0&phw=0&pr=0&bgs=0",
  L: "3.FCBQ1H6L4-6NPbeg8HHN09w&xp=off&am=instant&gfh=1&snd=none&fw=0&phw=0&pr=0&bgs=0",
  D_1: "1&xp=off&am=instant&gfh=1&tlk=border&snd=none&fw=0&phw=0&pr=0&bgs=0",
  // A_4 in the fill look: today's band bar for A_4 (today's border look draws A_4 broken)
  A_4f: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none&fw=0&phw=0&pr=0&bgs=0&tlk=fill",
};
const moves = movesArg === undefined ? 8 : Number(movesArg);
mkdirSync(outDir, { recursive: true });
// BIG=1 (A_4, L): a 2400x1600 viewport, so the fit camera draws those mazes at about seed 7's scale
const BIG = process.env.BIG === "1" && maze !== "s7";
const VW = BIG ? 2400 : 1200, VH = BIG ? 1600 : 800;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const url = `${origin}/?${MAZES[maze]}${mode === "gf" ? "&rp=gf" : ""}`;
const profileDir = process.env.PROFILE || join(process.env.TEMP, `k1424s7-prof-${process.pid}`);
const browser = await puppeteer.launch({
  protocolTimeout: 600000,
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: false,
  userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    `--window-size=${VW + 40},${VH + 160}`, "--disable-gpu-watchdog", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const C = { maze, mode, url, moves, errs: [], walk: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  page.on("pageerror", (e) => C.errs.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") C.errs.push(m.text()); });
  // K1424 s6 (K1724): PRELOAD=1 loads the page to its first gf pass, then again, so every shot takes the warm path
  if (process.env.PRELOAD === "1" && mode === "gf") {
    await page.goto(url, { waitUntil: "load", timeout: 600000 });
    await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 600000, polling: 300 });
  }
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  const asleep = async () => {
    for (let i = 0; i < 120; i++) {
      const ok = await page.evaluate(() => { const p = window.__knotPerf?.(); return !!(p && p.state !== "loading" && p.asleep === true); }).catch(() => false);
      if (ok) return;
      await sleep(1000);
    }
    throw new Error("asleep timeout");
  };
  await asleep();
  await page.evaluate(() => window.__knotLoop?.({ continuous: true }));
  for (let i = 0; i < moves; i++) {
    const step = await page.evaluate(() => {
      const f = window.__knotFabric();
      if (f.solved || !f.choices.length) return null;
      const c = [...f.choices].sort((a, b) => a.cost - b.cost || a.edge - b.edge)[0];
      return { edge: c.edge, ok: window.__knotTurnMove(c.edge) };
    });
    if (!step) break;
    C.walk.push(step.edge);
    await page.waitForFunction(() => !window.__knotFabric().animating, { timeout: 30000, polling: 50 });
    await sleep(150);
  }
  await asleep();
  await page.evaluate(() => window.__knotPinClocks(100));
  await page.evaluate(() => { const F = window.__knotFabricRenderer?.(); if (F) F.update = () => {}; });
  await sleep(600);
  const gfStable = async () => {
    if (mode !== "gf") { await sleep(300); return; }
    for (let i = 0; i < 240; i++) {
      const ok = await page.evaluate(() => { const g = globalThis.__knotGf?.stats; return !!(g && g.passes > 0 && !g.fallback); }).catch(() => false);
      if (ok) break;
      if (i === 239) throw new Error("gf never drew a pass (compile/fallback)");
      await sleep(1000);
    }
    let last = "";
    for (let i = 0; i < 24; i++) {
      const s = await page.evaluate(() => { const g = globalThis.__knotGf?.stats; return g ? `${g.rebuilds}|${g.workerBuilds}|${g.threadBuilds}|${g.passes}|${g.stale}` : "none"; });
      if (s === last && i > 0) break;
      last = s;
      await sleep(700);
    }
  };
  const shot = async (name) => {
    await page.evaluate(() => { window.__knotRenderer().update(); window.__knotGf?.redraw?.(); });
    await gfStable();
    await page.evaluate(() => {
      const L = window.__knotBackgroundLayer?.();
      if (L) { L.tick = () => false; L.clock.time = 40; if (L.active) L.renderTexture(); }
    });
    await sleep(500);
    await page.screenshot({ path: join(outDir, `${name}.png`) });
  };
  await page.evaluate(() => { window.__knotRenderer().update(); window.__knotGf?.redraw?.(); });
  await page.evaluate(() => { window.__knotRenderer().rebuildFillets?.(true); window.__knotGf?.redraw?.(); });
  await sleep(800);
  await page.mouse.move(5, 5);
  // census (before the warm-up shot; the state is pinned)
  C.data = await page.evaluate(() => {
    const r = window.__knotRenderer();
    const fp = r.fieldProbe;
    const out = { jn: [] };
    for (const [ji, list] of r.routesByJn) {
      let center = null;
      try { center = fp ? fp.center(ji) : null; } catch { center = null; }
      out.jn.push({ ji, center, decl: list.map((x) => ({ a: `${x.a.chain}:${x.a.slot}:${x.a.dir}`, b: x.b ? `${x.b.chain}:${x.b.slot}:${x.b.dir}` : null })) });
    }
    return out;
  });
  C.view = await page.evaluate(() => window.__knotView());
  C.style = await page.evaluate(() => { const r = window.__knotRenderer(); return { tw: r.style.threadWidth, cw: r.style.casingWidth, cusp: r.cuspRadius }; });
  for (const j of C.data.jn) if (j.center) j.pt = [Math.round(C.view.s * j.center[0] + C.view.x), Math.round(C.view.s * j.center[1] + C.view.y)];
  // K1424 s5: a DEBUG build's route table (band -> disc -> junction); null elsewhere
  C.rt = await page.evaluate(() => { const t = globalThis.__knotGf?.dbgRt; return t ? { bands: t.bands.map((b) => ({ a: b.chainA, b: b.chainB, disc: b.disc })), jn: t.dbgJn ?? [] } : null; }).catch(() => null);
  if (process.env.CENSUS) {
    const T = JSON.parse(readFileSync(process.env.CENSUS, "utf8"));
    const byJi = new Map(T.data.jn.map((j) => [j.ji, j]));
    for (const j of C.data.jn) if (!j.pt && byJi.get(j.ji)?.pt) j.pt = byJi.get(j.ji).pt;
    C.censusFrom = process.env.CENSUS;
    C.walkMatches = JSON.stringify(T.walk) === JSON.stringify(C.walk);
  }
  C.head = await page.evaluate(() => window.__knotFabric().head);
  C.stamp = await page.evaluate(() => document.body.innerText.match(/P\d[^\n]*/)?.[0] ?? null);
  await shot("warm");
  await shot("on");
  await page.evaluate(() => {
    const r = window.__knotRenderer();
    const ps = r.paintState;
    window.__k1424saved = { spans: ps.paintSpans, pulses: ps.paintPulses, caps: ps.paintCaps, routes: ps.paintRoutes, traveled: ps.paintTraveled };
    r.setPaint([], ps.paintPulses, [], [], []);
    r.update();
  });
  await shot("nogold");
  await page.evaluate(() => {
    const r = window.__knotRenderer();
    const s = window.__k1424saved;
    r.setPaint(s.spans, s.pulses, s.caps, [], s.traveled);
    r.update();
  });
  await shot("off");
  await page.evaluate(() => {
    const r = window.__knotRenderer();
    const s = window.__k1424saved;
    r.setPaint(s.spans, s.pulses, s.caps, s.routes, s.traveled);
    r.update();
  });
  await shot("on2");
  C.gf = await page.evaluate(() => { const g = globalThis.__knotGf?.stats; return g ? { passes: g.passes, fallback: g.fallback } : null; });
} catch (e) {
  C.errs.push(`probe: ${e.message}`);
} finally {
  await browser.close();
  if (!process.env.PROFILE) try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
writeFileSync(join(outDir, "census.json"), JSON.stringify(C, null, 1));
console.log(`${maze} ${mode} walk ${C.walk.join(",")} jn ${C.data?.jn?.length} pts ${C.data?.jn?.filter((j) => j.pt).length} stamp ${C.stamp} gf ${JSON.stringify(C.gf)} errs ${C.errs.length}`);
if (C.errs.length) console.log(C.errs.slice(0, 5).join("\n").slice(0, 800));
