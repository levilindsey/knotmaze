// K1725 s1 step 2: forces each rp=gf path with `gfx=<fault>` and shoots the status line in desktop Chrome
// at phone width (412 px): one shot with the settings sheet open (the line under the build line) and one
// with it closed (the bottom-left stamp, Stats readout on). Prints one line per case: the stamp's gf line,
// the panel's line, the build line, and whether each matched the state the case expects.
//
//   node .claude/probes/K1725/status_shots.mjs <base> <outDir> <profileRoot> [case,...]
//   cases: on, hang (compiling), compile, nogl2, lost, worker, load, none (no rp=gf: no line)
// Each case runs in its own throwaway profile <profileRoot>/<case> (no shared loss count, no program cache).
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , base, outDir, profileRoot, only] = process.argv;
if (!base || !outDir || !profileRoot) { console.error("usage: status_shots.mjs <base> <outDir> <profileRoot> [cases]"); process.exit(2); }
const LINK = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none";
const CASES = {
  on: { q: "&rp=gf", want: /^New renderer: on$/, waitS: 240 },
  hang: { q: "&rp=gf&gfx=hang", want: /^New renderer: (compiling|ready, waiting)/, waitS: 30, hold: 12 },
  compile: { q: "&rp=gf&gfx=compile", want: /^New renderer off: failed \(shader compile: forced by gfx=compile\)/, waitS: 120 },
  nogl2: { q: "&rp=gf&gfx=nogl2", want: /^New renderer off: no WebGL2 context/, waitS: 60 },
  lost: { q: "&rp=gf&gfx=lost", want: /^New renderer off: .*lost/i, waitS: 60 },
  worker: { q: "&rp=gf&gfx=worker", want: /^New renderer off: failed \(worker( channel)?: forced by gfx=worker\)/, waitS: 120 },
  load: { q: "&rp=gf&gfx=load", want: /^New renderer off: failed \(loading its code: forced by gfx=load\)$/, waitS: 60 },
  none: { q: "", want: /^$/, waitS: 0, hold: 8 },
};
const names = (only ?? Object.keys(CASES).join(",")).split(",").filter(Boolean);
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (page) => page.evaluate(() => {
  const stamp = [...document.querySelectorAll("div")].map((e) => e.textContent ?? "").find((t) => /^P\d/.test(t)) ?? "";
  const lines = stamp.split("\n");
  const note = document.querySelector(".kp-gf");
  return { stampGf: lines.length > 1 ? lines.slice(1).join(" / ") : "", stampHead: lines[0].slice(0, 60),
    panel: note && !note.hidden ? note.textContent : "", ver: document.querySelector(".kp-ver")?.textContent ?? "",
    fallback: globalThis.__knotGf?.stats?.fallback ?? null };
});
const results = [];
for (const name of names) {
  const c = CASES[name];
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: join(profileRoot, name),
    protocolTimeout: 600000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=480,1000",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
  });
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.showStats", "1"); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2 });
  const url = `${base}/?${LINK}${c.q}`;
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  let s = await read(page);
  while ((Date.now() - t0) / 1000 < c.waitS && !c.want.test(s.stampGf)) { await sleep(500); s = await read(page); }
  if (c.hold) { await sleep(c.hold * 1000); s = await read(page); }
  const tS = ((Date.now() - t0) / 1000).toFixed(1);
  await page.screenshot({ path: join(outDir, `${name}_stamp.png`) });
  await page.click(".kp-menu");
  await sleep(900);
  const s2 = await read(page);
  await page.screenshot({ path: join(outDir, `${name}_panel.png`) });
  const ok = c.want.test(s.stampGf) && c.want.test(s2.panel) && s2.panel === s2.stampGf;
  const r = { name, ok, tS, stampGf: s.stampGf, panel: s2.panel, ver: s2.ver, stampHead: s.stampHead, fallback: s2.fallback, errs: errs.slice(0, 3) };
  results.push(r);
  console.log(`${ok ? "OK  " : "FAIL"} ${name} @${tS}s | stamp: ${s.stampGf || "(none)"} | panel: ${s2.panel || "(none)"} | ${s2.ver}` + (errs.length ? ` | pageerrors ${errs.length}` : ""));
  await browser.close();
}
writeFileSync(join(outDir, "results.json"), JSON.stringify(results, null, 1));
console.log(`${results.filter((r) => r.ok).length}/${results.length} ok`);
