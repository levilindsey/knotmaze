// K1774 s1: one line per k71.mjs json and window: fps, main-thread ms per frame (CDP task time / frames), main busy %,
// gf pass ms (gpuGf mean), sim/wall, installs (gfRebuilds) and the gap bake's mean ms (gwMs) and main's per install.
//   node sum74.mjs <a.json> [...]
import fs from "node:fs"; import path from "node:path";
const mean = (v) => (v && typeof v === "object" && "mean" in v ? v.mean : typeof v === "number" ? v : null);
const f = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x) ? "-" : (+x).toFixed(d));
console.log("file           win  | fps  | main ms/fr | busy% | gf ms | sim/wall | installs | gw ms | main/inst | asleep");
for (const file of process.argv.slice(2)) {
  const o = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const w of ["rest", "drag"]) {
    const d = o[w]; if (!d) continue;
    const g = d.gf ?? {};
    console.log(`${path.basename(file).padEnd(14)} ${w.padEnd(4)} | ${f(d.fps)} | ${f(d.cdp?.taskMs / d.frames, 2)} | ${f(d.cdp?.mainBusyPct)} | ${f(mean(d.gpuGf), 2)} | ${f(d.simPerWall, 2)} | ${d.gfRebuilds} | ${f(mean(g.gwMs), 2)} | ${f(mean(g.mainMs), 2)} | ${d.asleep}`);
  }
}
