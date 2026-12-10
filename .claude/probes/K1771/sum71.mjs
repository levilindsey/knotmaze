// K1771 s1: the four-build table from t71 outputs. Per run one line; per build the medians.
//   node sum71.mjs <dir>... [--runs]
import fs from "node:fs"; import path from "node:path";
const args = process.argv.slice(2); const RUNS = args.includes("--runs");
const files = args.filter((a) => !a.startsWith("--")).flatMap((a) => fs.readdirSync(a).filter((f) => /^[a-d]-.*\.json$/.test(f)).map((f) => path.join(a, f)));
const med = (a) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] * 0.5 + b[Math.ceil((b.length - 1) / 2)] * 0.5 : null; };
const f1 = (x, d = 1) => x == null ? "-" : (+x).toFixed(d);
const rows = [];
for (const f of files) {
  let j; try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { continue; }
  const b = path.basename(f)[0]; const R = j.rest ?? {}, D = j.drag ?? {};
  const row = { b, f: path.basename(f), restGf: R.gpuGf?.mean, dragGf: D.gpuGf?.mean, restFps: R.fps, dragFps: D.fps,
    dragScr: D.cdp && D.frames ? D.cdp.scriptMs / D.frames : null, dragApp: D.appCostMsPerFrame, dragBusy: D.cdp?.mainBusyPct,
    dragPhys: D.physMsPerS, restPhys: R.physMsPerS, dragSim: D.simPerWall, restSim: R.simPerWall, dragRb: D.wallMs ? 1000 * D.gfRebuilds / D.wallMs : null,
    restRb: R.wallMs ? 1000 * R.gfRebuilds / R.wallMs : null, dragWall: D.wallMs / 1000, host: D.host?.kind ?? "?", reason: D.host?.reason ?? "",
    cw: D.cw0 ? `${D.cw0.ready}/${D.cw0.issued} ${D.cw0.worker}` : "?", lost: j.lostTotal ?? D.lost, plucks: D.plucks, first: j.load?.ms?.gfFirstPass };
  rows.push(row);
  if (RUNS) console.log(`${row.f.padEnd(12)} rest gf ${f1(row.restGf, 2)} fps ${f1(row.restFps)} | drag gf ${f1(row.dragGf, 2)} fps ${f1(row.dragFps)} scr/f ${f1(row.dragScr)} app/f ${f1(row.dragApp)} busy ${f1(row.dragBusy)} phys/s ${f1(row.dragPhys, 0)} sim/wall ${f1(row.dragSim, 2)} rb/s ${f1(row.dragRb)} wall ${f1(row.dragWall)} | ${row.host}${row.reason ? "(" + row.reason + ")" : ""} cw ${row.cw} lost ${row.lost} first ${f1(row.first, 0)}`);
}
const cols = [["restGf", 2], ["dragGf", 2], ["restFps", 1], ["dragFps", 1], ["dragScr", 1], ["dragApp", 1], ["dragBusy", 0], ["dragPhys", 0], ["dragSim", 2], ["restSim", 2], ["dragRb", 1], ["dragWall", 1], ["first", 0]];
console.log("build n  " + cols.map(([c]) => c.padStart(8)).join(""));
for (const b of ["a", "b", "c", "d"]) {
  const rs = rows.filter((r) => r.b === b); if (!rs.length) continue;
  const hosts = [...new Set(rs.map((r) => r.host))].join("/"); const lost = rs.reduce((s, r) => s + (r.lost ?? 0), 0);
  const cws = [...new Set(rs.map((r) => r.cw))].join(";");
  console.log(`${b}     ${String(rs.length).padEnd(3)}` + cols.map(([c, d]) => f1(med(rs.map((r) => r[c])), d).padStart(8)).join("") + `  host ${hosts} lost ${lost} cw@drag ${cws}`);
}
