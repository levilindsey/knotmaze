// K1732 s1: the hold under rp=gf, in desktop Chrome at the Pixel's 411x753 (dsf 2). One throwaway profile per case
// (warm reuses cold's). Polls every 250 ms: the loader's opacity, the hold note, gf's status line (.kp-gf), gf's
// composites, the page state and the reveal clock; shoots at fixed times and in a burst when the loader starts to go.
//
//   node .claude/probes/K1732/hold_shots.mjs <base> <outDir> <profileRoot> <case,...>
//   cases: cold, warm (cold's profile again), hang (button), compile, nogl2, lost, worker, load, none (no rp=gf)
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , base, outDir, profileRoot, only] = process.argv;
if (!base || !outDir || !profileRoot || !only) { console.error("usage: hold_shots.mjs <base> <outDir> <profileRoot> <cases>"); process.exit(2); }
const LINK = "4.FGH1HtvQeDjm6e4BII";
const GF = "&rp=gf&gfh=1";
const CASES = {
  cold: { q: GF, prof: "cold", shotsAt: [5, 30], capS: 900 },
  warm: { q: GF, prof: "cold", shotsAt: [1, 2.5], capS: 120 },
  hang: { q: GF + "&gfx=hang", prof: "hang", shotsAt: [2, 8], capS: 60, button: 9 },
  compile: { q: GF + "&gfx=compile", prof: "compile", shotsAt: [], capS: 180, stats: true },
  nogl2: { q: GF + "&gfx=nogl2", prof: "nogl2", shotsAt: [], capS: 90, stats: true },
  lost: { q: GF + "&gfx=lost", prof: "lost", shotsAt: [], capS: 180, stats: true },
  worker: { q: GF + "&gfx=worker", prof: "worker", shotsAt: [], capS: 180, stats: true },
  load: { q: GF + "&gfx=load", prof: "load", shotsAt: [], capS: 90, stats: true },
  none: { q: "", prof: "none", shotsAt: [1], capS: 60 },
};
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (page) => page.evaluate(() => {
  const ld = document.getElementById("knot-loading");
  const cs = ld ? getComputedStyle(ld) : null;
  const ldOp = cs && cs.visibility !== "hidden" && cs.display !== "none" ? +cs.opacity : 0;
  const note = document.getElementById("gf-hold-note");
  const noteOn = !!note && note.style.display !== "none";
  const g = globalThis.__knotGf?.stats;
  let state = null; try { state = window.__knotPerf?.(1)?.state ?? null; } catch {}
  let rv = null; try { const r = window.__knotReveal?.(); rv = r ? { clock: +(+r.clock).toFixed(3), done: r.done, mode: r.mode } : null; } catch {}
  return { ldOp, noteOn, noteText: noteOn ? note.firstChild?.textContent ?? "" : "", gfLine: document.querySelector(".kp-gf")?.textContent ?? "",
    comps: g?.composites ?? 0, passes: g?.passes ?? 0, state, rv, intro: document.documentElement.classList.contains("km-intro") };
});
const summary = [];
for (const name of only.split(",").filter(Boolean)) {
  const c = CASES[name];
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: join(profileRoot, c.prof),
    protocolTimeout: 1200000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--mute-audio", "--window-position=2200,50", "--window-size=480,900",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
  });
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.evaluateOnNewDocument((stats) => { try { localStorage.setItem("knotmaze.panelOpen", "0"); if (stats) localStorage.setItem("knotmaze.showStats", "1"); } catch {} }, !!c.stats);
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2 });
  const url = `${base}/?${LINK}${c.q}`;
  const t0 = Date.now();
  const el = () => (Date.now() - t0) / 1000;
  const log = [];
  const shot = async (tag, s) => { const f = join(outDir, `${name}_${tag}.png`); await page.screenshot({ path: f }); log.push({ t: +el().toFixed(2), shot: `${name}_${tag}.png`, ...s }); };
  page.goto(url, { waitUntil: "load", timeout: 600000 }).catch((e) => errs.push("goto: " + e.message));
  await sleep(300);
  const pending = [...c.shotsAt];
  let s = null, noteEver = false, noteFirst = null, burst = -1, goneAt = null, firstDrop = null, done = false, pressed = false, seenFull = null;
  while (!done && el() < c.capS) {
    try { s = await read(page); } catch { await sleep(250); continue; }
    if (s.noteOn) { noteEver = true; noteFirst ??= +el().toFixed(2); }
    if (pending.length && el() >= pending[0]) { const at = pending.shift(); await shot(`${String(at).replace(".", "_")}s`, s); }
    if (c.button && !pressed && el() >= c.button) {
      await shot("before_button", s);
      const ok = await page.evaluate(() => { const b = document.querySelector("#gf-hold-note button"); if (!b) return false; b.click(); return true; });
      log.push({ t: +el().toFixed(2), button: ok });
      pressed = true;
    }
    // The loader starting to go, once it has been fully up (it fades in from 0, and the page may still be
    // navigating at first): the drop. Record the state there, then shoot a burst.
    if (s.ldOp >= 0.999) seenFull ??= +el().toFixed(2);
    if (firstDrop === null && seenFull !== null && s.ldOp < 0.999) { firstDrop = { t: +el().toFixed(2), ...s }; burst = 0; }
    if (burst >= 0 && burst < 8) { await shot(`switch_${burst}`, s); burst++; continue; }
    if (firstDrop && goneAt === null && s.ldOp === 0) goneAt = +el().toFixed(2);
    if (burst >= 8 && goneAt !== null) {
      await sleep(3000); s = await read(page); await shot("after3s", s);
      await sleep(12000); s = await read(page); await shot("after15s", s);
      done = true; break;
    }
    log.push({ t: +el().toFixed(2), ...s, noteText: s.noteText ? s.noteText.slice(0, 40) : "" });
    await sleep(250);
  }
  if (!done) { s = await read(page).catch(() => s); await shot("timeout", s ?? {}); }
  const r = { name, done, seenFull, firstDrop, goneAt, noteEver, noteFirst, last: s, errs: errs.slice(0, 4) };
  summary.push(r);
  writeFileSync(join(outDir, `${name}_log.json`), JSON.stringify(log));
  console.log(`${name}: ${done ? "dropped" : "TIMEOUT"} full @${seenFull ?? "-"}s drop @${firstDrop?.t ?? "-"}s gone ${goneAt ?? "-"} | note ${noteEver ? "from " + noteFirst + "s" : "never"} | at drop: comps ${firstDrop?.comps} line "${firstDrop?.gfLine}" state ${firstDrop?.state} rv ${JSON.stringify(firstDrop?.rv)} | last line "${s?.gfLine}" rv ${JSON.stringify(s?.rv)}` + (errs.length ? ` | errs ${errs.length}: ${errs[0].slice(0, 80)}` : ""));
  await browser.close();
}
writeFileSync(join(outDir, `summary_${only.replace(/,/g, "_")}.json`), JSON.stringify(summary, null, 1));
