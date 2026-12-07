// K1139 light-on: the strips page. Per stand and renderer, master (before) above the branch (after), 8 frames
// each, labelled with ms from the tap. Then one review shot per block (for viewing).
//   node page.mjs <stripsDir> <pageDir> [m] [b]
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
const [, , SD, PDARG, MT = "m", BT = "b"] = process.argv;
const PD = resolve(PDARG);
mkdirSync(join(PD, "img"), { recursive: true });
const blocks = [];
const STANDS = ["fork3", "x4", "x4flip"]; // x4flip: a side branch's direction flips (the crossfade), stage 2
const TITLE = { x4flip: "x4 · a move that flips side branches (the crossfade)" };
for (const stand of STANDS) for (const rp of ["today", "gf"]) {
  const rows = [];
  for (const [tag, label] of [[MT, "before (master 59eb2e412)"], [BT, "after (k1139-lighton)"]]) {
    const dir = join(SD, `${stand}_${rp}_${tag}`);
    if (!existsSync(join(dir, "meta.json"))) { rows.push(`<div class="row"><div class="lab">${label}: missing</div></div>`); continue; }
    const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
    const cells = meta.frames.map((f, i) => {
      const name = `${stand}_${rp}_${tag}_f${i}.png`;
      copyFileSync(join(dir, `f${i}.png`), join(PD, "img", name));
      return `<figure><img src="img/${name}" alt="${stand} ${rp} ${label} frame ${i}"><figcaption>${f.ms >= 0 ? "+" : ""}${f.ms.toFixed(0)} ms</figcaption></figure>`;
    });
    rows.push(`<div class="row"><div class="lab">${label} · run ${meta.shotEdge} · ${meta.build ?? ""}</div><div class="cells">${cells.join("")}</div></div>`);
  }
  blocks.push(`<section id="${stand}_${rp}"><h2>${TITLE[stand] ?? stand} · ${rp === "gf" ? "rp=gf" : "today's renderer"}</h2>${rows.join("")}</section>`);
}
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pulse Light Strips</title><style>
:root{--bg:#101217;--fg:#e8e8ea;--mut:#9aa0aa;--line:#2a2e36}
@media (prefers-color-scheme: light){:root:not([data-theme="dark"]){--bg:#f6f6f4;--fg:#15171c;--mut:#5a606a;--line:#d6d6d2}}
:root[data-theme="dark"]{--bg:#101217;--fg:#e8e8ea;--mut:#9aa0aa;--line:#2a2e36}
body{background:var(--bg);color:var(--fg);font:14px/1.4 system-ui,sans-serif;margin:0;padding:16px}
h1{font-size:18px;margin:0 0 4px}p{color:var(--mut);margin:0 0 16px;max-width:70ch}
section{border-top:1px solid var(--line);padding:12px 0}h2{font-size:15px;margin:0 0 8px}
.lab{color:var(--mut);font-size:12px;margin:6px 0 2px}.cells{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;overflow-x:auto}
figure{margin:0}img{width:100%;display:block}figcaption{font-size:11px;color:var(--mut);text-align:center}
</style></head><body><h1>K1139: the pulse light across a move</h1>
<p>Real-time frames, x3 crops around the junction the move leaves, from 100 ms before the tap to 1 s after. In each block, master (before) sits above the branch (after).</p>
${blocks.join("\n")}</body></html>`;
writeFileSync(join(PD, "index.html"), html);
// review shots, one per block
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 2400, height: 1200, deviceScaleFactor: 1 });
  await page.goto("file:///" + join(PD, "index.html").replace(/\\/g, "/"), { waitUntil: "load" });
  for (const stand of STANDS) for (const rp of ["today", "gf"]) {
    const el = await page.$(`#${stand}_${rp}`);
    if (el) await el.screenshot({ path: join(PD, `..`, `review_${stand}_${rp}.png`) });
  }
} finally { await browser.close(); }
console.log(`page ${join(PD, "index.html")}`);
