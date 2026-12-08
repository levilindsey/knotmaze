// K1718: compare two shots (shots.mjs .png + .json, any dirs): the __knotView() x/y/s bit-equality, the
// physics hash and sim time, then the pixels (count, max, bbox). Prints two lines per pair.
//   node pair.mjs <shotA (path without extension)> <shotB> [<shotC> <shotD> ...]   (pairs in order)
import { readFileSync } from "node:fs";
import { decodePNG } from "../diag1206/pulses/png.mjs";
import { viewGate } from "../view_gate.mjs";

const args = process.argv.slice(2);
for (let k = 0; k + 1 < args.length; k += 2) {
  const [A, B] = [args[k], args[k + 1]];
  const ja = JSON.parse(readFileSync(`${A}.json`, "utf8")), jb = JSON.parse(readFileSync(`${B}.json`, "utf8"));
  const va = ja.view ?? {}, vb = jb.view ?? {};
  const same = ["x", "y", "s"].every((q) => Object.is(va[q], vb[q]));
  const vs = ["x", "y", "s"].map((q) => `${q} ${va[q]}${Object.is(va[q], vb[q]) ? "" : ` | ${vb[q]}`}`).join(", ");
  const tail = (p) => p.split(/[\\/]/).slice(-2).join("/");
  console.log(`${tail(A)} vs ${tail(B)}: view ${same ? "BIT-EQUAL" : "DIFFERS"} (${vs}); hash ${ja.hash}${ja.hash === jb.hash ? "" : `|${jb.hash}`}, sim ${ja.simTime}${ja.simTime === jb.simTime ? "" : `|${jb.simTime}`}, gfWait ${ja.gfWaitS?.toFixed?.(1)}|${jb.gfWaitS?.toFixed?.(1)} s, stamp ${String(ja.stamp).slice(0, 40)}|${String(jb.stamp).slice(0, 40)}`);
  const why = viewGate(va, vb);
  if (why && process.env.ANYVIEW !== "1") { console.log(`  PX: REFUSED, ${why} (ANYVIEW=1 diffs anyway, as a diagnosis)`); continue; }
  const pa = decodePNG(readFileSync(`${A}.png`)), pb = decodePNG(readFileSync(`${B}.png`));
  if (pa.W !== pb.W || pa.H !== pb.H) { console.log(`  PX: sizes differ ${pa.W}x${pa.H} | ${pb.W}x${pb.H}`); continue; }
  let n = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < pa.H; y++) for (let x = 0; x < pa.W; x++) {
    const i = y * pa.W + x; let m = 0;
    for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(pa.data[i * pa.ch + c] - pb.data[i * pb.ch + c]));
    if (m) { n++; if (m > max) max = m; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  console.log(`  PX: ${n} px, max ${max}${n ? `, bbox ${x0},${y0}-${x1},${y1}` : ""}`);
}
