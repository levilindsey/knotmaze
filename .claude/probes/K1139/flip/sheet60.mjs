// K1139 flip: a before | after contact sheet of strips60.mjs frames (one renderer).
//   node sheet60.mjs <out.png> <title> <masterDir> <branchDir> <from> <to> [scale=0.5]
// Rows are frames from..to (inclusive); each row: the frame's ms from the tap (master / branch), master, branch.
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [, , OUTPNG, TITLE, MD, BD, FROM, TO, SC] = process.argv;
const sc = Number(SC || 0.5);
const mm = JSON.parse(readFileSync(join(MD, "meta.json"), "utf8"));
const bm = JSON.parse(readFileSync(join(BD, "meta.json"), "utf8"));
const W = Math.round(mm.clip.width * 3 * sc), H = Math.round(mm.clip.height * 3 * sc);
let rows = "";
for (let i = Number(FROM); i <= Number(TO) && i < mm.frames.length; i++) {
  const a = mm.frames[i], b = bm.frames[i] ?? { ms: NaN };
  rows += `<tr><td class=l>f${i}<br>${a.ms.toFixed(0)} / ${b.ms.toFixed(0)} ms</td>` +
    `<td><img src="${pathToFileURL(resolve(MD, `f${i}.png`)).href}" width=${W} height=${H}></td>` +
    `<td><img src="${pathToFileURL(resolve(BD, `f${i}.png`)).href}" width=${W} height=${H}></td></tr>`;
}
const html = `<!doctype html><meta charset=utf-8><style>body{margin:6px;background:#222;color:#ddd;font:13px sans-serif}
td{padding:2px;vertical-align:middle}.l{width:90px;text-align:right}img{display:block}</style>
<div>${TITLE} | edge m ${mm.frames.length} frames, clip ${JSON.stringify(mm.clip)} | b clip ${JSON.stringify(bm.clip)}</div>
<table><tr><td></td><td>before (master ${mm.build ?? ""})</td><td>after (branch ${bm.build ?? ""})</td></tr>${rows}</table>`;
const hp = resolve(OUTPNG + ".html");
writeFileSync(hp, html);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--allow-file-access-from-files"] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 2 * W + 120, height: 400, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(hp).href, { waitUntil: "load" });
  await page.screenshot({ path: OUTPNG, fullPage: true });
  console.log(`sheet ${OUTPNG}`);
} finally {
  await browser.close();
}
