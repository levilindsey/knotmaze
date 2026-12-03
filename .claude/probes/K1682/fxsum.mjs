// K1682 s1: one line per load of a run: the steady frame's hash, the reveal particle pool at the capture (cap.mjs
// meta.fx: alive, each live particle's canvas x, y, radius px, alpha, kind, age/life), and, when the run had a BOX,
// a short hash of the box after each steady draw (draw index:program initial=hash), so loads that differ show the
// first draw whose output in the box differs.
//   node .claude/probes/K1682/fxsum.mjs <dir> <prefix>
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const [, , dir, pre] = process.argv;
const fnv = (a) => { let h = 0x811c9dc5; for (const v of a) { h ^= v & 255; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0").slice(0, 5); };
const names = readdirSync(dir).filter((f) => f.startsWith(pre) && /_\d+\.json$/.test(f)).sort((a, b) => +a.match(/_(\d+)\.json$/)[1] - +b.match(/_(\d+)\.json$/)[1]);
const S = (d) => (d.px ? `${d.px}px max${d.max} x${d.x.join("-")} y${d.y.join("-")}` : "0px");
const KIND = ["spark", "streak", "halo", "dust", "smoke"];
for (const f of names) {
  const j = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const n = f.replace(/\.json$/, "");
  const fx = j.fx ?? {};
  const slots = (fx.slots ?? []).map((s) => `(${s[1].toFixed(1)},${s[2].toFixed(1)} r${s[3].toFixed(1)} a${(+s[4]).toExponential(2)} ${KIND[s[8]] ?? s[8]} ${(+s[6]).toFixed(2)}/${(+s[7]).toFixed(2)})`).join(" ");
  let boxes = "";
  const dp = join(dir, `${n}_draws.json`);
  if (existsSync(dp)) {
    const d = JSON.parse(readFileSync(dp, "utf8"));
    boxes = d.list.map((x, i) => (x.box ? `${i}${(x.prog?.name || "gf").slice(0, 2)}=${fnv(x.box)}` : null)).filter(Boolean).join(" ");
  }
  const ft = j.fxtest ? ` | nofx ${j.fxtest.nofx.hash} steady-nofx ${S(j.fxtest.nofx.vsSteady)} young-nofx ${S(j.fxtest.young.vsNofx)}` : "";
  console.log(`${n} phys ${j.hash} steady ${j.gf?.steadyHash}${ft} fx alive ${fx.alive ?? (fx.none ? "none" : fx.err ?? "?")} ${slots}${boxes ? " | box " + boxes : ""}`);
}
