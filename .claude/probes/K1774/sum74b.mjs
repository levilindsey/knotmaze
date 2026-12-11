// K1774 s2: one line per k74.mjs json and window (rest, drag): fps, main ms per frame (CDP task ms / frames), main's
// longest task, p95 frame interval, gf pass ms (gpuGf mean), sim/wall, installs per second, worker ms per build
// (workMs mean) and builds per second (workMs entries), main's gwSnap ms (gwMs mean), and the worker gap bake
// (gwW: taken installs, its mean ms).   node sum74b.mjs <a.json> [...]
import fs from "node:fs"; import path from "node:path";
const mean = (v) => (v && typeof v === "object" && "mean" in v ? v.mean : null);
const f = (x, d = 1) => (x === null || x === undefined || Number.isNaN(+x) ? "-" : (+x).toFixed(d));
console.log("file        win  | fps  | main ms/fr | longest | p95 fr | gf ms | sim/wall | inst/s | wk ms/build | builds/s | gwSnap ms | gw taken, wk bake ms");
for (const file of process.argv.slice(2)) {
  const o = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const w of ["rest", "drag"]) {
    const d = o[w]; if (!d) continue;
    const g = d.gf ?? {}; const s = d.wallMs / 1000; const W = d.gwW;
    console.log(`${path.basename(file).padEnd(11)} ${w.padEnd(4)} | ${f(d.fps)} | ${f(d.cdp?.taskMs / d.frames, 2)} | ${f(d.longest, 0)} | ${f(d.interval?.p95, 1)} | ${f(mean(d.gpuGf), 2)} | ${f(d.simPerWall, 2)} | ${f(d.gfRebuilds / s, 1)} | ${f(mean(g.workMs), 1)} | ${f((g.workMs?.n ?? 0) / s, 1)} | ${f(mean(g.gwMs), 2)} | ${W ? `${W.taken}, ${f(W.taken ? W.wMs / W.taken : null, 1)}` : "-"}`);
  }
}
