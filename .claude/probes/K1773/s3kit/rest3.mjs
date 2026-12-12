// K1773 s3: the picture at rest, master against the WASM build. Per link and build: load in-thread (phw=0, the same
// state every load, probes.md K550), wait for the first sleep, freeze, pin every clock (__knotPinClocks), wait for a
// bit-still view, warm the renderer, then the dump's hashes, the view and a shot. compare3.py pairs the shots.
// K1544's repro.mjs asleep recipe (probe params prp=off, fw=0, bg=none), with localStorage cleared per load so a
// daily starts fresh every time.
//   node rest3.mjs <server, e.g. http://localhost:5952> <outDir> <profileDir> [tags=m,w] [links=a4,daily] [rounds=2]
// Headed, real time, off-screen, one kept profile (the caller names and removes it). Run under the perf lock.
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../../view_still.mjs";
import { alignFreezeParity } from "../../freeze_parity.mjs";

const [, , server, outDir, profileDir, ...rest] = process.argv;
const opt = Object.fromEntries(rest.map((s) => s.split("=")));
const TAGS = (opt.tags ?? "m,w").split(",");
const LINKS = { a4: "4.FGH1HtvQeDjm6e4BII", daily: "daily=1" };
const USE = (opt.links ?? "a4,daily").split(",");
const ROUNDS = +(opt.rounds ?? 2);
const SIMT = +(opt.simt ?? 40);
const BLOCK = opt.block === "1"; // block=1: abort every .wasm request (tagged <tag>x in the files)
const PROBE = "&prp=off&phw=0&fw=0&bg=none&snd=none&am=instant";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  console.log(`chrome ${await browser.version()}`);
  for (const link of USE) {
    for (let r = 1; r <= ROUNDS; r++) {
      for (const tag of r % 2 ? TAGS : [...TAGS].reverse()) {
        const page = await browser.newPage();
        if (BLOCK) {
          // The fallback: every .wasm request fails, so the in-thread host must run the JS (and give the same bytes).
          await page.setRequestInterception(true);
          page.on("request", (req) => (/\.wasm(\?|$)/.test(req.url()) ? req.abort() : req.continue()));
        }
        const errs = [];
        page.on("pageerror", (e) => errs.push(String(e).slice(0, 300)));
        await page.evaluateOnNewDocument(() => {
          window.__knotLoopMode = "continuous";
          try { localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
        });
        await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
        const t0 = Date.now();
        await page.goto(`${server}/${tag}/?${LINKS[link]}${PROBE}`, { waitUntil: "load", timeout: 300000 });
        await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 300000, polling: 300 });
        const gf = await page.evaluate(() => !!globalThis.__knotGf);
        if (gf) await page.waitForFunction(() => (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 300000, polling: 300 });
        await page.waitForFunction(() => window.__knotPerf?.()?.asleep === true, { timeout: 300000, polling: 300 });
        const sleptAt = await page.evaluate(() => performance.now());
        const sleptSim = await page.evaluate(async () => (await window.__knotPhysDump()).simTime);
        // One fixed sim time past the sleep on every load (repro.mjs MODE=aligned after its asleep wait).
        await alignFreezeParity(page, SIMT);
        const frozen = await page.evaluate(async (t) => {
          await window.__knotPhysFreeze(true);
          await window.__knotStepUntil(t);
          const pinned = window.__knotPinClocks ? window.__knotPinClocks(100) : false;
          window.__knotLoop?.({ continuous: true });
          const d = await window.__knotPhysDump();
          return { hash: d.hashes.all, simTime: d.simTime, kind: d.kind, pinned };
        }, SIMT);
        await sleep(2500);
        const still = await waitViewStill(page);
        const canRedraw = gf && (await page.evaluate(() => typeof globalThis.__knotGf?.redraw === "function"));
        if (canRedraw) {
          for (let k = 0; k < 3; k++) {
            const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
            await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
            await sleep(600);
          }
        } else {
          const f0 = await page.evaluate(() => window.__knotLoop().frames);
          await page.waitForFunction((f) => window.__knotLoop().frames > f + 6, { timeout: 120000, polling: 200 }, f0);
          await sleep(600);
        }
        const shot = await page.evaluate(async () => {
          const d = await window.__knotPhysDump();
          return { hash: d.hashes.all, hashes: d.hashes, simTime: d.simTime, kind: d.kind, view: window.__knotView(), asleep: window.__knotPerf()?.asleep,
            collision: globalThis.__knotCollision ?? null, stamp: document.title };
        });
        const png = await page.screenshot({ type: "png" });
        const name = `${link}_${tag}${BLOCK ? "x" : ""}_r${r}`;
        writeFileSync(join(outDir, `${name}.png`), png);
        writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ link, tag: `${tag}${BLOCK ? "x" : ""}`, blocked: BLOCK, round: r, gf, canRedraw, sleptAtMs: sleptAt, sleptSim, simt: SIMT, frozen, still, ...shot, errors: errs }, null, 1));
        const c = shot.collision;
        console.log(`${name}: hash ${shot.hash} (freeze ${frozen.hash}) sim ${shot.simTime} ${shot.kind} slept@ ${(sleptAt / 1000).toFixed(2)} s (sim ${sleptSim}) view ${still ? "still" : "UNSETTLED"} coll ${c ? `${c.impl}/${c.firstCallImpl}${c.error ? ` error "${c.error}"` : ""}` : "-"} errs ${errs.length} (${Date.now() - t0} ms)`);
        await page.close();
      }
    }
  }
} finally { await browser.close(); }
