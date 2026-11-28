// K1604 s9: the CPU mirror of the look's gap cut (gf_look.ts lkGap, lkCut, lkBall, lkFringe, lkGwSlot, lkWinM, lkNearOn, and s8a's
// lkPass), fed the real tables: GfEval (instrumented copy, eval9.gen.ts, records which piece or corner is the label) for the
// pieces and label, packTables' data texture for every F() read, GfGapTable.values for the gap texels (uGw). Three modes:
//   master  lkGap as on master (34f0b1d1d, = 2d568b925's src)
//   s8a     071c126f9's lkGap (jn / pj / lkPass)
//   pW      s8a + s8/pW.json (window off in corner cells, slot kept)
// Markers (lkMarker) and FX are not mirrored (no marker near the places; uFxLive 0, uExLive 0 under xp=off).
//   GF_SRC=<tree> npx tsx gapmir.mts <capDir> <gwDir> <mode> px:py ...        per-pixel tables
//   GF_SRC=<tree> npx tsx gapmir.mts <capDir> <gwDir> <mode> --win cx cy half out.json   a window: ink, cut, label
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const tablesUrl = pathToFileURL(join(SRC, "src/render/gpu_field/tables.ts")).href;
const { buildTables, withHome } = await import(tablesUrl);
const { CTRL_ARC } = await import(pathToFileURL(join(SRC, "src/render/gpu_field/gf_build.ts")).href);
const { packTables } = await import(pathToFileURL(join(SRC, "src/render/gpu_field/gf_pack.ts")).href);
const L = await import(pathToFileURL(join(SRC, "src/render/gpu_field/gf_look.ts")).href);
// --- the instrumented GfEval
{
  let s = readFileSync(join(SRC, "src/render/gpu_field/eval.ts"), "utf8");
  const rep = (a: string, b: string) => { if (!s.includes(a)) throw new Error("eval9: site missing: " + a.slice(0, 80)); s = s.split(a).join(b); };
  rep('from "./tables";', `from "${tablesUrl}";`);
  rep("constructor(T: GfTables) { this.T = T; }", "constructor(T: GfTables) { this.T = T; (this as any).dJ = new Int32Array(64); (this as any).dK = new Int32Array(64); }");
  rep("o.ink = 0; o.cov = 0; o.chain = -1;", "(this as any).bOwn = 0; (this as any).bJ = -2; (this as any).bK = -1; (this as any).bKey = 0; o.ink = 0; o.cov = 0; o.chain = -1;");
  rep("this.scch[e] = this.pc[j]; this.scs[e] = this.ps[j]; }", "this.scch[e] = this.pc[j]; this.scs[e] = this.ps[j]; (this as any).dJ[e] = j; (this as any).dK[e] = -1; }");
  rep("this.scch[e] = nearerA ? T.kCa[k] : T.kCb[k]; this.scs[e] = nearerA ? T.kSa[k] : T.kSb[k]; }", "this.scch[e] = nearerA ? T.kCa[k] : T.kCb[k]; this.scs[e] = nearerA ? T.kSa[k] : T.kSb[k]; (this as any).dJ[e] = -1; (this as any).dK[e] = k; }");
  rep("this.labC = top >= 0 ? this.scch[top] : -1; this.labS = top >= 0 ? this.scs[top] : 0;", "this.labC = top >= 0 ? this.scch[top] : -1; this.labS = top >= 0 ? this.scs[top] : 0; (this as any).dLJ = top >= 0 ? (this as any).dJ[top] : -2; (this as any).dLK = top >= 0 ? (this as any).dK[top] : -1; (this as any).dLKey = top >= 0 ? this.sckey[top] : 0;");
  rep("if (w > bestW) { bestW = w; lab = this.labC;", "if (w > bestW) { bestW = w; (this as any).bJ = (this as any).dLJ; (this as any).bK = (this as any).dLK; (this as any).bKey = (this as any).dLKey; lab = this.labC;");
  rep("if (lab < 0 && ink > 0) { lab = own; labS = T.kSa[thruK]; }", "if (lab < 0 && ink > 0) { lab = own; labS = T.kSa[thruK]; (this as any).bOwn = 1; (this as any).bThru = thruK; }");
  writeFileSync(join(HERE, "eval9.gen.ts"), s);
}
const { GfEval } = await import(pathToFileURL(join(HERE, "eval9.gen.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const argv = process.argv.slice(2);
const [capDir, gwDir, MODE] = argv;
if (!["master", "s8a", "pW"].includes(MODE)) throw new Error("mode: master | s8a | pW");
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const G = dec(JSON.parse(readFileSync(join(gwDir, "gw_gf.json"), "utf8")));
const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
const aa = 0.5 / Math.abs(A[0]);
const T = withHome(buildTables(scene, { aa, kRetry: true }), true);
const ev: any = new GfEval(T); ev.fadeLength = L.lookFade(G);
const PK = packTables(T); const DT: Float32Array = PK.data; const O = PK.o;
const F = (i: number): number[] => [DT[4 * i], DT[4 * i + 1], DT[4 * i + 2], DT[4 * i + 3]];
// gap texels, as gf_app.ts gwSnap assembles the source (s6/near.mts)
const jl = new Map(), jp = new Map(), jw = new Map(); const ja = L.gfJointArcs(T, jl, jp, jw);
const fh = G.style.threadWidth / 2, gapM = L.lookGap(G), fadeL = L.lookFade(G);
const GWV: Float32Array = new L.GfGapTable().values({ kd: G.kd, kcv: G.kcv, chainSamples: G.chainSamples, crossings: G.crossings, fillHalf: fh, margin: gapM, fade: fadeL,
  joints: G.junctionArcCtrls, jointClear: L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), jointArcs: ja, jointLats: jl, jointPartners: jp, jointWedges: jw });
const GW4 = (i: number): number[] => [GWV[4 * i], GWV[4 * i + 1], GWV[4 * i + 2], GWV[4 * i + 3]];
// LKT(c) for the gap walk: (_, pb, count, closed)
const LKH: number[][] = []; { let pb = 0; for (let c = 0; c < G.chainSamples.length; c++) { const sm = G.chainSamples[c], k = G.kcv[c]; if (!(sm && sm.count >= 1 && k && k.nCtrl >= 1)) { LKH.push([0, 0, 0, 0]); continue; } LKH.push([0, pb, sm.count, k.closed ? 1 : 0]); pb += sm.count + (k.closed ? 1 : 0); } }
const uH = T.h, uW = T.W, uAA = T.aa, uZt = T.zt, uLkG = gapM, uLkF = fadeL, BIG = 1e30;
const GAP_EXIT_PAD = 0.05;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const fract = (x: number) => x - Math.floor(x);
const pmod = (a: number, n: number) => a - n * Math.floor(a / n);
const len = (x: number, y: number) => Math.hypot(x, y);
const C0 = (c: number) => F(O.ch + 3 * c);
const VV = (v: number) => F(O.v + v);
// --- the look's walks
function lookQ(j: number, p: number[]): number[] {
  const c = ev.pc[j]; const [cV0, cNV, cl] = C0(c); const nseg = cNV - 1; const closed = cl > 0.5;
  let bd = BIG; let bq = [0, 0];
  for (let q = ev.plo[j]; q <= ev.phi[j]; q++) {
    const qq = closed ? pmod(q, nseg) : q; const v = cV0 + qq; const Av = VV(v), Bv = VV(v + 1);
    const dx = Bv[0] - Av[0], dy = Bv[1] - Av[1], l2 = dx * dx + dy * dy;
    const u = l2 > 0 ? clamp(((p[0] - Av[0]) * dx + (p[1] - Av[1]) * dy) / l2, 0, 1) : 0;
    const ex = p[0] - Av[0] - dx * u, ey = p[1] - Av[1] - dy * u, d2 = ex * ex + ey * ey;
    if (d2 < bd) { bd = d2; bq = [qq, u]; }
  }
  return bq;
}
function lookQs(c: number, s: number): number[] {
  const [cV0, cNV] = C0(c); let lo = 0, hi = cNV - 1;
  for (let it = 0; it < 24; it++) { if (hi - lo <= 1) break; const m = (lo + hi) >> 1; if (VV(cV0 + m)[2] <= s) lo = m; else hi = m; }
  const a = VV(cV0 + lo)[2], b = VV(cV0 + lo + 1)[2];
  return [lo, b > a ? clamp((s - a) / (b - a), 0, 1) : 0];
}
const lkFoot = (c: number, q: number[]) => { const v = C0(c)[0] + Math.trunc(q[0]); const a = VV(v), b = VV(v + 1); return [a[0] + (b[0] - a[0]) * q[1], a[1] + (b[1] - a[1]) * q[1]]; };
const lkArc = (c: number, q: number[]) => { const v = C0(c)[0] + Math.trunc(q[0]); const a = VV(v), b = VV(v + 1); return a[2] + (b[2] - a[2]) * q[1]; };
function lkTan(c: number, q: number): number[] { const v = C0(c)[0] + Math.trunc(q); const a = VV(v), b = VV(v + 1); const tx = b[0] - a[0], ty = b[1] - a[1], l = len(tx, ty); return l > 0 ? [tx / l, ty / l] : [1, 0]; }
function lkTanS(c: number, q: number[]): number[] {
  const [v0, nv, cl] = C0(c); const closed = cl > 0.5; const k = Math.trunc(q[0]); const n = closed ? nv - 1 : nv;
  const im = closed ? pmod(k - 1, n) : Math.max(k - 1, 0), i0 = closed ? pmod(k, n) : k, i1 = closed ? pmod(k + 1, n) : Math.min(k + 1, nv - 1), i2 = closed ? pmod(k + 2, n) : Math.min(k + 2, nv - 1);
  const P = (i: number) => VV(v0 + i);
  let ta = [P(i1)[0] - P(im)[0], P(i1)[1] - P(im)[1]], tb = [P(i2)[0] - P(i0)[0], P(i2)[1] - P(i0)[1]];
  const la = Math.max(len(ta[0], ta[1]), 1e-6), lb = Math.max(len(tb[0], tb[1]), 1e-6); ta = [ta[0] / la, ta[1] / la]; tb = [tb[0] / lb, tb[1] / lb];
  const t = [ta[0] + (tb[0] - ta[0]) * q[1], ta[1] + (tb[1] - ta[1]) * q[1]]; const l = len(t[0], t[1]);
  return l > 1e-6 ? [t[0] / l, t[1] / l] : lkTan(c, q[0]);
}
function gwWalk(c: number, q: number[]): { b: number; k: number; u: number; last: number } | null {
  const H = LKH[c]; if (!H || H[2] < 1) return null; const closed = H[3] > 0.5;
  let k = Math.trunc(q[0]); let u = q[1];
  if (!closed && VV(C0(c)[0])[2] < 0) k -= 1;
  const last = closed ? H[2] : H[2] - 1;
  if (k < 0) { k = 0; u = 0; } if (k >= last) { k = last; u = 0; }
  return { b: H[1], k, u, last };
}
function lkWinM(c: number, q: number[]): number { const w = gwWalk(c, q); if (!w) return -64; const a = GW4(w.b + w.k)[0], b = GW4(w.b + Math.min(w.k + 1, w.last))[0]; return a + (b - a) * w.u; }
function lkGwSlot(c: number, q: number[]): number[] {
  const w = gwWalk(c, q); if (!w) return [-1, 0, 0];
  const Av = GW4(w.b + w.k), Bv = GW4(w.b + Math.min(w.k + 1, w.last)); const u = w.u;
  if (Av[1] >= 0 && Math.floor(Bv[1]) === Math.floor(Av[1]) && Math.abs(Bv[2] - Av[2]) < Av[3] + Bv[3]) return [u < 0.5 ? Av[1] : Bv[1], Av[2] + (Bv[2] - Av[2]) * u, Math.max(Math.floor(Av[3]), Math.floor(Bv[3])) + fract(u < 0.5 ? Av[3] : Bv[3])];
  const P = (u < 0.5 && Av[1] >= 0) || Bv[1] < 0 ? Av : Bv; return [P[1], P[2], P[3]];
}
function lkNearOn(c: number, s: number, w: number, p: number[], aU: number, sx: number): number[] {
  const [cV0, cNV, cl] = C0(c); const nseg = cNV - 1; const closed = cl > 0.5;
  let k0 = Math.trunc(s + 0.5); if (!closed && VV(cV0)[2] < 0) k0 += 1;
  const n = Math.min(Math.trunc(w) + 1, 40); const per = closed ? VV(cV0 + nseg)[2] : 0;
  let bd = BIG; let bq = [-1, 0];
  for (let i = -n; i <= n; i++) {
    let q = k0 + i; if (closed) q = pmod(q, nseg); else if (q < 0 || q >= nseg) continue;
    const Av = VV(cV0 + q), Bv = VV(cV0 + q + 1); const dx = Bv[0] - Av[0], dy = Bv[1] - Av[1], l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? clamp(((p[0] - Av[0]) * dx + (p[1] - Av[1]) * dy) / l2, 0, 1) : 0;
    if (aU >= 0) { let da = Av[2] + (Bv[2] - Av[2]) * t - aU; if (per > 0) da -= per * Math.floor(da / per + 0.5); if (Math.abs(da) < sx) continue; }
    const ex = p[0] - Av[0] - dx * t, ey = p[1] - Av[1] - dy * t, d2 = ex * ex + ey * ey;
    if (d2 < bd) { bd = d2; bq = [q, t]; }
  }
  return [Math.sqrt(bd), bq[0], bq[1]];
}
let lkBs = 1, lkTw = 0;
function lkCut(d: number, sinT: number, exg: number, wm: number, pxw: number, sc: number[]): number {
  const inner = ss(uH - uAA, uH + uAA, d); const bs = sc[0] > 0 ? lkBs : 1;
  const fw = Math.max(uLkF * sc[1] * bs * Math.max(sinT, 0.2), 2 * uAA); const e = d - uH - uLkG * sc[0] * bs;
  const kk = clamp((e + 0.5 * pxw) / Math.max(fw, pxw), 0, 1);
  let cut = (1 - kk * kk * (3 - 2 * kk)) * inner * exg;
  let fs = clamp(wm / Math.max(0.5 * uLkF, pxw), 0, 1); fs = fs + (fs * fs * (3 - 2 * fs) - fs) * 0; // placeholder (below)
  fs = clamp(wm / Math.max(0.5 * uLkF, pxw), 0, 1); const sm = fs * fs * (3 - 2 * fs); fs = 1 + (sm - 1) * clamp(e / pxw, 0, 1);
  cut *= clamp(wm / pxw + 0.5, 0, 1) * fs;
  return cut;
}
function lkBall(p: number[], c: number, arc: number): number[] {
  let s = 1, tw = 0;
  for (let i = 0; i < ev.nk; i++) {
    const k = ev.kk[i] & 32767; const K5 = F(O.k + 6 * k + 5); if (K5[3] < 0.5) continue;
    const K3 = F(O.k + 6 * k + 3);
    if (!((Math.trunc(K3[0]) === c && Math.abs(arc - K3[2]) < L.GAP_BALL_ARC) || (Math.trunc(K3[1]) === c && Math.abs(arc - K3[3]) < L.GAP_BALL_ARC))) continue;
    const K0 = F(O.k + 6 * k); const r = len(p[0] - K0[0], p[1] - K0[1]) / Math.max(K0[2] + uW, 1e-6);
    s = Math.min(s, r);
    if (K5[3] < Math.fround(1 + L.GAP_WEDGE_THETA)) tw = Math.max(tw, 1 - ss(L.GAP_OPEN_FULL, L.GAP_OPEN_END, r));
  }
  return [clamp(s, 0, 1), tw];
}
// s8a's lkPass, with its intermediates
function lkPass(cU: number, aU: number, fU: number[], tu: number[], fO: number[], to: number[], tr?: any): boolean {
  const cr = tu[0] * to[1] - tu[1] * to[0]; if (tr) tr.cr = cr;
  if (Math.abs(cr) < 0.2) { if (tr) tr.why = "|cr| < 0.2"; return false; }
  let sX = aU - ((fU[0] - fO[0]) * to[1] - (fU[1] - fO[1]) * to[0]) / cr;
  const c0 = C0(cU); const v0 = Math.trunc(c0[0]); const z0 = VV(v0)[2], z1 = VV(v0 + Math.trunc(c0[1]) - 1)[2];
  if (tr) { tr.sX0 = sX; tr.z0 = z0; tr.z1 = z1; }
  if (c0[2] > 0.5) { const per = z1 - z0; if (per > 0) sX -= per * Math.floor((sX - z0) / per); }
  else if (sX < z0 || sX > z1) { if (tr) tr.why = "sX off the open chain"; return false; }
  const qX = lookQs(cU, sX); const X = lkFoot(cU, qX); const tX = lkTanS(cU, qX);
  const crX = tX[0] * to[1] - tX[1] * to[0]; const off = Math.abs((X[0] - fO[0]) * to[1] - (X[1] - fO[1]) * to[0]);
  if (tr) { tr.sX = sX; tr.X = X; tr.offLine = off; tr.crX = crX; }
  const ok = off <= uH && Math.abs(crX) >= 0.2 && crX * cr > 0;
  if (tr && !ok) tr.why = off > uH ? "X off j's line by > h" : Math.abs(crX) < 0.2 ? "|crX| < 0.2" : "crosses the other way";
  return ok;
}
// --- lkGap, mirrored; ctx = the label state (lkCs, lkKib, lkJb, lkSb), kn = the cell's corner count (CE.w)
function lkGap(key: number, p: number[], qU: number[], cU: number, ctx: any, tr: any): number[] {
  let g = 0, gA = 0;
  const tu = lkTanS(cU, qU); const wm = lkWinM(cU, qU); const pxw = 2 * uAA;
  const jn = MODE !== "master" && ctx.kn > 0; const fJ = jn ? lkFoot(cU, qU) : [0, 0];
  const sl = wm > -pxw ? lkGwSlot(cU, qU) : [-1, 0, 0];
  let sc = [1, 1], scA = [1, 1], jf = false, fo = false; let pk = -1, pkR = -1;
  if (sl[0] >= 0) {
    pk = Math.trunc(fract(sl[2]) * 1024 + 0.5); pkR = Math.trunc(fract(sl[0]) * 4096 + 0.5);
    fo = pkR >= 1024; pkR -= fo ? 1024 : 0;
    if (pkR !== pk) { const fU = lkFoot(cU, qU); if ((tu[0] * (p[1] - fU[1]) - tu[1] * (p[0] - fU[0])) < 0) pk = pkR; }
    if (lkTw >= 1) fo = false;
    jf = pk === 0;
    sc = jf ? [uLkG > 0 ? -pxw / uLkG : 0, 0.3] : [(pk - Math.trunc(pk / 32) * 32) / 31, Math.trunc(pk / 32) / 31];
    scA = jf ? [0.5, 0.45] : sc;
    if (lkTw > 0) { sc = [sc[0] + (1 - sc[0]) * lkTw, sc[1] + (1 - sc[1]) * lkTw]; scA = [scA[0] + (1 - scA[0]) * lkTw, scA[1] + (1 - scA[1]) * lkTw]; if (lkTw >= 1) jf = false; }
  }
  const aU = lkArc(cU, qU); const sx = 2 * uH + uLkG + uLkF + GAP_EXIT_PAD;
  const cS = sl[0] >= 0 ? Math.trunc(sl[0] + 0.5) : -1;
  let g0 = 0;
  const cSelf = ctx.lkCs >= 0 && ctx.lkCs === cU; let cPer = 0;
  if (cSelf) { const c0 = C0(cU); if (c0[2] > 0.5) cPer = VV(Math.trunc(c0[0]) + Math.trunc(c0[1]) - 1)[2]; }
  let oC = -1, oKey = key;
  if (ctx.lkKib >= 0 && ctx.lkJb < 0) {
    const oK3 = F(O.k + 6 * ctx.lkKib + 3), oK4 = F(O.k + 6 * ctx.lkKib + 4);
    const oIsA = cU === Math.trunc(oK3[0]) && ctx.lkSb === oK3[2]; oC = oIsA ? Math.trunc(oK3[1]) : Math.trunc(oK3[0]);
    oKey = Math.max(key, (oIsA ? oK4[1] : oK4[0]) - uZt);
  }
  if (tr) Object.assign(tr, { cU, key: key, aU, qU: [...qU], tu, wm, pxw, sl: [...sl], cS, pk, pkR, jf, fo, sc, scA, cSelf, oC, oKey, jn, lkBs, lkTw, cand: [] as any[] });
  for (let j = 0; j < ev.np; j++) {
    const cj0: any = tr ? { j, c: ev.pc[j], s: +ev.ps[j].toFixed(3), d: +ev.pd[j].toFixed(4), pkey: +ev.pkey[j].toFixed(4) } : null;
    if (tr) tr.cand.push(cj0);
    if (!(ev.pkey[j] > key + uZt)) { if (cj0) cj0.skip = "key <= key + zt"; continue; }
    const qO = lookQ(j, p);
    if (cSelf && ev.pc[j] === cU) { let da = lkArc(cU, qO) - aU; if (cPer > 0) da -= cPer * Math.floor(da / cPer + 0.5); if (Math.abs(da) < sx) { if (cj0) cj0.skip = "corner self (da " + da.toFixed(3) + ")"; continue; } }
    if (ev.pc[j] === oC && !(ev.pkey[j] > oKey + uZt)) { if (cj0) cj0.skip = "corner's other arm below oKey"; continue; }
    const to = lkTanS(ev.pc[j], qO); const sinT = Math.abs(tu[0] * to[1] - tu[1] * to[0]); const exg = 1;
    let wj = wm, pj = false; const ptr: any = tr ? {} : null;
    if (MODE === "s8a" && jn && ev.pd[j] < uH + uLkG + uLkF + 2 * uAA && ev.pc[j] !== cU) { pj = lkPass(cU, aU, fJ, tu, lkFoot(ev.pc[j], qO), to, ptr); if (pj) wj = 1e3; }
    if (MODE === "pW" && jn) { pj = true; wj = 1e3; }
    const cj = lkCut(ev.pd[j], sinT, exg, wj, pxw, scA);
    const wide = MODE === "s8a" ? (cS < 0 || (pj && ev.pc[j] !== cS)) : cS < 0;
    let br = "";
    if (wide) { gA = Math.max(gA, cj); g = Math.max(g, cj); br = cS < 0 ? "cS<0: every higher piece cuts" : "s8a pass lifts: not the slot's over, cuts"; }
    else if (ev.pc[j] === cS) { const cO = jf ? lkCut(ev.pd[j], sinT, exg, wj, pxw, sc) : cj; g = Math.max(g, cO); g0 = Math.max(g0, cj); gA = Math.max(gA, cj); br = "slot's over cS: cuts (outline " + cO.toFixed(3) + ")"; }
    else br = "inside a window, not the slot's over " + cS + ": no cut";
    if (cj0) Object.assign(cj0, { qO: [qO[0], +qO[1].toFixed(3)], sinT: +sinT.toFixed(3), wj: +wj.toFixed(3), cut: +cj.toFixed(4), branch: br, pass: MODE === "s8a" ? (jn && ev.pd[j] < uH + uLkG + uLkF + 2 * uAA && ev.pc[j] !== cU ? { pj, ...ptr } : "not tested") : undefined });
  }
  let far: any = null;
  if (wm > -pxw && g < 0.999 && sl[0] >= 0) {
    const cO = Math.trunc(sl[0] + 0.5); const N = lkNearOn(cO, sl[1], sl[2], p, cO === cU ? aU : -1, sx);
    let nOk = true;
    if (cO === oC && N[1] >= 0) { const sN = lkArc(cO, [N[1], N[2]]); nOk = ev.depth(cO, sN) - N[0] * uZt / uH > oKey + uZt; }
    far = { cO, d: +N[0].toFixed(4), seg: N[1], nOk };
    if (N[1] >= 0 && nOk) {
      const to = lkTanS(cO, [N[1], N[2]]); const sinT = Math.abs(tu[0] * to[1] - tu[1] * to[0]);
      const cN = lkCut(N[0], sinT, 1, wm, pxw, scA);
      if (!fo) g = Math.max(g, jf ? lkCut(N[0], sinT, 1, wm, pxw, sc) : cN);
      if (gA < 0.999 && g0 < 0.999) gA = Math.max(gA, cN);
      Object.assign(far, { sinT: +sinT.toFixed(3), cut: +cN.toFixed(4), used: !fo });
    }
  } else far = wm <= -pxw ? "skipped: wm <= -pxw (no window)" : g >= 0.999 ? "skipped: g >= 0.999" : "skipped: no slot (sl.x < 0)";
  if (tr) { tr.far = far; tr.g = g; tr.gA = gA; }
  return [g, gA];
}
const wx = (px: number) => (px + 0.5 - A[4]) / A[0], wy = (py: number) => (py + 0.5 - A[5]) / A[3];
// one pixel, the look's output site (labels; ball rerun; fringe)
function pixel(px: number, py: number, trace: boolean): any {
  const p = [wx(px), wy(py)]; const o = ev.eval(p[0], p[1]);
  const ink0 = o.ink; const lab = o.chain; const kn = T.cellKN[ev.cellI] ?? 0;
  const R: any = { px, py, wx: +p[0].toFixed(4), wy: +p[1].toFixed(4), ink0: +ink0.toFixed(3), lab, labS: +o.s.toFixed(3), winKind: o.winKind, winA: o.winA, kn, np: ev.np };
  let lkJb = -2, lkSb = 0, lkKb = BIG, lkKib = -1, lkCs = -1;
  if (lab >= 0) {
    if (ev.bOwn) { lkJb = -1; lkSb = T.kSa[ev.bThru]; lkKb = BIG; lkKib = -1; R.labelKind = `fan own (through corner k${ev.bThru}): lkKb = BIG, lkGap not called`; }
    else if (ev.bJ >= 0) { lkJb = ev.bJ; lkKb = ev.bKey; R.labelKind = `piece j${ev.bJ} (chain ${ev.pc[ev.bJ]} s ${ev.ps[ev.bJ].toFixed(3)} d ${ev.pd[ev.bJ].toFixed(4)})`; }
    else { lkJb = -1; lkSb = o.s; lkKb = ev.bKey; lkKib = ev.bK; lkCs = lab; R.labelKind = `corner k${ev.bK} (arms ${T.kCa[ev.bK]}@${T.kSa[ev.bK].toFixed(3)} / ${T.kCb[ev.bK]}@${T.kSb[ev.bK].toFixed(3)}, junction ${T.kJ[ev.bK]})`; }
  }
  let g = [0, 0]; let ink = ink0;
  if (lab >= 0) {
    const lq = lkJb >= 0 ? lookQ(lkJb, p) : lookQs(lab, lkSb);
    R.lq = [lq[0], +lq[1].toFixed(3)]; R.labArc = +lkArc(lab, lq).toFixed(3);
    if (lkKb < BIG) {
      R.key = +lkKb.toFixed(4);
      const ctx = { lkCs, lkKib, lkJb, lkSb, kn };
      const t1: any = trace ? {} : null;
      g = lkGap(lkKb, p, lq, lab, ctx, t1);
      const b2 = lkBall(p, lab, lkArc(lab, lq)); R.ball = b2;
      if (b2[1] > 0 || ((g[0] > 0 || g[1] > 0) && b2[0] < 1)) { lkBs = b2[0]; lkTw = b2[1]; const t2: any = trace ? {} : null; g = lkGap(lkKb, p, lq, lab, ctx, t2); lkBs = 1; lkTw = 0; R.gapRerun = t2; R.gapFirst = t1; }
      else R.gap = t1;
    }
    ink = ink0 * (1 - g[0]);
  } else if (ink0 > 0) {
    let jU = -1, kU = BIG; for (let j = 0; j < ev.np; j++) if (ev.pd[j] < uH + uAA && ev.pkey[j] < kU) { kU = ev.pkey[j]; jU = j; }
    R.labelKind = "no label (AA fringe): lkFringe, lowest covering piece " + jU;
    if (jU >= 0) {
      const fq = lookQ(jU, p); const t1: any = trace ? {} : null;
      g = lkGap(kU, p, fq, ev.pc[jU], { lkCs: -1, lkKib: -1, lkJb: -2, lkSb: 0, kn }, t1); R.gap = t1;
      if (g[1] > 0) { let aT = 0; for (let j = 0; j < ev.np; j++) if (ev.pkey[j] > kU + uZt) aT = Math.max(aT, ss(-uAA, uAA, uH - ev.pd[j])); ink = ink0 * (1 - g[0] * (1 - aT)); }
    }
  } else R.labelKind = "paper";
  R.g = [+g[0].toFixed(4), +g[1].toFixed(4)]; R.ink = +ink.toFixed(3);
  return R;
}
if (argv[3] === "--win") {
  const cx = +argv[4], cy = +argv[5], hf = +argv[6], out = argv[7];
  const W2 = 2 * hf + 1; const ink = new Float32Array(W2 * W2), ink0 = new Float32Array(W2 * W2), g = new Float32Array(W2 * W2), lab = new Int32Array(W2 * W2), lk = new Int8Array(W2 * W2), ls = new Float32Array(W2 * W2);
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
    const r = pixel(cx - hf + x, cy - hf + y, false); const i = y * W2 + x;
    ink[i] = r.ink; ink0[i] = r.ink0; g[i] = r.g[0]; lab[i] = r.lab; ls[i] = r.labS;
    lk[i] = !r.labelKind || r.labelKind === "paper" ? 0 : r.labelKind.startsWith("piece") ? 1 : r.labelKind.startsWith("corner") ? 2 : r.labelKind.startsWith("fan") ? 3 : 4;
  }
  writeFileSync(out, JSON.stringify({ cx, cy, hf, mode: MODE, ink: Array.from(ink), ink0: Array.from(ink0), g: Array.from(g), lab: Array.from(lab), labS: Array.from(ls), kind: Array.from(lk) }));
  console.log("wrote", out);
} else {
  for (const pt of argv.slice(3)) { const [px, py] = pt.split(":").map(Number); console.log(JSON.stringify(pixel(px, py, true), null, 1)); }
}
process.exit(0);
