// K1646 s2 follow-up: which census places sit on a tight turn's round end, decided from the scene (the mirror's tables).
//   npx tsx tight.mts <src abs> <capRoot (out/m)> <places json> <maze,...> <out json>
// Per place (its box padded PAD device px): (1) "ball": a corner tables.ts tightTurns flags (kTight, K1572's gate: fillet
// r <= 0.2 h and the end arm turning >= 65 degrees) whose fillet centre or tangent points fall in the box; (2) "hairpin":
// a chain's centreline turning >= HP_TURN degrees within HP_ARC h of arc, a vertex of that run in the box.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, capRoot, placesP, mz, out] = process.argv.slice(2);
const PAD = +(process.env.PAD ?? 8), HP_TURN = +(process.env.HP_TURN ?? 150), HP_ARC = +(process.env.HP_ARC ?? 3);
const t = await import(pathToFileURL(join(src, "src/render/gpu_field/tables.ts")).href);
const b = await import(pathToFileURL(join(src, "src/render/gpu_field/gf_build.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const P = JSON.parse(readFileSync(placesP, "utf8"));
const R: any = {};
for (const m of mz.split(",")) {
  if (!P[m]) continue;
  const cap = join(capRoot, m);
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const sc = Math.abs(A[0]);
  const dx = (x: number) => x * A[0] + A[4], dy = (y: number) => y * A[3] + A[5];
  const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= b.CTRL_ARC;
  const T: any = t.withHome(t.buildTables(scene, { aa: 0.5 / sc, kRetry: true }), true);
  const h = T.h; const vx: Float64Array = T.vx ?? T.cVx, vy: Float64Array = T.vy ?? T.cVy;
  // ball points: kTight corners' centre and tangent points, in device px
  const balls: { k: number; pts: number[][] }[] = [];
  for (let k = 0; k < T.nK; k++) if (T.kTight?.[k] === 1) balls.push({ k, pts: [[dx(T.kCx[k]), dy(T.kCy[k])], [dx(T.kTax[k]), dy(T.kTay[k])], [dx(T.kTbx[k]), dy(T.kTby[k])]] });
  // hairpin runs: per chain, windows of arc <= HP_ARC h whose heading turns >= HP_TURN degrees (signed sum)
  const hp: { c: number; pts: number[][]; turn: number }[] = [];
  if (vx) for (let c = 0; c < T.nC; c++) {
    const v0 = T.cV0[c], n = T.cNV[c]; if (n < 3) continue;
    const ang: number[] = [], len: number[] = [];
    for (let i = 0; i + 1 < n; i++) { const ax = vx[v0 + i + 1] - vx[v0 + i], ay = vy[v0 + i + 1] - vy[v0 + i]; ang.push(Math.atan2(ay, ax)); len.push(Math.sqrt(ax * ax + ay * ay)); }
    for (let i = 0; i + 1 < ang.length; i++) {
      let turn = 0, arc = 0;
      for (let j = i; j + 1 < ang.length; j++) {
        let d = ang[j + 1] - ang[j]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        turn += d; arc += len[j + 1]; if (arc > HP_ARC * h) break;
        if (Math.abs(turn) * 180 / Math.PI >= HP_TURN) { const pts: number[][] = []; for (let q = i; q <= j + 2 && q < n; q++) pts.push([dx(vx[v0 + q]), dy(vy[v0 + q])]); hp.push({ c, pts, turn: Math.abs(turn) * 180 / Math.PI }); break; }
      }
    }
  }
  const inBox = (p: any, q: number[]) => q[0] >= p.x0 - PAD && q[0] <= p.x1 + PAD && q[1] >= p.y0 - PAD && q[1] <= p.y1 + PAD;
  R["_balls_" + m] = balls.map((B) => ({ k: B.k, c: B.pts[0], ta: B.pts[1], tb: B.pts[2], R: (T.kR[B.k] + T.W) * sc, r: T.kR[B.k] * sc }));
  R[m] = P[m].places.map((p: any, i: number) => {
    const kb = balls.filter((B) => B.pts.some((q) => inBox(p, q))).map((B) => B.k);
    const hc = [...new Set(hp.filter((H) => H.pts.some((q) => inBox(p, q))).map((H) => H.c))];
    // nearest ball circle (centre kC, radius kR + W, K1572 s41 / lkBall): the place's box distance to the centre, d0..d1
    let nb: any = null;
    for (const B of balls) { const cx = B.pts[0][0], cy = B.pts[0][1], Rb = (T.kR[B.k] + T.W) * sc;
      const qx = Math.min(Math.max(cx, p.x0), p.x1), qy = Math.min(Math.max(cy, p.y0), p.y1); const dn = Math.hypot(qx - cx, qy - cy);
      const df = Math.max(Math.hypot(p.x0 - cx, p.y0 - cy), Math.hypot(p.x1 - cx, p.y0 - cy), Math.hypot(p.x0 - cx, p.y1 - cy), Math.hypot(p.x1 - cx, p.y1 - cy));
      const dc = Math.hypot(p.x - cx, p.y - cy);
      if (!nb || Math.abs(dc - Rb) < Math.abs(nb.dc - nb.R)) nb = { k: B.k, dc: +dc.toFixed(1), dn: +dn.toFixed(1), df: +df.toFixed(1), R: +Rb.toFixed(1), r: +(T.kR[B.k] * sc).toFixed(1) };
    }
    return { i, x: p.x, y: p.y, ball: kb, hairpin: hc, nb };
  });
  console.log(m, "W px", (T.W * sc).toFixed(2), "h px", (h * sc).toFixed(2), "kTight corners", balls.length, "hairpin runs", hp.length, "vx", !!vx, "places ball", R[m].filter((r: any) => r.ball.length).length, "hairpin", R[m].filter((r: any) => r.hairpin.length).length);
}
writeFileSync(out, JSON.stringify(R));
