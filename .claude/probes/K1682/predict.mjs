// K1682 s1: does the reveal particle pool frozen at the capture predict which loads' steady frames differ?
// pixi's Particle packs alpha as (alpha * 255 | 0) << 24 (node_modules/pixi.js .../particle-container/shared/
// Particle.mjs _updateColor), so a frozen mote paints only when alpha >= 1/255. Per load: the motes that paint
// (alpha byte >= 1), whether the steady frame differs from the reference (FXTEST loads: from that load's own nofx
// capture; others: steady != REF), and whether each painting mote's disc overlaps the diff's box.
//   node .claude/probes/K1682/predict.mjs <dir> <prefix> [<dir> <prefix> ...]
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const REF = "389138bf";
const args = process.argv.slice(2);
const tally = { n: 0, agree: 0, paintDiff: 0, paintSame: 0, nopaintDiff: 0, nopaintSame: 0, noFx: 0 };
for (let a = 0; a < args.length; a += 2) {
  const [dir, pre] = [args[a], args[a + 1]];
  const names = readdirSync(dir).filter((f) => f.startsWith(pre) && /_\d+\.json$/.test(f)).sort((x, y) => +x.match(/_(\d+)\.json$/)[1] - +y.match(/_(\d+)\.json$/)[1]);
  for (const f of names) {
    const j = JSON.parse(readFileSync(join(dir, f), "utf8"));
    const n = f.replace(/\.json$/, "");
    if (!j.fx || j.fx.alive === undefined) { tally.noFx++; console.log(`${n} no fx record`); continue; }
    const slots = j.fx.slots ?? [];
    const paint = slots.filter((s) => ((+s[4] * 255) | 0) >= 1);
    const vs = j.fxtest?.nofx?.vsSteady;
    const differs = vs ? vs.px > 0 : j.gf?.steadyHash !== REF;
    const box = vs && vs.px ? vs : null;
    const hit = (s) => !box || (s[1] + s[3] >= box.x[0] && s[1] - s[3] <= box.x[1] && s[2] + s[3] >= box.y[0] && s[2] - s[3] <= box.y[1]);
    const ps = paint.map((s) => `(${s[1].toFixed(0)},${s[2].toFixed(0)} a${(+s[4]).toExponential(2)} byte${(+s[4] * 255) | 0}${box ? (hit(s) ? " in" : " OUT") : ""})`).join(" ");
    const maxA = slots.reduce((m, s) => Math.max(m, +s[4]), 0);
    tally.n++;
    if (paint.length > 0 === differs) tally.agree++;
    tally[(paint.length ? "paint" : "nopaint") + (differs ? "Diff" : "Same")]++;
    console.log(`${n} alive ${j.fx.alive} maxA ${maxA ? maxA.toExponential(2) : 0} painting ${paint.length} ${ps} | differs ${differs}${box ? ` ${box.px}px max${box.max} x${box.x.join("-")} y${box.y.join("-")}` : ""}`);
  }
}
console.log(JSON.stringify(tally));
