// K1456 S6: the look's full program as two passes, so a cold load waits for two half-size compiles instead
// of one large one (FXC's time grows faster than the program: the halves took 24 s and 12 s offline where the
// whole took 63 s, K1456 S3).
//
// Pass A is the full program up to the look: the scan, the configuration loop over layers() and composite(),
// and the through corner. It writes the look's inputs into one RGBA32UI target (one output: the only layout
// ANGLE's D3D11 link compiles, K1468). Pass B is the full program with the configuration loop and the through
// corner replaced by a read of that target: it runs the scan again (the look reads the pieces and corners the
// scan finds), then the look and the packed output, exactly as the full program does.
//
// What the look reads from A's part (checked against the assembled source, K1456 S6 probes): ink and cov, the
// label lab, and the best configuration's lkJb, lkSb, lkKb, lkKib, lkCs. The rest of A's state (labC, the
// surfaces, lkJ...) the look never reads. Per pixel, 128 bits:
//   x, y = ink, cov (float bits, exact)
//   w = kind | (lkJb + 1) << 2 | arm << 5 | index << 6, kind 0: no label; 1: a piece (index = lab, z = lkKb);
//       2: a corner (index = lkKib, z = lkKb; lab and lkSb are the corner's arm A (arm 1) or B, read from the
//       corner table as layers() read them); 3: the through corner (index = lab, z = lkSb, lkKb = BIG).
// lkCs is lab for a corner and -1 otherwise, lkKib -1 but for a corner (the best configuration's site sets both
// that way). lkSb and lkKb with no label, and lkSb for a piece, the look never reads.
//
// The route: both passes run where the target's stencil is 0 (no tier drew the pixel), as the full program's
// EQUAL 0 / KEEP (the one stencil test the Pixel runs before the shader). A's target is cleared to w = ~0 first:
// a pixel A discards keeps it, and B discards it too, so the target keeps its clear, as the full program's
// discard does. A pixel A writes without reaching the look (outside the grid) writes 0, and B, which skips the
// read there too, writes what the full program does.

import { VTX_LINE } from "./gf_glsl";

const LOOP = "    for (int cfg = 0; cfg <= nr; cfg++) {\n";
const LOOK = "    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n";
const OUT = "    oInk = min(1.0, ink); oCov = min(1.0, cov);";
const WRITE = /^ {2}oP = uvec4\(gfB\(o0\), gfB\(o1\), gfB\(o2\), gfB\(oSh\)\);.*$/m;
const MAIN = "\nvoid main() {\n";

const ENCODE = `    { uint hk = lab < 0 ? 0u : lkJb >= 0 ? 1u : lkKib >= 0 ? 2u : 3u; uint hi = 0u; uint hz = 0u; uint ha = 0u;
      if (hk == 1u) { hi = uint(lab); hz = floatBitsToUint(lkKb); }
      else if (hk == 2u) { vec4 K3 = F(uOK + 6 * lkKib + 3); ha = lab == int(K3.x) && lkSb == K3.z ? 1u : 0u; hi = uint(lkKib); hz = floatBitsToUint(lkKb); }
      else if (hk == 3u) { hi = uint(lab); hz = floatBitsToUint(lkSb); }
      gfHA = uvec4(floatBitsToUint(ink), floatBitsToUint(cov), hz, hk | ((uint(lkJb + 1) & 7u) << 2) | (ha << 5) | (hi << 6)); }
`;

const DECODE = `    { uvec4 hT = texelFetch(uHA, ivec2(gl_FragCoord.xy), 0); if (hT.w == 0xffffffffu) { discard; return; } ink = uintBitsToFloat(hT.x); cov = uintBitsToFloat(hT.y);
      uint hk = hT.w & 3u; int hi = int(hT.w >> 6); lkJb = int((hT.w >> 2) & 7u) - 1; lkKib = -1; lkCs = -1;
      if (hk == 1u) { lab = hi; lkKb = uintBitsToFloat(hT.z); }
      else if (hk == 2u) { vec4 K3 = F(uOK + 6 * hi + 3); bool ha = (hT.w & 32u) != 0u; lab = ha ? int(K3.x) : int(K3.y); lkSb = ha ? K3.z : K3.w; lkKb = uintBitsToFloat(hT.z); lkKib = hi; lkCs = lab; }
      else if (hk == 3u) { lab = hi; lkSb = uintBitsToFloat(hT.z); lkKb = BIG; } }
`;

// K1456 S9: pass C, the carrier. layers()'s two last lines (VTX_LINE: the cut joints' loop and the vertex cap) are
// over half of pass A's compile, and they read only the scan's state (the pieces, the corners, psurf), never the
// faces. Pass C runs the scan, then per configuration rebuilds layers()'s surface entries in its order (entry():
// the pieces within h + aa, then the corners in), takes each entry's D as layers() does, and where D > -aa keeps
// M = the largest of cutJoin over the corners VTX_LINE tries and vtx (`x > M`, so a NaN never wins, as `cjv > v`).
// A' (pass A without those lines) reads M back: v = max(v, M * ss(-aa, aa, D)), exact, since rounding a product
// by s >= 0 keeps the order (max fl(a s) = fl(max(a) s)), and layers()'s `v < 1` gate before the vertex cap
// changes nothing (both terms are at most 1). Per pixel, 128 bits:
//   x, y, z = up to three M values (float bits); w = three 7-bit records at bits 0, 7, 14: configuration mask
//   (bits 0-2) | entry << 3 (bits 3-6), 0 = an empty slot; an entry whose M equals a record's (same entry) joins
//   its mask. Bit 31: a fourth value was lost (A' reads 0 for it). On A_4, L and D_1 at most 2 values a pixel
//   (`.claude/probes/K1456/s9/count9.mjs`, every configuration and surface, ungated by the faces).
// Its route: the same stencil test, cleared to 0 (no value) first; A' reads it at its own pixel.
const LAYERS = "#ifdef FAST\n      if (fast) layers1(); else\n#endif\n      layers(p);\n";
const LAYERS_FN = "void layers(vec2 p) {\n";

const CDECL = `
uvec4 gfCJ = uvec4(0u); // K1456 S9: pass C's output
void cjPut(int cfg, int e, float M) {
  uint cb = 1u << uint(cfg); uint mb = floatBitsToUint(M); bool put = false;
  for (int n = 0; n < 3; n++) {
    uint sh = uint(7 * n); uint mt = (gfCJ.w >> sh) & 127u;
    if (mt == 0u) { gfCJ.w |= (cb | (uint(e) << 3u)) << sh; if (n == 0) gfCJ.x = mb; else if (n == 1) gfCJ.y = mb; else gfCJ.z = mb; put = true; break; }
    uint cv = n == 0 ? gfCJ.x : n == 1 ? gfCJ.y : gfCJ.z;
    if ((mt >> 3u) == uint(e) && cv == mb) { gfCJ.w |= cb << sh; put = true; break; }
  }
  if (!put) gfCJ.w |= 0x80000000u;
}
void carry(vec2 p, int cfg) {
  float h = uH; float aa = uAA;
  ns = 0;
#ifdef SCAP
  sOvf = false;
#endif
  for (int j = 0; j < np; j++) { if (!(pd[j] < h + aa)) continue; entry(PSURF(j)); }
  for (int i = 0; i < nk; i++) { if (kIn[i] != 2) continue; int k = kk[i]; entry(int(F(uOK + 6 * k + 1).z)); }
  for (int e = 0; e < ns; e++) {
    int S = sid[e]; float D = -BIG;
    for (int j = 0; j < np; j++) { if (PSURF(j) != S || !(pd[j] < h + aa)) continue; float X = pd[j]; if (h - X > D) D = h - X; }
    for (int i = 0; i < nk; i++) {
      int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
      if (!kSec[i] || !(K0.z > 0.0)) continue;
      float Dk = krho[i] - K0.z; if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;
    }
    if (!(D > -aa)) continue;
    float M = 0.0;
    for (int i = 0; i < nk; i++) { int k = kk[i]; vec4 J0 = F(uOK + 6 * k); vec4 J1 = F(uOK + 6 * k + 1); if (int(J1.z) != S || J1.x > 0.5 || !(J0.z > 0.0) || F(uOK + 6 * k + 5).w > 0.5) continue; float x = cutJoin(k, S, p).x; if (x > M) M = x; }
    float xv = vtx(S, p).x; if (xv > M) M = xv;
    if (M > 0.0) cjPut(cfg, e, M);
  }
}
`;

const ADECL = `uniform highp usampler2D uCJ; // K1456 S9: pass C's output (gf_halves.ts)
uvec4 gCJ = uvec4(0u); int gCfg = 0;
float cjM(int e) {
  float M = 0.0;
  for (int n = 0; n < 3; n++) { uint mt = (gCJ.w >> uint(7 * n)) & 127u; if ((mt & (1u << uint(gCfg))) != 0u && int(mt >> 3u) == e) { M = uintBitsToFloat(n == 0 ? gCJ.x : n == 1 ? gCJ.y : gCJ.z); break; } }
  return M;
}
`;

const CJ_READ = "    if (v < 1.0 && D > -aa) { float jv = cjM(e) * ss(-aa, aa, D); if (jv > v) v = jv; } // K1456 S9: VTX_LINE, from pass C\n";

const once = (src: string, s: string, what: string): number => {
  const i = src.indexOf(s);
  if (i < 0 || src.indexOf(s, i + 1) >= 0) throw new Error(`gf halves: ${what} not found once`);
  return i;
};

// K1456 S17: pass A's faces in one loop. layers() walked the piece faces (each with a burial loop over the pieces,
// the fold test, a loop over the corners with inSector / outsideArms, the hairpin, home and end-arm burials) and
// then 26J's corner faces (a burial loop over the pieces with armBur, then fillBur, whose loop over the corners
// has its own inSector / outsideArms); the compiler inlines each callee at every site, and pass A became the
// slowest first-picture compile (about 11.0 s offline after S16). One loop walks the same faces in the same order
// (every piece face, then the corner faces in 26J's order), so D is final before a tangent face reads it and v
// keeps the same running maximum with the same first winner on a tie; it has one burial loop (one pieceD site
// for both kinds of face) and one loop over the corners (fillBur inline, a piece face's sector test as its first
// clause: it ends the loop with burial 1 where the old loop set bur = 1), with each face's same statements on the
// same values. A corner face skips a piece at dm >= h, where its burial was 1 - ss(h - 2 aa, h, dm) = 0, which
// never raised bur; fillBur's Q0 is the prelude's K0 (the same texel). Only pass A is rewritten (pass C and B have
// no faces); the full program keeps 26J's two loops.
const FACES_OLD = `    for (int j = 0; j < np; j++) {
      if (PSURF(j) != S || !(pd[j] < h + aa)) continue;
      float X = pd[j]; if (h - X > D) D = h - X;
      if (!(X > h - W - aa && X > 1e-12)) continue;
#ifdef PKQ
      vec2 f = footQ(j, p.x, p.y);
#else
      vec2 f = vec2(pfx[j], pfy[j]);
#endif
      float fo = -1.0; float f0 = 0.0; // K1482 s27: q's shallow own fold (eval.ts), taken once a piece reaches q
      vec2 q = f + (h * (p - f)) / X;
      float bur = 0.0;
      for (int m = 0; m < np && bur < 1.0; m++) {
        if (m == j || PSURF(m) != S) continue;
        float dm = sqrt(pieceD(m, q)); if (!(dm < h)) continue;
        if (fo < 0.0) { f0 = max(0.0, h - sqrt(pieceD(j, q))); fo = f0 * (1.0 - ss(2.0 * aa, 4.0 * aa, f0)); }
        float wb2 = 1.0 - ss(h - 2.0 * aa, h, dm + (JMP(j) ? fo + (f0 - fo) * ss(h - W - aa, h - W + aa, pd[m]) : fo));
        if (wb2 > bur && PC(m) == PC(j) && foldPair(j, m, p)) wb2 = min(wb2, ss(W - aa, W + aa, h - pd[m])); // K1646 s3: a fold cut by sigma
        if (wb2 > bur) bur = wb2;
      }
      for (int i = 0; i < nk && bur < 1.0; i++) {
        int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
        float rq = length(q - K0.xy);
        if (rq > K0.z && rq < K0.w && inSector(k, q) && outsideArms(k, PC(j), q)) bur = 1.0;
      }
      if (bur < 1.0) { float wb2 = 1.0 - ss(h - 2.0 * aa, h, sqrt(foldD(j, S, p, q))); if (wb2 > bur) bur = wb2; } // K1482 s7: a hairpin's own fold
      if (bur < 1.0 && S < -MAXP) { int B = (-1 - j - S) / MAXP - 1; for (int m = 0; m < np && bur < 1.0; m++) { if (PSURF(m) != B || PC(m) == PC(j)) continue; float wb2 = 1.0 - ss(h - W - aa, h - W + aa, pd[m]); if (!(wb2 > bur)) continue; wb2 *= 1.0 - ss(1e-4, 1e-3, abs(pkey[m] + pd[m] * (uZt / h))); if (wb2 > bur) bur = wb2; } } // K1482 s28: home burial
#if !defined(SPLIT2) || defined(SPLITK)
      if (bur < 1.0 && S >= 0 && (p34[j] & 1) == 1) { for (int m = 0; m < np && bur < 1.0; m++) { int Sm = PSURF(m); if (Sm >= -MAXP || PC(m) == PC(j) || (-1 - m - Sm) / MAXP - 1 != S || ((p34[m] >> 1) & 8388607) - 1 != PC(j)) continue; float wb2 = 1.0 - ss(h - W - aa, h - W + aa, pd[m]); if (wb2 > bur) bur = wb2; } } // K1482 s34: end-arm burial
#endif
      float val = (1.0 - bur) * band2(h - X);
      if (val > v) { v = val; PR(wk = pend[j] ? 3 : 1; wa = PC(j); wb = ptx[j] * (p.y - pfy[j]) - pty[j] * (p.x - pfx[j]) >= 0.0 ? 1 : -1;) }
    }
    for (int fi = 0; fi < 3 * nk; fi++) { // K1456 26J: oneFaceLoop, the corner faces in the old order
      bool isArc = fi < nk;
      int i = isArc ? fi : (fi - nk) / 2;
      int t = isArc ? 0 : (fi - nk) - 2 * i;
      int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
#ifdef KLEAN
      float rho; bool ksJ; int kiJ; KST(i, k, rho, ksJ, kiJ)
      float Dk = rho - K0.z;
      if (isArc) {
        if (!ksJ || !(K0.z > 0.0)) continue;
        if (kiJ == 2 && Dk > D && KXT(k)) D = Dk;
        if (!(rho > 1e-12)) continue;
      }
#else
      float rho = krho[i]; float Dk = rho - K0.z;
      if (isArc) {
        if (!kSec[i] || !(K0.z > 0.0)) continue;
        if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;
        if (!(rho > 1e-12)) continue;
      }
#endif
      vec4 K4 = F(uOK + 6 * k + 4); vec4 K5 = F(uOK + 6 * k + 5);
      vec2 T = t == 1 ? K5.xy : K4.zw;
      float dT = length(p - T);
      if (!isArc && (K1.x > 0.5 || !(dT < W + aa))) continue;
      vec2 pt = isArc ? K0.xy + (K0.z * (p - K0.xy)) / rho : T;
      vec4 C3 = F(uOK + 6 * k + 3); int cT = isArc ? -1 : int(t == 1 ? C3.y : C3.x); // K1482 s37: as the two loops
      float bur = 0.0;
      for (int m = 0; m < np && bur < 1.0; m++) {
        if (m == 0) { jmJ = -1e30; jmN = -1e30; jmR = 0.0; }
        if (cT >= 0 && PSURF(m) == S) { float jd = h - pd[m]; if (JMP(m)) { jd -= W; if (jd > jmJ) { jmJ = jd; jmR = float((p34[m] >> 24) - 1) / 126.0; } } else jmN = max(jmN, jd); }
        if (m == np - 1) bur = max(bur, ss(0.0, 2.0 * aa, jmJ) * (1.0 - ss(-aa, aa, jmN)) * (1.0 - jmR)); // K1588 s2: the footprint's disc
        if (PSURF(m) != S || PC(m) == cT) continue;
        float wb2 = 1.0 - ss(h - 2.0 * aa, h, sqrt(pieceD(m, pt)));
        if (wb2 > bur) wb2 *= armBur(k, m, pt, p, S);
        if (wb2 > bur) bur = wb2;
      }
      if (bur < 1.0) bur = max(bur, fillBur(k, pt, p, S));
      float val = isArc ? (1.0 - bur) * band2(Dk) : (1.0 - bur) * band(dT) * ss(-aa, aa, D); // K1407 c1: buried as the arc
      if (val > v) { v = val; PR(wk = isArc ? 2 : 4; wa = k; wb = isArc ? 0 : t;) }
    }
`;
const FACES_NEW = `    for (int fj = 0; fj < np + 3 * nk; fj++) { // K1456 S17: oneFace, the piece faces then 26J's corner faces
      bool isP = fj < np; int j = fj; int fc = max(fj - np, 0);
      bool isArc = fc < nk;
      int i = isArc ? fc : (fc - nk) / 2;
      int t = isArc ? 0 : (fc - nk) - 2 * i;
      int k = -1; vec4 K0 = vec4(0.0); float Dk = 0.0; float dT = 0.0; int cT = -1;
      float X = 0.0; float fo = -1.0; float f0 = 0.0; vec2 q; // K1482 s27: fo, f0: q's shallow own fold (eval.ts), taken once a piece reaches q
      if (isP) {
        if (PSURF(j) != S || !(pd[j] < h + aa)) continue;
        X = pd[j]; if (h - X > D) D = h - X;
        if (!(X > h - W - aa && X > 1e-12)) continue;
#ifdef PKQ
        vec2 f = footQ(j, p.x, p.y);
#else
        vec2 f = vec2(pfx[j], pfy[j]);
#endif
        q = f + (h * (p - f)) / X;
      } else {
        k = kk[i]; K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
        float rho = krho[i]; Dk = rho - K0.z;
        if (isArc) {
          if (!kSec[i] || !(K0.z > 0.0)) continue;
          if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;
          if (!(rho > 1e-12)) continue;
        }
        vec4 K4 = F(uOK + 6 * k + 4); vec4 K5 = F(uOK + 6 * k + 5);
        vec2 T = t == 1 ? K5.xy : K4.zw;
        dT = length(p - T);
        if (!isArc && (K1.x > 0.5 || !(dT < W + aa))) continue;
        q = isArc ? K0.xy + (K0.z * (p - K0.xy)) / rho : T;
        vec4 C3 = F(uOK + 6 * k + 3); cT = isArc ? -1 : int(t == 1 ? C3.y : C3.x); // K1482 s37: as the two loops
      }
      float bur = 0.0;
      for (int m = 0; m < np && bur < 1.0; m++) {
        if (!isP) {
          if (m == 0) { jmJ = -1e30; jmN = -1e30; jmR = 0.0; }
          if (cT >= 0 && PSURF(m) == S) { float jd = h - pd[m]; if (JMP(m)) { jd -= W; if (jd > jmJ) { jmJ = jd; jmR = float((p34[m] >> 24) - 1) / 126.0; } } else jmN = max(jmN, jd); }
          if (m == np - 1) bur = max(bur, ss(0.0, 2.0 * aa, jmJ) * (1.0 - ss(-aa, aa, jmN)) * (1.0 - jmR)); // K1588 s2: the footprint's disc
        } else if (S < -MAXP || (S >= 0 && (p34[j] & 1) == 1)) { // the home and end-arm burials' terms (oneFace's note)
          int Sm = PSURF(m);
          if (S < -MAXP && Sm == (-1 - j - S) / MAXP - 1 && PC(m) != PC(j)) { float wb2 = 1.0 - ss(h - W - aa, h - W + aa, pd[m]); if (wb2 > bur) { wb2 *= 1.0 - ss(1e-4, 1e-3, abs(pkey[m] + pd[m] * (uZt / h))); if (wb2 > bur) bur = wb2; } } // K1482 s28: home burial
#if !defined(SPLIT2) || defined(SPLITK)
          if (S >= 0 && Sm < -MAXP && PC(m) != PC(j) && (-1 - m - Sm) / MAXP - 1 == S && ((p34[m] >> 1) & 8388607) - 1 == PC(j)) { float wb2 = 1.0 - ss(h - W - aa, h - W + aa, pd[m]); if (wb2 > bur) bur = wb2; } // K1482 s34: end-arm burial
#endif
        }
        if (PSURF(m) != S || (isP ? m == j : PC(m) == cT)) continue;
        float dm = sqrt(pieceD(m, q)); if (!(dm < h)) continue; // a corner face's burial there is 0: ss(h - 2 aa, h, dm) = 1
        float wb2;
        if (isP) {
          if (fo < 0.0) { f0 = max(0.0, h - sqrt(pieceD(j, q))); fo = f0 * (1.0 - ss(2.0 * aa, 4.0 * aa, f0)); }
          wb2 = 1.0 - ss(h - 2.0 * aa, h, dm + (JMP(j) ? fo + (f0 - fo) * ss(h - W - aa, h - W + aa, pd[m]) : fo));
          if (wb2 > bur && PC(m) == PC(j) && foldPair(j, m, p)) wb2 = min(wb2, ss(W - aa, W + aa, h - pd[m])); // K1646 s3: a fold cut by sigma
        } else {
          wb2 = 1.0 - ss(h - 2.0 * aa, h, dm);
          if (wb2 > bur) wb2 *= armBur(k, m, q, p, S);
        }
        if (wb2 > bur) bur = wb2;
      }
      if (bur < 1.0) { // a piece face's point in another corner's fill (bur 1), or a corner face's fillBur, inline
        vec2 iq = q; int own = isP ? PC(j) : -1; float bq = 0.0;
        if (!isP) { float inF = K0.z > 0.0 ? min(uAA, 0.5 * K0.z) / K0.z : 0.0; iq = q + (K0.xy - q) * inF; bq = band(length(p - q)); }
        float lim = uH - 2.0 * uAA; float lim2 = lim * lim;
        float fbur = 0.0;
        for (int i2 = 0; i2 < nk; i2++) {
          int k2 = kk[i2]; if (k2 == k) continue; vec4 L0 = F(uOK + 6 * k2); vec4 L1 = F(uOK + 6 * k2 + 1); if (int(L1.z) != S) continue;
          float rq = length(iq - L0.xy); float rqq = isP ? rq : length(q - L0.xy);
          if (!((rq > L0.z || rqq > L0.z) && rq < L0.w && inSector(k2, iq) && outsideArms(k2, own, iq))) continue;
          if (isP) { fbur = 1.0; break; }
          float b = rq > L0.z ? 1.0 : 0.0;
          vec2 dv = L0.xy - K0.xy; float d2 = dot(dv, dv); float d = sqrt(d2);
          if (d > 1e-9) {
            float a = (K0.z * K0.z - L0.z * L0.z + d2) / (2.0 * d); float hh2 = K0.z * K0.z - a * a;
            if (hh2 >= 0.0) {
              vec2 u = dv / d; vec2 bc = K0.xy + a * u; float hh = sqrt(hh2);
              float sg = (q.x - bc.x) * -u.y + (q.y - bc.y) * u.x >= 0.0 ? hh : -hh;
              vec2 xc = vec2(bc.x - u.y * sg, bc.y + u.x * sg);
              bool inTube = false;
              for (int m = 0; m < np; m++) { if (PSURF(m) == S && pieceD(m, xc) < lim2) { inTube = true; break; } }
              if (!inTube) { float bX = band(length(p - xc)); b = bq > bX ? 1.0 - bX / bq : 0.0; }
            }
          }
          if (b > fbur) fbur = b;
          if (fbur >= 1.0) break;
        }
        bur = max(bur, fbur);
      }
      if (isP) {
        if (bur < 1.0) { float wb2 = 1.0 - ss(h - 2.0 * aa, h, sqrt(foldD(j, S, p, q))); if (wb2 > bur) bur = wb2; } // K1482 s7: a hairpin's own fold
      }
      float val = isP ? (1.0 - bur) * band2(h - X) : isArc ? (1.0 - bur) * band2(Dk) : (1.0 - bur) * band(dT) * ss(-aa, aa, D); // K1407 c1: a tangent face buried as the arc
      if (val > v) { v = val; PR(if (isP) { wk = pend[j] ? 3 : 1; wa = PC(j); wb = ptx[j] * (p.y - pfy[j]) - pty[j] * (p.x - pfx[j]) >= 0.0 ? 1 : -1; } else { wk = isArc ? 2 : 4; wa = k; wb = isArc ? 0 : t; }) }
    }
`;

// K1456 S17: foldD's two passes over j's segments (p's nearest segment's direction t, then q's nearest segment
// turned back from t) as one loop over twice the range: each pass's statements on the same values, t final (and
// tl taken from it) before the first second-pass segment.
const FOLDD_OLD = `  vec2 t = vec2(0.0); float dp = BIG;
  for (int r = qlo; r <= qhi; r++) {
    int k = r; if (closed) k = pmod(k, nseg); else if (k < 0 || k >= nseg) continue;
    vec4 A = F(uOV + v0 + k); vec4 B = F(uOV + v0 + k + 1);
    vec2 a = A.xy; vec2 dd = B.xy - a;
    float l2 = dot(dd, dd); float u = l2 > 0.0 ? clamp(dot(p - a, dd) / l2, 0.0, 1.0) : 0.0;
    vec2 e = p - a - dd * u; float e2 = dot(e, e);
    if (e2 < dp) { dp = e2; t = dd; }
  }
  float tl = length(t); float d2 = BIG;
  for (int r = qlo; r <= qhi; r++) {
    int k = r; if (closed) k = pmod(k, nseg); else if (k < 0 || k >= nseg) continue;
    vec4 A = F(uOV + v0 + k); vec4 B = F(uOV + v0 + k + 1);
    vec2 a = A.xy; vec2 dd = B.xy - a;
    float l2 = dot(dd, dd); if (!(dot(dd, t) < -0.5 * sqrt(l2) * tl)) continue;
    float u = l2 > 0.0 ? clamp(dot(q - a, dd) / l2, 0.0, 1.0) : 0.0;
    vec2 e = q - a - dd * u; float e2 = dot(e, e);
    if (e2 < d2) d2 = e2;
  }
  return d2;
}
`;
const FOLDD_NEW = `  vec2 t = vec2(0.0); float dp = BIG; float tl = 0.0; float d2 = BIG; int nr = qhi - qlo + 1;
  for (int it = 0; it < 2 * nr; it++) { // K1456 S17: both passes in one loop (FOLDD_OLD's note)
    bool ph = it >= nr; int r = qlo + (ph ? it - nr : it);
    if (it == nr) tl = length(t);
    int k = r; if (closed) k = pmod(k, nseg); else if (k < 0 || k >= nseg) continue;
    vec4 A = F(uOV + v0 + k); vec4 B = F(uOV + v0 + k + 1);
    vec2 a = A.xy; vec2 dd = B.xy - a;
    float l2 = dot(dd, dd); if (ph && !(dot(dd, t) < -0.5 * sqrt(l2) * tl)) continue;
    vec2 x = ph ? q : p;
    float u = l2 > 0.0 ? clamp(dot(x - a, dd) / l2, 0.0, 1.0) : 0.0;
    vec2 e = x - a - dd * u; float e2 = dot(e, e);
    if (!ph) { if (e2 < dp) { dp = e2; t = dd; } } else if (e2 < d2) d2 = e2;
  }
  return d2;
}
`;

/** K1456 S17: pass A's face loops as one (FACES_NEW's note), and foldD's two passes as one loop (FOLDD_OLD's). */
function oneFace(a: string): string {
  const i = once(a, FACES_OLD, "pass A's face loops");
  a = a.slice(0, i) + FACES_NEW + a.slice(i + FACES_OLD.length);
  const f = once(a, FOLDD_OLD, "pass A's foldD loops");
  return a.slice(0, f) + FOLDD_NEW + a.slice(f + FOLDD_OLD.length);
}
const net = (s: string, open: string, close: RegExp): number => s.split(open).length - s.split(close).length;

/** The packed look form's full program (packForm(lookForm(...)), reveal or not) as pass C's, pass A's and pass B's
 * sources, drawn in that order. */
export function gfHalves(src: string): [string, string, string] {
  const l0 = once(src, LOOP, "the configuration loop");
  const l1 = once(src, LOOK, "the look");
  const l2 = once(src, OUT, "the output");
  const l2e = src.indexOf("\n", l2) + 1;
  const m = once(src, MAIN, "main");
  const la = once(src, LAYERS, "the layers call");
  const lf = once(src, LAYERS_FN, "layers()");
  once(src, VTX_LINE, "the vertex cap");
  if (!(lf < m && m < l0 && l0 < la && la < l1 && l1 < l2) || !WRITE.test(src)) throw new Error("gf halves: the source's layout");
  if (/^#define (SORTIN|KLEAN|PROBE)\b/m.test(src)) throw new Error("gf halves: pass C reads layers()'s plain entry order");
  const maxs = /^#define MAXS (\d+)/m.exec(src);
  if (!maxs || +maxs[1] > 16) throw new Error("gf halves: pass C keeps an entry in 4 bits");
  const cut = src.slice(la, l2e);
  if (net(cut, "{", /\}/) !== -1 || net(cut, "#if", /#endif/) !== 0) throw new Error("gf halves: pass C's cut");
  const c = (src.slice(0, m) + CDECL + src.slice(m, la) + "      carry(p, cfg);\n    }\n" + src.slice(l2e))
    .replace(WRITE, "  oP = gfCJ; // K1456 S9: pass C");
  const a0 = (src.slice(0, lf) + ADECL + src.slice(lf, m) + "\nuvec4 gfHA = uvec4(0u); // K1456 S6: pass A's output" + MAIN
    + "  gCJ = texelFetch(uCJ, ivec2(gl_FragCoord.xy), 0);\n" + src.slice(m + MAIN.length, l0) + LOOP + "      gCfg = cfg;\n"
    + src.slice(l0 + LOOP.length, l1) + ENCODE + src.slice(l2e))
    .replace(VTX_LINE, CJ_READ).replace(WRITE, "  oP = gfHA; // K1456 S6: pass A");
  const a = oneFace(a0); // K1456 S17
  const b = src.slice(0, m) + "\nuniform highp usampler2D uHA; // K1456 S6: pass A's output" + src.slice(m, l0) + DECODE + src.slice(l1);
  return [c, a, b];
}

/** Pass A's target: one RGBA32UI texture over the GfTarget's depth-stencil (which carries the route). */
export class GfHalf {
  readonly gl: WebGL2RenderingContext;
  readonly fbo: WebGLFramebuffer;
  readonly tex: WebGLTexture;
  private ds: WebGLRenderbuffer | null = null;
  w = 0; h = 0;
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.fbo = gl.createFramebuffer()!;
    this.tex = gl.createTexture()!;
  }

  /** Bind the framebuffer at w x h over ds (the target's depth-stencil, already sized w x h). */
  bind(w: number, h: number, ds: WebGLRenderbuffer): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    let changed = false;
    if (w !== this.w || h !== this.h) {
      this.w = w; this.h = h; changed = true;
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, w, h, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    }
    if (ds !== this.ds || changed) {
      this.ds = ds;
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, ds);
      const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`gf half incomplete (${st})`);
    }
  }

  dispose(): void {
    this.gl.deleteFramebuffer(this.fbo);
    this.gl.deleteTexture(this.tex);
  }
}
