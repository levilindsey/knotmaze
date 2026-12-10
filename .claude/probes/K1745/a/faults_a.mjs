// K1745 a: what the player sees on each gf failure path after the flip. One headed Chrome, one profile (warmed by
// a plain load first), the bare link plus `gfx=<fault>` per case; a 400 ms timeline of the page's state (gf's
// status line from the stamp, the hold note / failure card, the loader, the ribbon root, gf's passes), printed
// when it changes, and a screenshot at the end. Case `restore`: a plain load, then the app canvas's context is
// lost and restored (WEBGL_lose_context) once gf draws.
//   node faults_a.mjs <outDir> <profileDir> <base> [cases] [secs]
//     cases: comma list, default warm,compile,compile1,nogl2,lost,worker,load,load1,hang,restore
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , outDir, profileDir, base, casesS, secsS] = process.argv;
const CASES = (casesS || "warm,compile,compile1,nogl2,lost,worker,load,load1,hang,restore").split(",");
const SECS = +(secsS || 40);
const LINK = "4.FGH1HtvQeDjm6e4BII";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1260,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const state = () => {
  const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? "";
  const gfAt = stamp.indexOf("gf");
  const note = document.getElementById("gf-hold-note");
  const ld = document.getElementById("knot-loading");
  const shown = (el) => !!el && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden" && +getComputedStyle(el).opacity > 0;
  const r = window.__knotRenderer?.();
  const g = globalThis.__knotGf;
  return {
    gf: gfAt >= 0 ? stamp.slice(gfAt, gfAt + 110) : "(no gf in stamp)",
    note: shown(note) ? note.textContent : null,
    btn: shown(note?.querySelector("button")),
    loader: shown(ld),
    root: r ? `${r.root.visible ? "root on" : "root off"} kids ${r.root.children.slice(0, 2).map((c) => (c.visible ? 1 : 0)).join("")} lean ${r.lean}` : "no renderer",
    passes: g?.stats?.passes ?? null,
    fb: g?.stats?.fallback ?? null,
  };
};
const results = [];
for (const c of CASES) {
  const page = await browser.newPage();
  const logs = [];
  page.on("console", (m) => { const t = m.text(); if (/K1745|K1468|K1550|gf|lost|restor/i.test(t)) logs.push(`${m.type()}: ${t.slice(0, 160)}`); });
  page.on("pageerror", (e) => logs.push(`pageerror: ${e.message.slice(0, 160)}`));
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); sessionStorage.removeItem("knotmaze.gfLosses"); } catch {} });
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
  const fault = ["warm", "restore"].includes(c) ? "" : `&gfx=${c}`;
  const url = `${base}/?${LINK}&snd=none${fault}`;
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  const line = [];
  let last = "";
  let lostAt = 0;
  for (;;) {
    const s = await page.evaluate(state);
    const key = JSON.stringify({ ...s, note: s.note?.replace(/\d+ s\./, "N s.") });
    const t = ((Date.now() - t0) / 1000).toFixed(1);
    if (key !== last) { line.push(`  ${t}s ${JSON.stringify(s)}`); last = key; }
    if (c === "restore" && !lostAt && (s.passes ?? 0) > 0 && !s.loader) {
      await sleep(1500);
      const p0 = await page.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0);
      const ok = await page.evaluate(() => {
        const cv = [...document.querySelectorAll("canvas")].filter((e) => !e.closest("#knot-loading")).sort((a, b) => b.width * b.height - a.width * a.height)[0];
        const gl = cv?.getContext("webgl2");
        const ext = gl?.getExtension("WEBGL_lose_context");
        if (!ext) return false;
        globalThis.__k1745ext = ext; ext.loseContext();
        setTimeout(() => ext.restoreContext(), 1000);
        return true;
      });
      lostAt = Date.now();
      line.push(`  ${t}s LOSE (ext ${ok}) at passes ${p0}; restore in 1 s`);
    }
    if (Date.now() - t0 > SECS * 1000) break;
    if (lostAt && Date.now() - lostAt > 12000) break;
    if (c === "warm" && (s.passes ?? 0) > 0 && !s.loader) { await sleep(2000); break; }
    await sleep(400);
  }
  const fin = await page.evaluate(state);
  await page.screenshot({ path: join(outDir, `fault_${c}.png`) });
  results.push({ c, url, fin, line, logs });
  console.log(`== ${c} (${url.replace(base, "")})`);
  for (const l of line) console.log(l);
  for (const l of logs.slice(0, 12)) console.log(`  log ${l}`);
  console.log(`  END ${JSON.stringify(fin)}`);
  await page.close();
}
writeFileSync(join(outDir, "faults.json"), JSON.stringify(results, null, 1));
await browser.close();
