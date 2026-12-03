// K1649 s2: the looks page. Master's flow (the bar) beside the branch's shader flow at the same flow clocks, on one
// frozen state of link D, through pcrop.mjs: full frames and diffs, then per place a sheet (x1 over the place's
// rect, x4 over its centre) at every clock, with the per-pixel counts; then the same at the slider max (D1) and the
// controls' counts.
//   node ppage.mjs <flowDir> <pagesDir> <places.json> [dragDir lookDir]   places: [{name, what, x, y, w, h}] (screen px,
//   top-down); dragDir = pdrag.mjs's output (Db*), lookDir = the 2x drag and move crops (c_dragmid/c_dragend/c_movemid.png)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const [, , dir, pages, placesFile] = process.argv;
const places = JSON.parse(readFileSync(placesFile, "utf8"));
mkdirSync(join(pages, "img"), { recursive: true });
const pc = (...a) => execFileSync("node", [join(here, "pcrop.mjs"), ...a], { encoding: "utf8" }).trim();
const meta = (n) => JSON.parse(readFileSync(join(dir, `${n}.json`), "utf8"));
const tileLine = (a, b, i) => pc("tiles", dir, a, b, String(i), "50", "0").split("\n")[0];
const total = (a, b, i) => { const m = /: (\d+) px over 0 \(max (\d+)\)/.exec(tileLine(a, b, i)); return m ? { px: +m[1], max: +m[2] } : null; };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
let html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Flow in shader</title><style>
:root{--bg:#f6f5f2;--fg:#1d1d1f;--mut:#5f5f66;--card:#fff;--line:#ddd}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#16171a;--fg:#e8e8ea;--mut:#a0a0a8;--card:#1f2024;--line:#33343a}}
:root[data-theme="dark"]{--bg:#16171a;--fg:#e8e8ea;--mut:#a0a0a8;--card:#1f2024;--line:#33343a}
body{background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif;margin:0;padding:16px;max-width:1640px}
h1{font-size:22px;margin:4px 0 8px}h2{font-size:18px;margin:28px 0 6px}h3{font-size:15px;margin:18px 0 4px}
p,li{color:var(--mut);max-width:900px}img{max-width:100%;height:auto;display:block;border:1px solid var(--line);image-rendering:pixelated}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin:10px 0}
table{border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{border:1px solid var(--line);padding:3px 8px;text-align:right}th{text-align:left}
.k{font-size:13px;color:var(--mut)}
</style></head><body>
<h1>The flow's sway drawn in gf's shader (K1649 stage 2)</h1>
<p>One frozen state of link D (<code>196lh5l&amp;rp=gf&amp;gfh=1&amp;snd=none</code>, physics in-thread, every paint clock pinned),
the flow clock set to three fixed values. The bar is master (1d5a98816), which moves the threads' samples and rebuilds gf's tables;
the branch moves the picture instead, in the shader, and builds nothing while the knot rests. Each sheet: master, branch, and the
differing pixels in magenta over master dimmed; top line at 1x over the place, bottom line 4x over its centre.</p>
<h2>What differs, and why</h2><p>Each thread's centre moves as master's does (the diffs ring both edges of a thread evenly), and
the background is untouched. Two things differ. <b>Widths breathe:</b> the shader moves every pixel by the sway at that point, so a thread is
stretched or squeezed across its width where the sway field does that (about 0.3 px rms and 1.2 px at most per edge at flow 0.3;
about 1 px rms and 4 px at most at flow 1.0); master keeps the width and moves only the centreline. That is the one-pixel ring
along every edge in the diffs, and the crossing gaps' band edges moving by about a pixel. <b>Paint along a run slides a little:</b>
master re-splines the swayed points and measures arc length on that curve, the branch on the resting curve, so a sheen or a
fade placed by arc length (the start lead's sheen, the walked run's fade) sits up to about 2 px along the thread from master's.
For scale, master's own flow changes 212,000-230,000 px between two of these clocks at flow 0.3.</p>\n`;
// optional checks card: <flowDir>/../checks.json = [{check, result}] (hand-written from the batch logs)
const checksFile = join(dir, "..", "checks.json");
if (existsSync(checksFile)) {
  html += `<h2>Checks</h2><div class="card"><table><tr><th>check</th><th>result</th></tr>${JSON.parse(readFileSync(checksFile, "utf8")).map((c) => `<tr><th>${esc(c.check)}</th><td style="text-align:left">${esc(c.result)}</td></tr>`).join("")}</table></div>\n`;
}
const flows = meta("D_m1").caps.map((c) => c.flow);
// counts table
const rows = [["D (flow 0.3): master vs branch", "D_m1", "D_b"], ["D: master vs master (control)", "D_m1", "D_m2"],
  ["D: master vs branch with the shader flow off live (sflow false)", "D_m1", "D_s0"], ["D1 (flow 1.0, the slider max): master vs branch", "D1_m1", "D1_b"]];
html += `<h2>Whole-frame counts</h2><div class="card"><table><tr><th>pair</th>${flows.map((f) => `<th>clock ${f}</th>`).join("")}</tr>`;
const summary = {};
for (const [label, a, b] of rows) {
  if (!existsSync(join(dir, `${a}.json`)) || !existsSync(join(dir, `${b}.json`))) continue;
  const cells = flows.map((_, i) => total(a, b, i));
  summary[label] = cells;
  html += `<tr><th>${esc(label)}</th>${cells.map((c) => `<td>${c ? `${c.px} px (max ${c.max})` : "-"}</td>`).join("")}</tr>`;
}
html += `</table><p class="k">Pixels whose RGB differ at all, of 1,440,000; max is the largest channel difference (0-255).</p></div>\n`;
// full frames
html += `<h2>Whole frame, clock ${flows[0]}</h2>`;
pc("png", dir, "D_m1", "0", join(pages, "img", "full_m.png"));
pc("png", dir, "D_b", "0", join(pages, "img", "full_b.png"));
pc("diff", dir, "D_m1", "D_b", "0", join(pages, "img", "full_d.png"));
html += `<h3>master</h3><img src="img/full_m.png" alt="master"><h3>branch</h3><img src="img/full_b.png" alt="branch"><h3>differing pixels</h3><img src="img/full_d.png" alt="diff">\n`;
const out = { summary, places: {} };
for (const [tag, a, b, lab] of [["D", "D_m1", "D_b", "flow 0.3 (D's default)"], ["D1", "D1_m1", "D1_b", "flow 1.0 (slider max)"]]) {
  if (!existsSync(join(dir, `${b}.json`))) continue;
  html += `<h2>Places at ${lab}</h2>`;
  for (const p of places) {
    html += `<h3>${esc(p.name)}: ${esc(p.what)} <span class="k">(rect ${p.x},${p.y} ${p.w}x${p.h})</span></h3>`;
    for (let i = 0; i < flows.length; i++) {
      const f = `img/${tag}_${p.name}_${i}.png`;
      const j = JSON.parse(pc("sheet", dir, a, b, String(i), join(pages, f), String(p.x), String(p.y), String(p.w), String(p.h)));
      (out.places[`${tag}/${p.name}`] ??= []).push({ clock: flows[i], x1: j.x1, x4: j.x4 });
      html += `<div class="card"><div class="k">clock ${flows[i]}: x1 ${j.x1.px} px differ (max ${j.x1.max}) of ${p.w * p.h}; x4 ${j.x4.px} px (max ${j.x4.max})</div><img src="${f}" alt="${esc(p.name)} clock ${flows[i]}"></div>`;
    }
  }
}
// optional: the drag and move probe (pdrag.mjs) on the branch: the shader flow on vs off live after a move (off
// bakes the sway into the samples, master's way), and 2x crops of its drag and move screenshots
const dragDir = process.argv[5], lookDir = process.argv[6];
if (dragDir && existsSync(join(dragDir, "Db.json"))) {
  const dj = JSON.parse(readFileSync(join(dragDir, "Db.json"), "utf8"));
  html += `<h2>After a move, and a drag (branch)</h2><p>One page of the branch, frozen after its first move, the flow at clock 41.3,
drawn with the shader flow on, then off (off is master's way: the sway baked into the samples), then on again (the control).
Whole frame: ${dj.moveAB.px} px differ (max ${dj.moveAB.max}); control on vs on again: ${dj.moveCtl ? `${dj.moveCtl.px} px (max ${dj.moveCtl.max})` : "-"}.
Markers moved between on and off by ${dj.markerShift ? dj.markerShift.map((m) => `${m.k} ${m.dPx == null ? "-" : m.dPx.toFixed(3)}`).join(", ") : "-"} px.
Picks: every 5th drawn sample picks its own thread ${dj.pickShader.ok} of ${dj.pickShader.n} with the shader flow (the misses are crossings, where the other thread is as near), ${dj.pickBaked.ok} of ${dj.pickBaked.n} baked.</p>`;
  const j = JSON.parse(pc("sheet", dragDir, "Db_off", "Db_on", "0", join(pages, "img", "move_trail.png"), "380", "110", "240", "160"));
  out.move = { ab: dj.moveAB, ctl: dj.moveCtl, markerShift: dj.markerShift, trail: j };
  html += `<h3>the walked run and the head marker: off (master's way) | on (shader) | differing pixels</h3><div class="card"><div class="k">x1 ${j.x1.px} px differ (max ${j.x1.max}); x4 ${j.x4.px} px (max ${j.x4.max})</div><img src="img/move_trail.png" alt="move"></div>`;
  if (lookDir) for (const [f, cap] of [["c_dragmid.png", "mid-drag (2x, x 700-1020, y 380-580)"], ["c_dragend.png", "end of the drag"], ["c_movemid.png", "mid-move: the head on its run (2x, x 360-680, y 30-230)"]]) {
    if (!existsSync(join(lookDir, f))) continue;
    writeFileSync(join(pages, "img", f), readFileSync(join(lookDir, f)));
    html += `<h3>${cap}</h3><img src="img/${f}" alt="${cap}">`;
  }
}
html += `</body></html>`;
writeFileSync(join(pages, "index.html"), html);
writeFileSync(join(pages, "counts.json"), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
