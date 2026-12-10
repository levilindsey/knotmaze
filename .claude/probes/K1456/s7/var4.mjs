// K1456 s4: rewrites of layers()' corner faces' loop on a preprocessed i0 (s3/out/v/base.frag), for offline FXC.
//   node var.mjs <base.frag> <outDir>
// e3: the e loop split in three (pieces | faces | cutJoin + vertex cap), v and D carried in sv/sa between them
// e2: split in two (pieces | faces + cutJoin + vertex cap)
// flat: the fi loop and its m loop flattened into one loop (a state machine: m < 0 sets a face up)
// nocont: the fi loop and its m loop without continue (nested ifs)
// e3flat: e3 with the flat faces loop
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , basePath, outDir] = process.argv;
const L = readFileSync(basePath, "utf8").split("\n");
const a = L.findIndex((s) => s.startsWith("void layers(vec2 p) {"));
const find = (re, from = a) => { const i = L.findIndex((s, k) => k >= from && re.test(s)); if (i < 0) throw new Error(`not found: ${re}`); return i; };
const out = (name, lines) => { writeFileSync(join(outDir, `${name}.frag`), lines.join("\n")); console.log(`${name}: ${lines.length} lines`); };
const e0 = find(/^  for \(int e = 0; e < ns; e\+\+\) \{$/);
const j0 = find(/^    for \(int j = 0; j < np; j\+\+\) \{$/, e0);
const f0 = find(/^    for \(int fi = 0; fi < 3 \* nk; fi\+\+\)/, j0);
const c0 = find(/^    if \(v < 1\.0 && D > -aa\) for \(int i = 0; i < nk; i\+\+\)/, f0);
const w0 = find(/^    SVW\(e, v\) SAW\(e, ss\(-aa, aa, D\)\)/, c0);
const z0 = w0 + 1;
if (L[e0 + 1].trim() !== "int S = sid[e]; float D = -BIG; float v = 0.0; PR(int wk = 0; int wa = -1; int wb = 0;)" || L[z0] !== "  }") throw new Error("e loop shape");
const pieces = L.slice(j0, f0), faces = L.slice(f0, c0), cjvtx = L.slice(c0, w0), write = L[w0];
const head = L.slice(0, e0), tail = L.slice(z0 + 1);
const open = "  for (int e = 0; e < ns; e++) {", close = "  }";
const first = "    int S = sid[e]; float D = -BIG; float v = 0.0;";
const again = "    int S = sid[e]; float D = sa[e]; float v = sv[e];";
const keep = "    sv[e] = v; sa[e] = D;";
out("base", L);
out("e3", [...head, open, first, ...pieces, keep, close, open, again, ...faces, keep, close, open, again, ...cjvtx, write, close, ...tail]);
out("e2", [...head, open, first, ...pieces, keep, close, open, again, ...faces, ...cjvtx, write, close, ...tail]);
// the faces loop's own lines, checked
const F = faces.join("\n");
const need = (s) => { if (!F.includes(s)) throw new Error(`faces: ${s.slice(0, 60)}`); };
[
  "      int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;",
  "      float rho = krho[i]; float Dk = rho - K0.z;",
  "        if (!kSec[i] || !(K0.z > 0.0)) continue;",
  "        if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;",
  "        if (!(rho > 1e-12)) continue;",
  "      if (!isArc && (K1.x > 0.5 || !(dT < W + aa))) continue;",
  "        if (PSURF(m) != S || PC(m) == cT) continue;",
].forEach(need);
const mlines = faces.filter((s) => /^        if \(m == 0\)|^        if \(cT >= 0 && PSURF|^        if \(m == np - 1\)/.test(s));
if (mlines.length !== 3) throw new Error("m lines");
const flat = [
  "    { int fi = 0; int m = -1; int k = 0; bool isArc = false; int t = 0; float Dk = 0.0; float dT = 0.0; vec2 pt = vec2(0.0); int cT = -1; float bur = 0.0; // K1456 s4: flat",
  "      for (; fi < 3 * nk;) {",
  "        if (m < 0) {",
  "          isArc = fi < nk;",
  "          int i = isArc ? fi : (fi - nk) / 2;",
  "          t = isArc ? 0 : (fi - nk) - 2 * i;",
  "          k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) { fi++; continue; }",
  "          float rho = krho[i]; Dk = rho - K0.z;",
  "          if (isArc) {",
  "            if (!kSec[i] || !(K0.z > 0.0)) { fi++; continue; }",
  "            if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;",
  "            if (!(rho > 1e-12)) { fi++; continue; }",
  "          }",
  "          vec4 K4 = F(uOK + 6 * k + 4); vec4 K5 = F(uOK + 6 * k + 5);",
  "          vec2 T = t == 1 ? K5.xy : K4.zw;",
  "          dT = length(p - T);",
  "          if (!isArc && (K1.x > 0.5 || !(dT < W + aa))) { fi++; continue; }",
  "          pt = isArc ? K0.xy + (K0.z * (p - K0.xy)) / rho : T;",
  "          vec4 C3 = F(uOK + 6 * k + 3); cT = isArc ? -1 : int(t == 1 ? C3.y : C3.x);",
  "          bur = 0.0; m = 0;",
  "        }",
  "        if (m < np && bur < 1.0) {",
  ...mlines.map((s) => "  " + s),
  "          if (!(PSURF(m) != S || PC(m) == cT)) {",
  "            float wb2 = 1.0 - ss(h - 2.0 * aa, h, sqrt(pieceD(m, pt)));",
  "            if (wb2 > bur) wb2 *= armBur(k, m, pt, p, S);",
  "            if (wb2 > bur) bur = wb2;",
  "          }",
  "          m++; continue;",
  "        }",
  "        if (bur < 1.0) bur = max(bur, fillBur(k, pt, p, S));",
  "        float val = isArc ? (1.0 - bur) * band2(Dk) : (1.0 - bur) * band(dT) * ss(-aa, aa, D);",
  "        if (val > v) { v = val; }",
  "        fi++; m = -1;",
  "      }",
  "    }",
];
if (!F.includes("float wb2 = 1.0 - ss(h - 2.0 * aa, h, sqrt(pieceD(m, pt)));") || !F.includes("if (wb2 > bur) wb2 *= armBur(k, m, pt, p, S);") ||
  !F.includes("if (bur < 1.0) bur = max(bur, fillBur(k, pt, p, S));") || !F.includes("float val = isArc ? (1.0 - bur) * band2(Dk) : (1.0 - bur) * band(dT) * ss(-aa, aa, D);"))
  throw new Error("faces body");
out("flat", [...L.slice(0, f0), ...flat, ...L.slice(c0)]);
const nocont = [
  "    for (int fi = 0; fi < 3 * nk; fi++) { // K1456 s4: nocont",
  "      bool isArc = fi < nk;",
  "      int i = isArc ? fi : (fi - nk) / 2;",
  "      int t = isArc ? 0 : (fi - nk) - 2 * i;",
  "      int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1);",
  "      if (int(K1.z) == S) {",
  "        float rho = krho[i]; float Dk = rho - K0.z; bool go = true;",
  "        if (isArc) {",
  "          if (!kSec[i] || !(K0.z > 0.0)) go = false;",
  "          else { if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk; if (!(rho > 1e-12)) go = false; }",
  "        }",
  "        vec4 K4 = F(uOK + 6 * k + 4); vec4 K5 = F(uOK + 6 * k + 5);",
  "        vec2 T = t == 1 ? K5.xy : K4.zw;",
  "        float dT = length(p - T);",
  "        if (go && (isArc || !(K1.x > 0.5 || !(dT < W + aa)))) {",
  "          vec2 pt = isArc ? K0.xy + (K0.z * (p - K0.xy)) / rho : T;",
  "          vec4 C3 = F(uOK + 6 * k + 3); int cT = isArc ? -1 : int(t == 1 ? C3.y : C3.x);",
  "          float bur = 0.0;",
  "          for (int m = 0; m < np && bur < 1.0; m++) {",
  ...mlines.map((s) => "    " + s),
  "            if (!(PSURF(m) != S || PC(m) == cT)) {",
  "              float wb2 = 1.0 - ss(h - 2.0 * aa, h, sqrt(pieceD(m, pt)));",
  "              if (wb2 > bur) wb2 *= armBur(k, m, pt, p, S);",
  "              if (wb2 > bur) bur = wb2;",
  "            }",
  "          }",
  "          if (bur < 1.0) bur = max(bur, fillBur(k, pt, p, S));",
  "          float val = isArc ? (1.0 - bur) * band2(Dk) : (1.0 - bur) * band(dT) * ss(-aa, aa, D);",
  "          if (val > v) { v = val; }",
  "        }",
  "      }",
  "    }",
];
out("nocont", [...L.slice(0, f0), ...nocont, ...L.slice(c0)]);
out("e3flat", [...head, open, first, ...pieces, keep, close, open, again, ...flat, keep, close, open, again, ...cjvtx, write, close, ...tail]);
// defer: the faces set up first (the old order, D's updates), then piece x face burial in one flat loop, then the
// fills and the values in a third loop (exact: bur is a max, D is final before any tangent face reads it)
const defer = [
  "    { int fK[3 * MAXK]; vec2 fP[3 * MAXK]; int fC[3 * MAXK]; float fV[3 * MAXK]; float fB[3 * MAXK]; bool fA[3 * MAXK]; int nf = 0; // K1456 s4: defer",
  "      for (int fi = 0; fi < 3 * nk; fi++) {",
  "        bool isArc = fi < nk;",
  "        int i = isArc ? fi : (fi - nk) / 2;",
  "        int t = isArc ? 0 : (fi - nk) - 2 * i;",
  "        int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;",
  "        float rho = krho[i]; float Dk = rho - K0.z;",
  "        if (isArc) {",
  "          if (!kSec[i] || !(K0.z > 0.0)) continue;",
  "          if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;",
  "          if (!(rho > 1e-12)) continue;",
  "        }",
  "        vec4 K4 = F(uOK + 6 * k + 4); vec4 K5 = F(uOK + 6 * k + 5);",
  "        vec2 T = t == 1 ? K5.xy : K4.zw;",
  "        float dT = length(p - T);",
  "        if (!isArc && (K1.x > 0.5 || !(dT < W + aa))) continue;",
  "        vec4 C3 = F(uOK + 6 * k + 3);",
  "        fK[nf] = k; fP[nf] = isArc ? K0.xy + (K0.z * (p - K0.xy)) / rho : T; fC[nf] = isArc ? -1 : int(t == 1 ? C3.y : C3.x);",
  "        fA[nf] = isArc; fV[nf] = isArc ? band2(Dk) : band(dT); fB[nf] = 0.0; nf++;",
  "      }",
  "      for (int x = 0; x < nf * np; x++) {",
  "        int f = x / np; int m = x - f * np; float bur = fB[f]; if (!(bur < 1.0)) continue;",
  "        int k = fK[f]; vec2 pt = fP[f]; int cT = fC[f];",
  ...mlines.map((s) => "  " + s),
  "        if (!(PSURF(m) != S || PC(m) == cT)) {",
  "          float wb2 = 1.0 - ss(h - 2.0 * aa, h, sqrt(pieceD(m, pt)));",
  "          if (wb2 > bur) wb2 *= armBur(k, m, pt, p, S);",
  "          if (wb2 > bur) bur = wb2;",
  "        }",
  "        fB[f] = bur;",
  "      }",
  "      for (int f = 0; f < nf; f++) {",
  "        float bur = fB[f];",
  "        if (bur < 1.0) bur = max(bur, fillBur(fK[f], fP[f], p, S));",
  "        float val = fA[f] ? (1.0 - bur) * fV[f] : (1.0 - bur) * fV[f] * ss(-aa, aa, D);",
  "        if (val > v) { v = val; }",
  "      }",
  "    }",
];
out("defer", [...L.slice(0, f0), ...defer, ...L.slice(c0)]);
// fjf: the faces out of the e loop (fj's way: each face finds its surface's slot, reads and raises sa/sv there),
// between a pieces e loop and a cutJoin + vertex cap e loop. fjd: the same with defer's three loops.
const rep1 = (lines, a, b) => { let n = 0; const r = lines.map((s) => (s.includes(a) ? (n++, s.replace(a, b)) : s)); if (n !== 1) throw new Error(`rep ${a}`); return r; };
const slotFn ="int slotOf(int id) { for (int i = 0; i < ns; i++) if (sid[i] == id) return i; return -1; } // K1456 s4";
const lay = L.findIndex((s) => s.startsWith("void layers(vec2 p) {"));
const withSlot = (lines) => { const r = [...lines]; const i = r.findIndex((s) => s.startsWith("void layers(vec2 p) {")); r.splice(i, 0, slotFn); return r; };
const fjFaces = rep1(rep1(rep1(faces.map((s) => s.slice(2)),
  "if (int(K1.z) != S) continue;", "int S = int(K1.z); int e = slotOf(S); if (e < 0) continue; float D = sa[e]; float v = sv[e];"),
  "if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;", "if (kIn[i] == 2 && Dk > D && KXT(k)) { D = Dk; sa[e] = Dk; }"),
  "if (val > v) { v = val;", "if (val > v) { v = val; sv[e] = val;");
out("fjf", withSlot([...head, open, first, ...pieces, keep, close, ...fjFaces, open, again, ...cjvtx, write, close, ...tail]));
const fjDefer = rep1(rep1(rep1(rep1(rep1(defer.map((s) => s.slice(2)),
  "int fK[3 * MAXK];", "int fE[3 * MAXK]; int fK[3 * MAXK];"),
  "if (int(K1.z) != S) continue;", "int S = int(K1.z); int e = slotOf(S); if (e < 0) continue; float D = sa[e];"),
  "if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;", "if (kIn[i] == 2 && Dk > D && KXT(k)) { D = Dk; sa[e] = Dk; }"),
  "fK[nf] = k;", "fE[nf] = e; fK[nf] = k;"),
  "int k = fK[f]; vec2 pt = fP[f]; int cT = fC[f];", "int k = fK[f]; vec2 pt = fP[f]; int cT = fC[f]; int S = sid[fE[f]];");
const fjDefer2 = rep1(rep1(rep1(fjDefer,
  "if (bur < 1.0) bur = max(bur, fillBur(fK[f], fP[f], p, S));", "int e = fE[f]; int S = sid[e]; if (bur < 1.0) bur = max(bur, fillBur(fK[f], fP[f], p, S));"),
  "(1.0 - bur) * fV[f] * ss(-aa, aa, D);", "(1.0 - bur) * fV[f] * ss(-aa, aa, sa[e]);"),
  "if (val > v) { v = val; }", "if (val > sv[e]) { sv[e] = val; }");
out("fjd", withSlot([...head, open, first, ...pieces, keep, close, ...fjDefer2, open, again, ...cjvtx, write, close, ...tail]));
// diagnostics (not exact): the faces loop without armBur's outline burial, and without the fills' burial
out("noArm", [...L.slice(0, f0), ...rep1(faces, "if (wb2 > bur) wb2 *= armBur(k, m, pt, p, S);", ""), ...L.slice(c0)]);
out("noFill", [...L.slice(0, f0), ...rep1(faces, "if (bur < 1.0) bur = max(bur, fillBur(k, pt, p, S));", ""), ...L.slice(c0)]);
