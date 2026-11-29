// K1633 28B: the bake caches (gf_inherit.ts) against the uncached bake on cap16-captured scenes.
// Per maze: (1) cold cached == uncached, float for float over the packed table; (2) same inputs again
// (full hit) == uncached, with times; (3) one chain's points moved and tables rebuilt: cached (warm)
// == uncached on the new tables, hit/miss counts; (4) every chain moved a little (a drag's shape):
// cached == uncached, times. Any float diff fails.
//   node scripts/run_node.mjs .claude/probes/K1633/cache28b.mts <tag> <maze,...>
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const [tag, mazes] = process.argv.slice(2);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const L = await imp("src/render/gpu_field/gf_look.ts");
const I = await imp("src/render/gpu_field/gf_inherit.ts");
const dec = (v) => {
  if (v && typeof v === "object" && v.__t) { const C = globalThis[v.__t]; return C.from(v.v.map((x) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const loadScene = (dir) => { const sc = dec(JSON.parse(readFileSync(join(dir, "scene_gf.json"), "utf8"))); sc.look.ctrlArc ??= CTRL_ARC; return sc; };
const diffV = (a, b) => { if (a.gi !== b.gi || a.texels !== b.texels || a.V.length !== b.V.length) return -1; let d = 0; for (let i = 0; i < 4 * a.texels; i++) if (!Object.is(a.V[i], b.V[i])) d++; return d; };
const diffR = (a, b) => { if (a.length !== b.length) return -1; let d = 0; for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) d++; return d; };
const time = (f, reps) => { const ts = []; for (let r = 0; r < reps; r++) { const t = performance.now(); f(); ts.push(performance.now() - t); } ts.sort((x, y) => x - y); return ts[ts.length >> 1]; };
let bad = 0;
for (const mz of mazes.split(",")) {
  const dir = join(ROOT, ".claude/probes/K1604/s16/out", tag, mz);
  const G = dec(JSON.parse(readFileSync(join(dir, "gw_gf.json"), "utf8")));
  const A = JSON.parse(readFileSync(join(dir, "sites_gf.json"), "utf8")).toDevA;
  const aa = 0.5 / Math.abs(A[0]);
  const fh = G.style.threadWidth / 2, gapM = L.lookGap(G), fadeL = L.lookFade(G);
  const o = { fillHalf: fh, margin: gapM, fade: fadeL };
  const mk = (scene) => {
    const T = withHome(buildTables(scene, { aa, kRetry: true }), true);
    const jl = new Map(), jp = new Map(), jw = new Map(); const ja = L.gfJointArcs(T, jl, jp, jw);
    const tab = new L.GfGapTable();
    const V0 = tab.values({ kd: G.kd, kcv: G.kcv, chainSamples: G.chainSamples, crossings: G.crossings, fillHalf: fh, margin: gapM, fade: fadeL,
      joints: G.junctionArcCtrls, jointClear: L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), jointArcs: ja, jointLats: jl, jointPartners: jp, jointWedges: jw });
    return { T, tab, V0 };
  };
  const scene = loadScene(dir);
  const { T, tab, V0 } = mk(scene);
  const ref = I.gfInheritGw(T, G, V0.slice(), tab.nPos, o);
  const rc = I.gfInheritRowCache(), gc = I.gfInheritGwCache();
  const cold = I.gfInheritGw(T, G, V0.slice(), tab.nPos, o, gc, rc);
  const dCold = diffV(cold, ref);
  const tRowsCold = time(() => I.gfInheritRows(T, gapM, fadeL, I.gfInheritRowCache()), 15);
  const tRowsHit = time(() => I.gfInheritRows(T, gapM, fadeL, rc), 15);
  const tGwHit = time(() => I.gfInheritGw(T, G, V0.slice(), tab.nPos, o, gc, rc), 15);
  const tGwRef = time(() => I.gfInheritGw(T, G, V0.slice(), tab.nPos, o), 15);
  const again = I.gfInheritGw(T, G, V0.slice(), tab.nPos, o, gc, rc);
  const dAgain = diffV(again, ref);
  console.log(mz, "cold diff", dCold, "again diff", dAgain, "gwCache hits/misses", gc.hits, gc.misses, "rowCache hits/misses", rc.hits, rc.misses);
  console.log("  p50 ms: rows cold", tRowsCold.toFixed(2), "rows hit", tRowsHit.toFixed(2), "gw uncached", tGwRef.toFixed(2), "gw hit", tGwHit.toFixed(2));
  if (dCold !== 0 || dAgain !== 0) bad++;
  // (3) one chain moved: the chain with the most vertices, by a visible step
  let ci = 0, cn = -1; scene.chains.forEach((c, i) => { if (c.pts.length > cn) { cn = c.pts.length; ci = i; } });
  const s2 = loadScene(dir);
  for (let i = 0; i < s2.chains[ci].pts.length; i += 2) { s2.chains[ci].pts[i] += 0.013; s2.chains[ci].pts[i + 1] -= 0.007; }
  const m2 = mk(s2);
  const ref2 = I.gfInheritGw(m2.T, G, m2.V0.slice(), m2.tab.nPos, o);
  const h0 = gc.hits, m0 = gc.misses, rh0 = rc.hits, rm0 = rc.misses;
  const got2 = I.gfInheritGw(m2.T, G, m2.V0.slice(), m2.tab.nPos, o, gc, rc);
  const d2 = diffV(got2, ref2);
  const rRef2 = I.gfInheritRows(m2.T, gapM, fadeL), rGot2 = I.gfInheritRows(m2.T, gapM, fadeL, rc);
  console.log("  one chain moved (chain", ci, "): packed diff", d2, "rows diff", diffR(rGot2, rRef2),
    "gw hits+", gc.hits - h0, "misses+", gc.misses - m0, "row hits+", rc.hits - rh0, "misses+", rc.misses - rm0);
  if (d2 !== 0 || diffR(rGot2, rRef2) !== 0) bad++;
  // (4) every chain moved a hair (drag shape): cached must still equal uncached, and cost no more by much
  const s3 = loadScene(dir);
  s3.chains.forEach((c, ci2) => { for (let i = 0; i < c.pts.length; i += 2) { c.pts[i] += 0.0011 * (1 + (ci2 % 5)); c.pts[i + 1] += 0.0007; } });
  const m3 = mk(s3);
  const ref3 = I.gfInheritGw(m3.T, G, m3.V0.slice(), m3.tab.nPos, o);
  const got3 = I.gfInheritGw(m3.T, G, m3.V0.slice(), m3.tab.nPos, o, gc, rc);
  const d3 = diffV(got3, ref3);
  // honest miss timing: alternate the two moved states, so every cached call faces new inputs
  let flip = false;
  const tGwDrag = time(() => { flip = !flip; const m = flip ? m3 : m2; I.gfInheritGw(m.T, G, m.V0.slice(), m.tab.nPos, o, gc, rc); }, 15);
  const tGwDragRef = time(() => I.gfInheritGw(m3.T, G, m3.V0.slice(), m3.tab.nPos, o), 15);
  let flipR = false;
  const tRowsDrag = time(() => { flipR = !flipR; I.gfInheritRows(flipR ? m3.T : m2.T, gapM, fadeL, rc); }, 15);
  const tRowsDragRef = time(() => I.gfInheritRows(m3.T, gapM, fadeL), 15);
  console.log("  all moved: packed diff", d3, "gw cached", tGwDrag.toFixed(2), "vs uncached", tGwDragRef.toFixed(2),
    "; rows cached", tRowsDrag.toFixed(2), "vs uncached", tRowsDragRef.toFixed(2));
  if (d3 !== 0) bad++;
}
console.log(bad ? `FAIL ${bad}` : "PASS: cached == uncached, float for float, frozen / one-moved / all-moved");
process.exit(bad ? 1 : 0);
