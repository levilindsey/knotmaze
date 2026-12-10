// K1749 s2: a labelled side-by-side sheet of fc9 captures at the same timestamps, for Levi: one column per capture,
// one row per timestamp (the frame on screen then: the last kept frame at or before it), and a last row at the
// capture's first picture (its first frame at or after pic). Each cell says whether html.km-intro (the gate that
// hides the panel chrome) was on at that moment. Rendered as an HTML page and screenshot in headless Chrome.
//   node sheet2.mjs <out.png> <profileDir> <times comma list> <label=captureDir>...
import puppeteer from "puppeteer-core";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const [out, prof, timesArg, ...cols] = process.argv.slice(2);
// s3: a time may be relative to each capture's first picture: "p" (its first frame at or after pic), "p+0.3",
// "p-0.2". Without a "p" entry the first-picture row is appended last, as in s2.
const toks = timesArg.split(",");
if (!toks.includes("p")) toks.push("p");
const times = toks;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const colData = cols.map((c) => {
  const [label, dir] = c.split(/=(.*)/s);
  const { summary, frames } = JSON.parse(readFileSync(join(dir, "fc.json"), "utf8"));
  const file = (i) => join(dir, "frames", `${String(i).padStart(5, "0")}.png`);
  const have = frames.map((f, i) => ({ t: f.t, i })).filter((f) => existsSync(file(f.i)));
  const ki = (summary.ki ?? []).map((s) => s.split(":")).map(([t, v]) => ({ t: +t, v: v === "true" }));
  const gate = (t) => { let v = false; for (const o of ki) if (o.t <= t) v = o.v; return v; };
  const cell = (f, at) => f ? { src: `data:image/png;base64,${readFileSync(file(f.i)).toString("base64")}`, t: f.t, gate: gate(f.t), at } : null;
  const cells = times.map((tok) => {
    if (tok === "p") return cell(have.find((f) => f.t >= summary.pic), summary.pic);
    const t = tok.startsWith("p") ? summary.pic + Number(tok.slice(1)) : Number(tok);
    return cell([...have].reverse().find((f) => f.t <= t), t);
  });
  const kiOff = ki.find((o) => !o.v);
  return { label, cells, pic: summary.pic, up: summary.loaderUpT, chrome: kiOff ? kiOff.t : null };
});
const rows = times.map((tok) => tok === "p" ? "first picture" : tok.startsWith("p") ? `picture ${tok.slice(1)} s` : `${Number(tok).toFixed(1)} s`);
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#1d1d1d;color:#eee;font:14px system-ui,sans-serif}
table{border-collapse:collapse;margin:8px}td,th{padding:4px 6px;vertical-align:top}
th{font-weight:600;text-align:left}img{display:block;width:480px;height:270px;outline:1px solid #555}
.c{font-size:12px;color:#bbb}.on{color:#8fd18f}.off{color:#f0b060}.rl{white-space:nowrap;font-weight:600}
</style><table><tr><th></th>${colData.map((c) => `<th>${esc(c.label)}<div class="c">loader up ${c.up?.toFixed?.(2) ?? "-"} s · chrome shown ${c.chrome?.toFixed?.(2) ?? "-"} s · first picture ${c.pic.toFixed(2)} s</div></th>`).join("")}</tr>
${rows.map((r, k) => `<tr><td class="rl">${r}</td>${colData.map((c) => { const x = c.cells[k]; return x ? `<td><img src="${x.src}"><div class="c">frame at ${x.t.toFixed(2)} s · <span class="${x.gate ? "on" : "off"}">${x.gate ? "chrome hidden (km-intro on)" : "chrome shown (km-intro off)"}</span></div></td>` : "<td>-</td>"; }).join("")}</tr>`).join("\n")}
</table>`;
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, userDataDir: prof });
try {
  const p = await b.newPage();
  await p.setViewport({ width: 110 + 496 * colData.length, height: 800, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: "load" });
  await p.screenshot({ path: out, fullPage: true });
  console.log(`${out} ${colData.length} columns x ${rows.length} rows`);
} finally {
  await b.close();
}
