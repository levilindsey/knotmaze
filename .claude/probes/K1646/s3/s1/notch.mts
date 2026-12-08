// K1687 s2: per far-try corner (the branch's kFar), master's and the branch's mirror ink (GfEval) around it: the
// profile along the corner's bisector through its V point, and along the two outlines from the tangent points to V.
//   npx tsx notch.mts <srcMaster> <srcBranch> <placesJson> <capDir>...   (env NOTCH_JSON=<out.json>)
// Each corner gets the nearest place (placesJson, from places.py) within 30 px of its arc midpoint.
import { readFileSync, writeFileSync } from "node:fs";
import { join, basename } from "node:path";
import { pathToFileURL } from "node:url";
const [sa, sb, plj, ...caps] = process.argv.slice(2);
const load = async (s: string) => ({
  t: await import(pathToFileURL(join(s, "src/render/gpu_field/tables.ts")).href),
  b: await import(pathToFileURL(join(s, "src/render/gpu_field/gf_build.ts")).href),
  e: await import(pathToFileURL(join(s, "src/render/gpu_field/eval.ts")).href),
});
const LA = await load(sa), LB = await load(sb);
const PL = JSON.parse(readFileSync(plj, "utf8"));
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const rows: any[] = [];
for (const cap of caps) {
  const mz = basename(cap);
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA;
  const sc = Math.abs(A[0]); const aa = 0.5 / sc;
  const tab = (L: any) => {
    const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= L.b.CTRL_ARC;
    return L.t.withHome(L.t.buildTables(scene, { aa, kRetry: true }), true);
  };
  const TA: any = tab(LA), TB: any = tab(LB);
  const EA = new LA.e.GfEval(TA), EB = new LB.e.GfEval(TB);
  const inkA = (x: number, y: number) => EA.eval(x, y).ink as number;
  const inkB = (x: number, y: number) => EB.eval(x, y).ink as number;
  const dev = (x: number, y: number) => [x * A[0] + A[4], y * A[3] + A[5]];
  const places = (PL[mz]?.places ?? []) as any[];
  const W = TB.W, h = TB.h, px = 1 / sc;
  if (!TB.kFar) continue;
  for (let k = 0; k < TB.nK; k++) {
    if (TB.kFar[k] !== 1) continue;
    const cx = TB.kCx[k], cy = TB.kCy[k], r = TB.kR[k], th = TB.kTheta[k];
    const tax = TB.kTax[k], tay = TB.kTay[k], tbx = TB.kTbx[k], tby = TB.kTby[k];
    let ux = (tax + tbx) / 2 - cx, uy = (tay + tby) / 2 - cy; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    const s = Math.max(0.05, Math.sin(th / 2)); const dv = r / s; const vx = cx + ux * dv, vy = cy + uy * dv;
    // bisector profile: t from r - 2W to dv + 4W/s
    const prof = (f: (x: number, y: number) => number) => {
      const out: number[] = []; for (let t = r - 2 * W; t <= dv + (4 * W) / s; t += 0.25 * px) out.push(f(cx + ux * t, cy + uy * t)); return out;
    };
    const runAt = (p: number[], i0: number) => { // ink > .5 run through index i0 (or the nearest inked sample within 2 px)
      let i = i0; const lim = Math.round(8); let best = -1;
      for (let d = 0; d <= lim; d++) { if (p[i0 + d] > 0.5) { best = i0 + d; break; } if (p[i0 - d] > 0.5) { best = i0 - d; break; } }
      if (best < 0) return 0; i = best; let a = i, b = i; while (a > 0 && p[a - 1] > 0.5) a--; while (b < p.length - 1 && p[b + 1] > 0.5) b++;
      return (b - a + 1) * 0.25; // px
    };
    const iV = Math.round((dv - (r - 2 * W)) / (0.25 * px));
    const pA = prof(inkA), pB = prof(inkB);
    // outlines Ta->V, Tb->V: min and mean ink, master
    const seg = (f: (x: number, y: number) => number, x0: number, y0: number) => {
      const n = 24; let mn = 1, sm = 0; for (let i = 0; i <= n; i++) { const t = i / n; const v = f(x0 + (vx - x0) * t, y0 + (vy - y0) * t); mn = Math.min(mn, v); sm += v; } return [mn, sm / (n + 1)];
    };
    const [aMin, aMean] = seg(inkA, tax, tay), [bMin, bMean] = seg(inkA, tbx, tby);
    const [m0x, m0y] = dev(cx + ux * r, cy + uy * r);
    let pi = -1, pd = 1e9; places.forEach((p, i) => { const d = Math.hypot(p.x - m0x, p.y - m0y); if (d < pd) { pd = d; pi = i; } });
    // master membership at V's feet on the two chains (the nearest point of each chain's polyline to V)
    const foot = (c: number) => {
      const v0 = TA.cV0[c], n = TA.cNV[c]; let best = 1e9, bs = 0;
      for (let i = v0; i < v0 + n - 1; i++) {
        const ax = TA.vx[i], ay = TA.vy[i], bx = TA.vx[i + 1], by = TA.vy[i + 1]; const dx = bx - ax, dy = by - ay; const L2 = dx * dx + dy * dy || 1e-18;
        const t = Math.max(0, Math.min(1, ((vx - ax) * dx + (vy - ay) * dy) / L2)); const d = Math.hypot(ax + dx * t - vx, ay + dy * t - vy);
        if (d < best) { best = d; bs = TA.vs[i] + (TA.vs[i + 1] - TA.vs[i]) * t; }
      }
      const m = EA.memberAt(c, bs); return { s: bs, d: best / h, g: m.g, ramp: +m.ramp.toFixed(3), z: +((EA as any).mz / h).toFixed(3) };
    };
    const fA = foot(TB.kCa[k]), fB = foot(TB.kCb[k]);
    // master corners with a tangent point near V (distance in W), and the winning term of master's ink on each
    // border half a width in from the outline, W from V toward Ta / Tb
    let nT = 1e9, nTj = -1, nTk = -1;
    for (let q = 0; q < TA.nK; q++) { if (TA.kThru[q] === 1 || !(TA.kR[q] > 0)) continue;
      for (const [px2, py2] of [[TA.kTax[q], TA.kTay[q]], [TA.kTbx[q], TA.kTby[q]]]) { const d = Math.hypot(px2 - vx, py2 - vy) / W; if (d < nT) { nT = d; nTj = TA.kJ[q]; nTk = q; } } }
    const winOn = (tx: number, ty: number) => { const l = Math.hypot(tx - vx, ty - vy) || 1; const ex = (tx - vx) / l, ey = (ty - vy) / l;
      const ix = -ux, iy = -uy; // into the ink, roughly
      const p = EA.eval(vx + ex * W + ix * 0.5 * W, vy + ey * W + iy * 0.5 * W);
      return p.ink > 0.5 ? (p.winKind === 2 || p.winKind === 4 ? `k${p.winA}j${TA.kJ[p.winA]}` : `c${p.winA}`) : "-"; };
    const winA = winOn(tax, tay), winB = winOn(tbx, tby);
    // vtx's corner burial at V (eval.ts vtx): a master corner whose fill holds V (kR < rV < kRmax, in its sector,
    // outside both its arms' tubes deeper than h - 2aa). Reports each corner within W of that: its margin into the
    // annulus (min(rV - kR, kRmax - rV) / W, negative = outside), the sector and arms tests.
    const distC = (c: number, X: number, Y: number) => { const v0 = TA.cV0[c], n = TA.cNV[c]; let best = 1e9;
      for (let i = v0; i < v0 + n - 1; i++) { const ax = TA.vx[i], ay = TA.vy[i], dx = TA.vx[i + 1] - ax, dy = TA.vy[i + 1] - ay; const L2 = dx * dx + dy * dy || 1e-18;
        const t = Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / L2)); best = Math.min(best, Math.hypot(ax + dx * t - X, ay + dy * t - Y)); } return best; };
    const vf: string[] = []; let vfill = 0;
    for (let q = 0; q < TA.nK; q++) { if (TA.kThru[q] === 1 || !(TA.kR[q] > 0)) continue;
      const rV = Math.hypot(vx - TA.kCx[q], vy - TA.kCy[q]); const mg = Math.min(rV - TA.kR[q], TA.kRmax[q] - rV) / W; if (mg < -1) continue;
      const inS = (EA as any).inSector(q, vx, vy) as boolean;
      const outA = distC(TA.kCa[q], vx, vy) > h - 2 * TA.aa && distC(TA.kCb[q], vx, vy) > h - 2 * TA.aa;
      vf.push(`k${q}j${TA.kJ[q]} m${mg.toFixed(2)} s${inS ? 1 : 0} o${outA ? 1 : 0}`);
      if (mg > 0 && inS && outA) vfill = 1;
    }
    const aa2 = TB.kA[k], bb2 = TB.kB[k];
    rows.push({ mz, k, j: TB.kJ[k], a: aa2, b: bb2, ca: TB.kCa[k], cb: TB.kCb[k], th: +(th * 180 / Math.PI).toFixed(1), rpx: +(r * sc).toFixed(1), rh: +(r / h).toFixed(3),
      mid: [Math.round(m0x), Math.round(m0y)], V: dev(vx, vy).map(Math.round), place: pd < 30 ? pi : -1, pd: +pd.toFixed(1),
      runA: runAt(pA, iV), runB: runAt(pB, Math.round((r - (r - 2 * W)) / (0.25 * px))), Wpx: +(W * sc).toFixed(2), hpx: +(h * sc).toFixed(2),
      fA, fB, nT: +nT.toFixed(2), nTj, nTk, winA, winB, vfill, vf: vf.join("; "), aMin: +aMin.toFixed(2), aMean: +aMean.toFixed(2), bMin: +bMin.toFixed(2), bMean: +bMean.toFixed(2),
      LA: [TB.aL[aa2], TB.aLcut[aa2]].map((v: number) => +(v / h).toFixed(2)), LB: [TB.aL[bb2], TB.aLcut[bb2]].map((v: number) => +(v / h).toFixed(2)),
      pA: pA.map((v) => Math.round(v * 9)).join(""), pB: pB.map((v) => Math.round(v * 9)).join("") });
  }
  console.log(`${mz}: ${rows.filter((q) => q.mz === mz).length} far corners`);
}
if (process.env.NOTCH_JSON) writeFileSync(process.env.NOTCH_JSON, JSON.stringify(rows));
