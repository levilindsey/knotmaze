// K1673 s1: second-cut candidates on the branch's idx 0 (out/gen_b/look_hr_p.frag), raw source (not flattened).
//   node make2.mjs <outDir>   -> bc1.frag bc2.frag (controls), v1 (lkNearOn's loop on its own bounds),
//   v3 (lkGap's slot site and inherited loop share one lkNearOn / lkArc / depth / exAt site), v13 (both)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? join(here, "out", "v2");
mkdirSync(out, { recursive: true });
const src = readFileSync(join(here, "out", "gen_b", "look_hr_p.frag"), "utf8");
const rep = (s, a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error("anchor not unique: " + a.slice(0, 80)); return s.slice(0, i) + b + s.slice(i + a.length); };

export const V1_A = "  for (int i = -40; i <= 40; i++) {\n    if (i < -n) continue;\n    if (i > n) break;\n";
export const V1_B = "  for (int i = -n; i <= n; i++) {\n";

const sl0 = src.indexOf("  if (uGwLive > 0.5 && wm > -pxw && g < 0.999) {\n    if (sl.x >= 0.0) {\n      int cO");
const sl1 = src.indexOf("  return vec2(g, gA);\n}", sl0);
if (sl0 < 0 || sl1 < 0) throw new Error("lkGap tail not found");
const V3_B = `  bool lkSl = uGwLive > 0.5 && wm > -pxw && g < 0.999 && sl.x >= 0.0;
  for (int i = -1; i < iN; i++) {
    if (i < 0 && !lkSl) continue;
    if (i >= 0 && g >= 0.999) break;
    int iI = max(i, 0);
    int o = i < 0 ? int(sl.x + 0.5) : iO[iI];
    if (i >= 0 && (iW[iI] <= -pxw || o == cS)) continue;
    vec3 N = lkNearOn(o, i < 0 ? sl.y : iNk[iI], i < 0 ? sl.z : iScn[iI], p, o == cU ? aU : -1.0, sx);
    if (N.y < 0.0) continue;
    float sN = lkArc(o, N.yz);
    float zN = i >= 0 || o == oC ? depth(o, sN, keyBin(o, sN)) : 0.0;
    float rz = 1.0;
    if (i < 0) { if (o == oC && !(zN - N.x * uZt / uH > oKey + uZt)) continue; }
    else {
      if (o == oC && !lkCF && !(zN - N.x * uZt / uH > oKey + uZt)) continue;
      rz = zN > key + uZt ? 1.0 : (iTp[iI] > 0.5 ? lkInhRz(o, sN, min(zN - key - uZt, 0.0), key) : 0.0);
      if (!(rz > 0.0)) continue;
    }
    float exg = uExLive > 0.5 ? exAt(o, sN).x : 1.0;
    if (i < 0) {
      vec2 to = lkTanS(o, N.yz);
      float sinT = abs(tu.x * to.y - tu.y * to.x);
      float cN = lkCut(N.x, sinT, exg, wm, pxw, scA);
      if (!fo) g = max(g, jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN);
      if (gA < 0.999 && g0 < 0.999) gA = max(gA, cN);
    } else {
      float cN = lkCut(N.x, iSx[iI], exg, iW[iI], pxw, iSc[iI]) * rz;
      g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);
    }
  }
`;
const v3 = src.slice(0, sl0) + V3_B + src.slice(sl1);
const v1 = rep(src, V1_A, V1_B);
const v13 = rep(v3, V1_A, V1_B);
for (const [n, s] of [["bc1", src], ["bc2", src], ["v1", v1], ["v3", v3], ["v13", v13]]) writeFileSync(join(out, n + ".frag"), s);
console.log("lkNearOn( calls: src", src.split("lkNearOn(").length - 1, "v3", v3.split("lkNearOn(").length - 1);
