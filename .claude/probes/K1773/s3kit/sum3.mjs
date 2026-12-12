// K1773 s3: sum73.mjs plus each run's collision implementation (k3.mjs's out.collision).
// K1773: the A_4 drag table from t73 outputs (copied from K1771's sum71.mjs). Per run one line; per build the medians.
//   node sum73.mjs <dir>... [--runs]
import fs from "node:fs"; import path from "node:path";
const args = process.argv.slice(2); const RUNS = args.includes("--runs");
const files = args.filter((a) => !a.startsWith("--")).flatMap((a) => fs.readdirSync(a).filter((f) => /^[a-z0-9]+-.*\.json$/.test(f) && !f.startsWith("warm-")).map((f) => path.join(a, f)));
const med = (a) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] * 0.5 + b[Math.ceil((b.length - 1) / 2)] * 0.5 : null; };
const f1 = (x, d = 1) => x == null ? "-" : (+x).toFixed(d);
const rows = []; const order = [];
// K1773 s3: where the collision ran: "<thread>:<impl now>/<first call's impl>, compile <ms>, ready <ms>, first call <ms>" (thread ms).
const collOf = (j) => { const c = j.collision; if (!c) return "-"; const all = [...(c.main ? [{ url: "main", ...c.main }] : []), ...(c.workers ?? [])];
  return all.map((x) => `${x.url.replace(/-.*$/, "")}:${x.impl}/${x.firstCallImpl || "-"} compile ${f1(x.compileMs, 2)} ready ${f1(x.readyMs, 0)} first ${f1(x.firstCallMs, 0)}${x.error ? " ERR " + x.error : ""}`).join("; ") || "none"; };
for (const f of files.sort()) {
  let j; try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { continue; }
  const b = path.basename(f).split("-")[0]; if (!order.includes(b)) order.push(b);
  const R = j.rest ?? {}, D = j.drag ?? {}, S = j.settle ?? {};
  const row = { b, f: path.basename(f), restFps: R.fps, dragFps: D.fps,
    dragScr: D.cdp && D.frames ? D.cdp.scriptMs / D.frames : null, dragApp: D.appCostMsPerFrame, dragBusy: D.cdp?.mainBusyPct,
    dragPhys: D.physMsPerS, restPhys: R.physMsPerS, dragSim: D.simPerWall, restSim: R.simPerWall, dragSub: D.substepsPerS, dragSnap: D.snapsPerS,
    msPerSub: D.physMsPerS && D.substepsPerS ? D.physMsPerS / D.substepsPerS : null,
    sleepS: S.ms?.firstAsleep != null ? S.ms.firstAsleep / 1000 : null, settlePhys: S.physMsPerS, settleSim: S.simPerWall,
    dragWall: D.wallMs / 1000, host: D.host?.kind ?? "?", reason: D.host?.reason ?? "", lost: j.lostTotal ?? D.lost, stamp: j.load?.stamp, coll: collOf(j) };
  rows.push(row);
  if (RUNS) console.log(`${row.f.padEnd(12)} rest fps ${f1(row.restFps)} phys/s ${f1(row.restPhys, 0)} | drag fps ${f1(row.dragFps)} phys/s ${f1(row.dragPhys, 0)} sub/s ${f1(row.dragSub, 1)} ms/sub ${f1(row.msPerSub, 2)} snap/s ${f1(row.dragSnap)} sim/wall ${f1(row.dragSim, 3)} app/f ${f1(row.dragApp)} | sleep@ ${f1(row.sleepS, 2)} s | ${row.host}${row.reason ? "(" + row.reason + ")" : ""} lost ${row.lost} ${row.stamp} | coll ${row.coll}`);
}
const cols = [["restFps", 1], ["dragFps", 1], ["dragApp", 1], ["dragPhys", 0], ["dragSub", 1], ["msPerSub", 2], ["dragSnap", 1], ["dragSim", 3], ["restPhys", 0], ["sleepS", 2], ["settlePhys", 0], ["dragWall", 1]];
console.log("build n  " + cols.map(([c]) => c.padStart(10)).join(""));
for (const b of order) {
  const rs = rows.filter((r) => r.b === b); if (!rs.length) continue;
  const hosts = [...new Set(rs.map((r) => r.host))].join("/"); const lost = rs.reduce((s, r) => s + (r.lost ?? 0), 0);
  console.log(`${b.padEnd(6)}${String(rs.length).padEnd(3)}` + cols.map(([c, d]) => f1(med(rs.map((r) => r[c])), d).padStart(10)).join("") + `  host ${hosts} lost ${lost}`);
}
