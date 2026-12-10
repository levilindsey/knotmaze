// K1764 s1: the no-extension path on the desktop (`gfx=nokhr`: gf_pass runs its queue as on a context without
// KHR_parallel_shader_compile). One headed, off-screen, hardware-GPU Chrome on one fresh profile; per case a load,
// then the case's actions (walk = moves through __knotTurnMove, the traveled path's highlight; pluck = __knotPluck),
// a JPEG after each step, and gf's facts at each: passes, the status line, fallback, noKhr, pending, and which
// programs the queue compiled (set:kind). Exit 1 when gf stops drawing, falls back, or a page error / context loss.
//   node nokhr_modes.mjs <outDir> <profileDir> <base> [cases]   cases: look,explore,fire,khr (default all)
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , outDir, profileDir, base, casesS] = process.argv;
const A4 = "4.FGH1HtvQeDjm6e4BII";
const CASES = {
  look: { q: `${A4}&snd=none&gfx=nokhr`, steps: ["rest", "walk", "pluck"] },
  explore: { q: `7&am=instant&xp=threads&snd=none&gfx=nokhr`, steps: ["rest", "walk", "pluck"] },
  fire: { q: `7&am=instant&gm=burn&snd=none&gfx=nokhr`, steps: ["rest", "walk", "wait"] },
  khr: { q: `${A4}&snd=none`, steps: ["rest", "walk", "pluck"] },
};
const names = (casesS || "look,explore,fire,khr").split(",");
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1260,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
let bad = 0;
const out = [];
try {
  for (const name of names) {
    const C = CASES[name];
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
    await page.evaluateOnNewDocument(() => {
      addEventListener("webglcontextlost", () => { globalThis.__k1764lost = (globalThis.__k1764lost ?? 0) + 1; }, true);
    });
    await page.goto(`${base}/?${C.q}`, { waitUntil: "domcontentloaded" });
    const facts = () => page.evaluate(() => {
      const G = globalThis.__knotGf, s = G?.stats ?? {}, c = G?.compileLog ?? {};
      const l = document.getElementById("knot-loading");
      return { passes: s.passes ?? 0, fallback: s.fallback ?? "", cw: s.compileWorker ?? "", noKhr: c.noKhr ?? null, pending: !!c.pending, rv: !!c.rv,
        loader: l ? l.style.opacity : "none", progs: (c.pass ?? []).map((e) => `${e.set}:${e.kind}`).join(" "), lost: globalThis.__k1764lost ?? 0,
        stamp: (document.body.innerText.match(/New renderer[^\n]*/) ?? [""])[0] };
    });
    const t0 = Date.now();
    let f;
    for (;;) {
      f = await facts();
      if (f.passes > 0 && f.loader === "0" && !f.rv && !f.pending) break;
      if (Date.now() - t0 > 180000) { f.timeout = true; break; }
      await sleep(250);
    }
    await sleep(2500);
    const row = { name, q: C.q, readyS: (Date.now() - t0) / 1000, steps: [] };
    for (const st of C.steps) {
      const p0 = (await facts()).passes;
      if (st === "walk") {
        for (let i = 0; i < 4; i++) {
          await page.evaluate(() => { const F = globalThis.__knotFabric?.(); const ch = F?.choices ?? []; const pick = ch.find((c) => !c.farDeadEnd) ?? ch[0]; if (pick) globalThis.__knotTurnMove(pick.edge); });
          await sleep(700);
        }
        await sleep(1500);
      } else if (st === "pluck") {
        await page.evaluate(() => globalThis.__knotPluck?.(0, 12, {}));
        await sleep(350);
      } else if (st === "wait") await sleep(4000);
      const g = await facts();
      const shot = join(outDir, `${name}_${st}.jpg`);
      await page.screenshot({ path: shot, type: "jpeg", quality: 60 });
      const fab = await page.evaluate(() => { const F = globalThis.__knotFabric?.(); return { path: F?.pathEdges?.length ?? -1, fire: !!F?.fire }; });
      const ok = !g.timeout && g.passes > p0 && !g.fallback && g.lost === 0 && /New renderer: on/.test(g.stamp);
      if (!ok) bad++;
      row.steps.push({ st, ok, dPasses: g.passes - p0, ...g, ...fab, shot });
    }
    row.errs = errs;
    if (errs.length) bad++;
    out.push(row);
    for (const s of row.steps) console.log(`${name} ${s.st}: ${s.ok ? "OK" : "BAD"} +${s.dPasses} passes, noKhr ${s.noKhr}, cw "${s.cw}", path ${s.path}, fire ${s.fire}, progs [${s.progs}] ${s.stamp}${s.fallback ? " FB " + s.fallback : ""}${s.lost ? " LOST" : ""}`);
    if (errs.length) console.log(`${name} page errors: ${errs.join(" | ")}`);
    await page.close();
  }
} finally {
  writeFileSync(join(outDir, "nokhr_modes.json"), JSON.stringify(out, null, 1));
  await browser.close();
}
console.log(bad ? `FAIL ${bad}` : "PASS");
process.exit(bad ? 1 : 0);
