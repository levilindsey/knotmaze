// K1632 s1 finder. Row 7's cause: a crossing's key window (K1451 pinWL / pinWR) ends while its two ribbons still
// overlap (the raw reach of the overlap runs past it), so in that overlap tail both keys read 0, the dome alone orders
// the two threads and neither border draws: one thread's border stops in a cap beside its neighbour's (the hook).
//   dump:    GF_SRC=<tree> [GF_NOCLIP=1] npx tsx finder.mts dump <capDir> <out.json>
//   compare: npx tsx finder.mts cmp <raw.json> <master.json> <stage.json>
// A SITE is a (pin, side) whose window is cut more than 0.1 h short of the raw reach, the reach being over win + 0.1 h
// (an overlap tail with no depth order). "end" = the side was cut to win because the pin sits at the far end of an arm
// / home interval on its chain (master treats it as inside; the K1632 rule does not): told apart by the dump's clip.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const [mode, ...args] = process.argv.slice(2);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
if (mode === "dump") {
  const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
  const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
  const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
  const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
  const [capDir, out] = args;
  const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
  const aa = 0.5 / Math.abs(A[0]);
  const T: any = withHome(buildTables(scene, { aa, kRetry: true }), true);
  // each pin's device point (the chain's polyline at pinS) for the place list
  const at = (c: number, s: number): [number, number] => {
    const v0 = T.cV0[c]; const n = T.cNV[c];
    for (let i = 0; i + 1 < n; i++) { const a = T.vs[v0 + i]; const b = T.vs[v0 + i + 1]; if (s >= a && s <= b) { const t = b > a ? (s - a) / (b - a) : 0; const x = T.vx[v0 + i] + t * (T.vx[v0 + i + 1] - T.vx[v0 + i]); const y = T.vy[v0 + i] + t * (T.vy[v0 + i + 1] - T.vy[v0 + i]); return [x * A[0] + A[4], y * A[3] + A[5]]; } }
    return [T.vx[v0] * A[0] + A[4], T.vy[v0] * A[3] + A[5]];
  };
  const chain: number[] = []; const px: number[] = []; const py: number[] = [];
  for (let c = 0; c < T.nC; c++) for (let q = T.cPin0[c]; q < T.cPin0[c] + T.cPinN[c]; q++) { chain[q] = c; const [x, y] = at(c, T.pinS[q]); px[q] = +x.toFixed(1); py[q] = +y.toFixed(1); }
  const L = (a: any) => Array.from(a as ArrayLike<number>);
  writeFileSync(out, JSON.stringify({ win: T.win, h: T.h, pinS: L(T.pinS), pinZ: L(T.pinZ), WL: L(T.pinWL), WR: L(T.pinWR), chain, px, py,
    nC: T.nC, cClosed: L(T.cClosed), cLen: L(T.cLen), cPin0: L(T.cPin0), cPinN: L(T.cPinN), cArm0: L(T.cArm0), cArmN: L(T.cArmN), aSR: L(T.aSR), aDir: L(T.aDir), aL: L(T.aL), aHome: L(T.aHome) }));
  console.log(`dumped ${T.pinS.length} pins win ${T.win} h ${T.h}`);
} else if (mode === "cmp") {
  const [rawF, mF, sF, listF] = args;
  const R = JSON.parse(readFileSync(rawF, "utf8")); const M = JSON.parse(readFileSync(mF, "utf8")); const S = JSON.parse(readFileSync(sF, "utf8"));
  const tol = 0.1 * R.h; const win = R.win;
  // the free arc each side: to the nearest arm / home interval [aSR, aSR + aDir max(aL, aHome)] on the pin's chain,
  // computed here independently of src: inside one = 0 both sides, AT its far end (within 1e-9) = 0 on the facing side.
  const dL: number[] = []; const dR: number[] = [];
  for (let c = 0; c < R.nC; c++) {
    const closed = R.cClosed[c] === 1; const len = R.cLen[c]; const md = (v: number) => ((v % len) + len) % len;
    for (let q = R.cPin0[c]; q < R.cPin0[c] + R.cPinN[c]; q++) {
      const s = R.pinS[q]; let l = Infinity, rr = Infinity;
      for (let i = R.cArm0[c]; i < R.cArm0[c] + R.cArmN[c]; i++) {
        const ext = Math.max(R.aL[i], R.aHome[i]); if (!(ext > 0)) continue;
        const t = closed ? md((s - R.aSR[i]) * R.aDir[i]) : (s - R.aSR[i]) * R.aDir[i];
        if (Math.abs(t - ext) <= 1e-9) { if (R.aDir[i] > 0) l = 0; else rr = 0; continue; }
        if (t >= 0 && t < ext) { l = 0; rr = 0; break; }
        // outside: the arc to the interval's near end each way
        const e2 = R.aSR[i] + R.aDir[i] * ext; const lo = Math.min(R.aSR[i], e2), hi = Math.max(R.aSR[i], e2);
        if (closed) { rr = Math.min(rr, md(lo - s)); l = Math.min(l, md(s - hi)); }
        else if (lo > s) rr = Math.min(rr, lo - s); else l = Math.min(l, s - hi);
      }
      dL[q] = l; dR[q] = rr;
    }
  }
  let siteM = 0, siteS = 0, worse = 0, grown = 0, newS = 0;
  const lines: string[] = [];
  for (let q = 0; q < R.pinS.length; q++) for (const side of ["WL", "WR"] as const) {
    const r = R[side][q]; const m = M[side][q]; const s = S[side][q]; const d = side === "WL" ? dL[q] : dR[q];
    const g = s > m + 1e-9; if (s < m - 1e-9) worse++; if (g) grown++;
    const free = Math.min(r, d); // the overlap's reach within free arc (outside every junction's arm and home)
    const isM = r > win + tol && m < free - tol; const isS = r > win + tol && s < free - tol;
    if (isM) siteM++; if (isS) siteS++; if (isS && !isM) newS++;
    if (isM || isS || g || s < m - 1e-9) lines.push(`q${q} c${M.chain[q]} s ${R.pinS[q].toFixed(3)} ${R.pinZ[q] > 0 ? "over" : "under"} ${side} raw ${r.toFixed(3)} free ${free.toFixed(3)} master ${m.toFixed(3)} stage ${s.toFixed(3)} at (${M.px[q]},${M.py[q]})${isM ? " M" : ""}${isS ? " S" : ""}${g ? " G" : ""}`);
  }
  console.log(`sites master ${siteM} stage ${siteS} (new ${newS}) | windows grown ${grown} shrunk ${worse}`);
  if (listF) writeFileSync(listF, lines.join("\n") + "\n");
}
