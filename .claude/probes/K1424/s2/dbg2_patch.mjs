// K1424 s2 (s1's dbg_patch for the s2 lkRoute): a debug copy of a built dist whose gf lkRoute paints, per pixel inside a band (cov > 0.5),
// why the band did or did not draw there. Everything else is dimmed (fan pixels of a routed junction
// tinted yellow).
//   node dbg_patch.mjs <srcDist> <dstDist>
// white  drawn                              red     piece label, in the fan, a third arm
// orange piece label of the band's chain, along < -0.25 (same-chain other arm)
// magenta piece label, not in this band's fan  blue    corner label, in the fan, outside the turn
// cyan   corner label, not in the fan       green   gate passed, no material (wsum 0)
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// mode 3: (in this band's fan, the gold of the material the side reads, the A->B mix weight). mode 2 (third arg "2"): a drawn band pixel (white in mode 1) shows instead (gold of arm A's material at the
// pixel's side-A sample, gold of arm B's at its side-B sample, the A->B mix weight) of the side it reads.
const [, , src, dst, mode] = process.argv;
cpSync(src, dst, { recursive: true });
const dir = join(dst, "assets");
const m2 = mode === "2" || mode === "3";
const reps = [
  ["vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp) {",
    "float lkGoldAt(int c, float sf) { vec4 H = LKT(c); if (H.z < 1.0) return 0.0; bool closed = H.w > 0.5; float s = closed ? mod(sf, H.z) : clamp(sf, 0.0, max(H.z - 1.0, 0.0)); return lkPaint(c, vec2(floor(s), fract(s))); }\n" +
    "vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp) { vec3 dbgV = vec3(0.0);"],
  ["bm += ws * sm; wsum += ws;",
    (process.argv[4] === "3" ? "bm += ws * sm; wsum += ws; if (ws >= 0.5) dbgV = vec3(inFan ? 1.0 : 0.0, sm.a, cB >= 0 ? ss(-H1.x, H1.x, tau) : 0.0);" : "bm += ws * sm; wsum += ws; if (ws >= 0.5) dbgV = vec3(lkGoldAt(cA, H1.y + H1.w * max(-tau, 0.0)), cB >= 0 ? lkGoldAt(cB, H1.z + H4.x * max(tau, 0.0)) : 0.0, cB >= 0 ? ss(-H1.x, H1.x, tau) : 0.0);")],
  ["float rw = 1.25 * 2.0 * uAA;", "float rw = 1.25 * 2.0 * uAA; float dbgCat = 0.0;"],
  ["if (cov > 0.0 && ((web && (armPixel || inFan)) || (!web && inFan && inT))) {",
    "if (cov > 0.5) { float cat = 0.0; bool own = lab == cA || (cB >= 0 && lab == cB); if ((web && (armPixel || inFan)) || (!web && inFan && inT)) cat = 1.0; else if (web && inFan && !own) cat = 2.0; else if (web && inFan) cat = 3.0; else if (web) cat = 4.0; else if (inFan) cat = 5.0; else cat = 6.0; if (cat == 1.0 || dbgCat == 0.0) dbgCat = cat; }\n" +
    "    if (cov > 0.0 && ((web && (armPixel || inFan)) || (!web && inFan && inT))) {"],
  ["if (wsum > 0.0) { outc = mix(outc, bm.rgb / wsum, cov); gp = mix(gp, bm.a / wsum, cov); }",
    "if (wsum > 0.0) { outc = mix(outc, bm.rgb / wsum, cov); gp = mix(gp, bm.a / wsum, cov); } else if (cov > 0.5) dbgCat = 7.0;"],
];
let done = 0;
for (const f of readdirSync(dir)) {
  if (!f.endsWith(".js")) continue;
  let c = readFileSync(join(dir, f), "utf8");
  if (!c.includes("vec3 lkRoute(")) continue;
  for (const [a, b] of reps) {
    const n = c.split(a).length - 1;
    if (n !== 1) throw new Error(`${f}: ${n} x ${a}`);
    c = c.replace(a, b);
  }
  // the function's return (template literal: real newline or an escaped one)
  const re = /return outc;(\\n|\n)\}(\\n|\n)\/\/ K1414: the hover rim/;
  if (!re.test(c)) throw new Error(`${f}: no lkRoute return`);
  c = c.replace(re, (m, n1, n2) =>
    (m2 ? "if (dbgCat == 1.0) return dbgV; if" : "if (dbgCat == 1.0) return vec3(1.0); if") +
    " (dbgCat == 2.0) return vec3(1.0, 0.0, 0.0); if (dbgCat == 3.0) return vec3(1.0, 0.5, 0.0);" +
    " if (dbgCat == 4.0) return vec3(1.0, 0.0, 1.0); if (dbgCat == 5.0) return vec3(0.0, 0.0, 1.0); if (dbgCat == 6.0) return vec3(0.0, 1.0, 1.0);" +
    " if (dbgCat == 7.0) return vec3(0.0, 1.0, 0.0); if (fanD >= 0) return outc * 0.4 + vec3(0.25, 0.25, 0.0); return outc * 0.3;" +
    `${n1}}${n2}// K1414: the hover rim`);
  writeFileSync(join(dir, f), c);
  done++;
  console.log(`patched ${f}`);
}
if (!done) throw new Error("no file patched");
