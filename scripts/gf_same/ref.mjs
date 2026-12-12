// K1805 s5 (the sameness kit, plan 4.4 bar item 3, the field half): at the pixels where two captures disagree, the CPU
// evaluator (eval.ts GfEval, float64) computes the field's ink and coverage, and the second capture must be no further
// from it than the first, plus one level (1/255). It reads the tables cap.mjs dumped (`<stem>_tables.*`, the first
// WebGL tag's by default) and bundles the build's own eval.ts with rolldown (from the source tree the build came from).
//   node scripts/gf_same/ref.mjs <runDir> <srcDir> <a>:<b> [<tablesTag>]      env SCENES, POSES, SAMPLE=3000
// Pixels judged: every beyond-2 canvas pixel (cmp_<a>_<b>/<scene>_<pose>_beyond.tsv), every listed integer-lane
// mismatch, and the 200 pixels where the two half.x (ink) lanes differ most. A sanity sample (SAMPLE random inked
// pixels in the rect) shows how close each backend is to the evaluator in general: when that is far, the evaluator
// does not model what the lane holds there (flow warp, a probe-only switch) and the judgement is void.
// This is the field half only: the colour half (paint_math for the look pass and the composite) is not wired.
// Writes cmp_<a>_<b>/ref.txt and ref.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const [, , runDirArg, srcDirArg, pair, tablesTagArg] = process.argv;
if (!runDirArg || !srcDirArg || !pair) { console.error("usage: ref.mjs <runDir> <srcDir> <a>:<b> [<tablesTag>]"); process.exit(2); }
const runDir = resolve(runDirArg), srcDir = resolve(srcDirArg);
const [ta, tb] = pair.split(":");
// The tables: the given tag's, else the pair's WebGL tag's, else any capture's of that scene and pose (one physics
// hash, so any load's tables are the same; the hash is checked below).
const runFiles = readdirSync(resolve(runDirArg));
const tablesTagOf = (scene, pose) => {
  for (const t of [tablesTagArg, ...[ta, tb].filter((t) => !t.startsWith("wg"))].filter(Boolean)) if (runFiles.includes(`${scene}_${pose}_${t}_tables.json`)) return t;
  const m = runFiles.map((f) => f.match(new RegExp(`^${scene}_${pose}_(.+)_tables\\.json$`))).find(Boolean);
  return m ? m[1] : tablesTagArg ?? "gl";
};
const tablesTag = tablesTagArg ?? "(found per scene)";
const SCENES = (process.env.SCENES ?? "A_4,D_1,L,daily").split(",").filter(Boolean);
const POSES = (process.env.POSES ?? "rest,drag").split(",").filter(Boolean);
const SAMPLE = +(process.env.SAMPLE ?? 3000);
const LV = 1 / 255;
const VOID = +(process.env.VOID ?? 0.01);

// The evaluator: the build's eval.ts, bundled once per source tree, with the LOOK FORM's stroke profile (s5b). eval.ts
// mirrors form B, whose band ramps over W +- aa; the drawn program is the look form (gf_look.ts lookForm, K1389 s1),
// which rewrites band, band2 and the vertex cap's fV to today's stroke profile, 1 - ss(W - max(3 aa, 0.02 h), W, D).
// Pass A runs that form, so half.x holds the look's band: unpatched, eval misses every border's inner edge by up to a
// pixel (s5b: 20-50% of sampled inked pixels "void"). The same rewrite is applied here to eval.ts's band, its vertex
// cap and fillBur's two inlined bands (gf_glsl.ts fillBur calls band(), which the look rewrites); cutJoin and the fold
// cut inline form B's ramp in the GLSL too and stay. Each site must match once, and gf_look.ts must still carry the
// profile, or the reference refuses to run (a changed band would otherwise void silently again). LOOKBAND=0: form B.
const LOOKBAND = process.env.LOOKBAND !== "0";
const bundle = join(srcDir, "..", `gfeval-${srcDir.split(/[\\/]/).pop()}${LOOKBAND ? "-look" : ""}.mjs`);
if (!existsSync(bundle)) {
  const req = createRequire(join(srcDir, "package.json"));
  const { rolldown } = await import(pathToFileURL(req.resolve("rolldown")).href);
  const evalTs = join(srcDir, "src/render/gpu_field/eval.ts");
  const plugins = [];
  if (LOOKBAND) {
    const look = readFileSync(join(srcDir, "src/render/gpu_field/gf_look.ts"), "utf8");
    for (const must of ["ss(uW - max(3.0 * uAA, 0.02 * uH), uW, D)", "ss(vW - max(3.0 * va, 0.02 * vh), vW, dV)"]) {
      if (!look.includes(must)) { console.error(`ref.mjs: gf_look.ts no longer carries "${must}": update the look band mirror (LOOKBAND=0 runs form B)`); process.exit(3); }
    }
    const R = "W - Math.max(3 * aa, 0.02 * h), W, ";
    const SITES = [
      ["const band = (D: number): number => 1 - ss(W - aa, W + aa, D);", `const band = (D: number): number => 1 - ss(${R}D);`],
      ["const fV = 1 - ss(W - aa, W + aa, dV);", `const fV = 1 - ss(${R}dV);`],
      ["const bq = 1 - ss(W - aa, W + aa, ", `const bq = 1 - ss(${R.replace("0.02 * h", "0.02 * T.h")}`],
      ["const bX = 1 - ss(W - aa, W + aa, ", `const bX = 1 - ss(${R.replace("0.02 * h", "0.02 * T.h")}`],
    ];
    plugins.push({ name: "gf-look-band", load(id) {
      if (resolve(id) !== resolve(evalTs)) return null;
      let code = readFileSync(evalTs, "utf8");
      for (const [a, b] of SITES) {
        const n = code.split(a).length - 1;
        if (n !== 1) throw new Error(`ref.mjs look band: "${a}" found ${n} times in eval.ts (want 1)`);
        code = code.replace(a, b);
      }
      return { code, moduleType: "ts" };
    } });
  }
  const b = await rolldown({ input: evalTs, platform: "node", logLevel: "silent", plugins });
  await b.write({ file: bundle, format: "esm" });
  await b.close?.();
}
const { GfEval } = await import(pathToFileURL(bundle).href);

const u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);
const asF = (u) => { u32[0] = u; return f32[0]; };
function loadTables(stem) {
  const meta = JSON.parse(readFileSync(join(runDir, `${stem}_tables.json`), "utf8"));
  const raw = gunzipSync(readFileSync(join(runDir, `${stem}_tables.bin.gz`)));
  const T = {};
  for (const [k, v] of Object.entries(meta.keys)) {
    if (v.t) { const C = globalThis[v.t]; const nb = v.n * C.BYTES_PER_ELEMENT; const ab = new ArrayBuffer(nb); new Uint8Array(ab).set(raw.subarray(v.off, v.off + nb)); T[k] = new C(ab); }
    else if ("num" in v) T[k] = Number(v.num);
    else if ("v" in v) T[k] = v.v;
  }
  return { T, meta };
}
function loadHalf(stem) {
  const j = JSON.parse(readFileSync(join(runDir, `${stem}.json`), "utf8"));
  const m = j.files?.half; if (!m) return null;
  const b = gunzipSync(readFileSync(join(runDir, `${stem}_half.u32.gz`)));
  const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  const at = m.rows === "bottom-up" ? (x, y) => ((m.h - 1 - y) * m.w + x) * 4 : (x, y) => (y * m.w + x) * 4;
  return { w: m.w, h: m.h, d, at, j };
}

const cmpDir = join(runDir, `cmp_${ta}_${tb}`);
mkdirSync(cmpDir, { recursive: true });
const out = [], txt = [`# float64 field reference (eval.ts GfEval, ${srcDir}) for ${ta} vs ${tb}; tables from ${tablesTag}`];
for (const scene of SCENES) for (const pose of POSES) {
  const stT = `${scene}_${pose}_${tablesTagOf(scene, pose)}`, sa = `${scene}_${pose}_${ta}`, sb = `${scene}_${pose}_${tb}`;
  if (!existsSync(join(runDir, `${stT}_tables.json`)) || !existsSync(join(runDir, `${sa}.json`)) || !existsSync(join(runDir, `${sb}.json`))) { txt.push(`${scene} ${pose}: missing tables or captures`); continue; }
  const { T, meta } = loadTables(stT);
  const HA = loadHalf(sa), HB = loadHalf(sb);
  const hT = JSON.parse(readFileSync(join(runDir, `${stT}.json`), "utf8")).hash;
  if (HA.j.hash !== hT || HB.j.hash !== hT) { txt.push(`${scene} ${pose}: REFUSED, the tables' hash ${hT} is not both captures' (${HA.j.hash}, ${HB.j.hash})`); continue; }
  const ev = new GfEval(T); ev.fadeLength = Math.max(0, meta.fadeLength);
  const A = meta.A;
  const ref = (x, y) => { const o = ev.eval((x + 0.5 - A[4]) / A[0], (y + 0.5 - A[5]) / A[3]); return [o.ink, o.cov]; };
  // The pixels to judge.
  const pts = new Map();
  const add = (x, y, why) => { const k = y * HA.w + x; if (!pts.has(k)) pts.set(k, { x, y, why }); };
  const tsv = join(cmpDir, `${scene}_${pose}_beyond.tsv`);
  if (existsSync(tsv)) for (const line of readFileSync(tsv, "utf8").trim().split("\n").slice(1)) { const c = line.split("\t"); add(+c[2], +c[3], "canvas>2"); }
  const sumF = join(cmpDir, "summary.json");
  const sum = existsSync(sumF) ? JSON.parse(readFileSync(sumF, "utf8")).find((r) => r.scene === scene && r.pose === pose) : null;
  for (const r of ["cj", "half"]) for (const e of sum?.lanes?.[r]?.int?.list ?? []) add(e.x, e.y, `${r}.w`);
  const rect = sum?.rect?.[0] ?? { x0: 0, y0: 0, x1: HA.w, y1: HA.h };
  const top = [];
  for (let y = rect.y0; y < rect.y1; y++) for (let x = rect.x0; x < rect.x1; x++) {
    const qa = HA.at(x, y), qb = HB.at(x, y);
    if (HA.d[qa + 3] === 0xffffffff || HB.d[qb + 3] === 0xffffffff) continue;
    const d = Math.abs(asF(HA.d[qa]) - asF(HB.d[qb]));
    if (d > 0 && (top.length < 200 || d > top[top.length - 1].d)) { top.push({ x, y, d }); top.sort((p, q) => q.d - p.d); if (top.length > 200) top.pop(); }
  }
  for (const p of top) add(p.x, p.y, "ink diff");
  // Judge.
  const res = { scene, pose, n: 0, pass: 0, fail: [], void: 0, voidEx: [], byWhy: {} };
  for (const p of pts.values()) {
    const qa = HA.at(p.x, p.y), qb = HB.at(p.x, p.y);
    if (HA.d[qa + 3] === 0xffffffff && HB.d[qb + 3] === 0xffffffff) continue; // off the field on both
    const [ri, rc] = ref(p.x, p.y);
    const a = [asF(HA.d[qa]), asF(HA.d[qa + 1])], b = [asF(HB.d[qb]), asF(HB.d[qb + 1])];
    const eA = [Math.abs(a[0] - ri), Math.abs(a[1] - rc)], eB = [Math.abs(b[0] - ri), Math.abs(b[1] - rc)];
    const w = (res.byWhy[p.why] ??= { n: 0, pass: 0, void: 0, maxEA: 0, maxEB: 0 });
    // Void: neither backend is within VOID of the evaluator on ink, so it does not model what the lane holds here.
    if (Math.min(eA[0], eB[0]) > VOID) { res.void++; w.void++; if (res.voidEx.length < 4) res.voidEx.push({ ...p, ref: [ri, rc], a, b, wA: HA.d[qa + 3].toString(16), wB: HB.d[qb + 3].toString(16) }); continue; }
    const ok = eB[0] <= eA[0] + LV && eB[1] <= eA[1] + LV;
    res.n++; if (ok) res.pass++; else res.fail.push({ ...p, ref: [ri, rc], a, b });
    w.n++; if (ok) w.pass++; w.maxEA = Math.max(w.maxEA, eA[0], eA[1]); w.maxEB = Math.max(w.maxEB, eB[0], eB[1]);
  }
  // Sanity: how close each backend is to the evaluator over random inked pixels.
  let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const eS = { a: [], b: [] };
  for (let k = 0, tries = 0; k < SAMPLE && tries < SAMPLE * 50; tries++) {
    const x = rect.x0 + Math.floor(rnd() * (rect.x1 - rect.x0)), y = rect.y0 + Math.floor(rnd() * (rect.y1 - rect.y0));
    const qa = HA.at(x, y), qb = HB.at(x, y);
    if (HA.d[qa + 3] === 0xffffffff || HB.d[qb + 3] === 0xffffffff || !(asF(HA.d[qa]) > 0.01)) continue;
    const [ri, rc] = ref(x, y); const ea = Math.abs(asF(HA.d[qa]) - ri), eb = Math.abs(asF(HB.d[qb]) - ri); eS.a.push(ea); eS.b.push(eb); k++;
    if (Math.min(ea, eb) > VOID) {
      eS.voidN = (eS.voidN ?? 0) + 1; const wv = HA.d[qa + 3];
      const key = `kind ${wv & 3} lk ${((wv >>> 2) & 7) - 1} ha ${(wv >>> 5) & 1} lane${asF(HA.d[qa]) < ri ? "<" : ">"}f64`;
      (eS.voidBy ??= {})[key] = (eS.voidBy[key] ?? 0) + 1; eS.voidAB = Math.max(eS.voidAB ?? 0, Math.abs(asF(HA.d[qa]) - asF(HB.d[qb])));
    }
    if (Math.min(ea, eb) > VOID) { if ((eS.exN = (eS.exN ?? 0) + 1) <= 4) res.voidEx.push({ x, y, why: "sanity", ref: [ri, rc], a: [asF(HA.d[qa]), asF(HA.d[qa + 1])], b: [asF(HB.d[qb]), asF(HB.d[qb + 1])], wA: HA.d[qa + 3].toString(16), wB: HB.d[qb + 3].toString(16) }); }
  }
  const q = (v, f) => { const s = [...v].sort((p, r) => p - r); return s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : NaN; };
  res.sanity = { n: eS.a.length, a: { p50: q(eS.a, 0.5), p99: q(eS.a, 0.99), max: q(eS.a, 1) }, b: { p50: q(eS.b, 0.5), p99: q(eS.b, 0.99), max: q(eS.b, 1) }, voidN: eS.voidN ?? 0, voidBy: eS.voidBy ?? {}, voidAB: eS.voidAB ?? 0 };
  out.push({ ...res, fail: res.fail.slice(0, 200) });
  const g = (v) => v.toExponential(2);
  txt.push(`${scene} ${pose} (tables ${stT}): ${res.n} px judged, ${res.pass} pass, ${res.fail.length} fail -> ${res.fail.length ? "FAIL" : "PASS"}  (|${tb} - f64| <= |${ta} - f64| + 1/255 on ink and cov); ${res.void} void (both > ${VOID} from f64 on ink: not modelled)`);
  for (const [w, s] of Object.entries(res.byWhy)) txt.push(`    ${w}: ${s.pass}/${s.n} pass, ${s.void} void; max |${ta} - f64| ${g(s.maxEA)}, max |${tb} - f64| ${g(s.maxEB)}`);
  txt.push(`    sanity (${res.sanity.n} inked px, ink): |${ta} - f64| p50 ${g(res.sanity.a.p50)} p99 ${g(res.sanity.a.p99)} max ${g(res.sanity.a.max)}; |${tb} - f64| p50 ${g(res.sanity.b.p50)} p99 ${g(res.sanity.b.p99)} max ${g(res.sanity.b.max)}; > ${VOID} on both: ${res.sanity.voidN} (max |${ta} - ${tb}| there ${g(res.sanity.voidAB)}; by half.w: ${Object.entries(res.sanity.voidBy).sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, n]) => `${k} ${n}`).join(", ")})`);
  for (const v of res.voidEx) txt.push(`    void e.g. (${v.x},${v.y}) ${v.why}: f64 ink ${v.ref[0].toFixed(4)} cov ${v.ref[1].toFixed(4)}; ${ta} ${v.a.map((x) => x.toFixed(4)).join(" ")} w ${v.wA}; ${tb} ${v.b.map((x) => x.toFixed(4)).join(" ")} w ${v.wB}`);
  for (const f of res.fail.slice(0, 8)) txt.push(`    FAIL (${f.x},${f.y}) ${f.why}: f64 ink ${f.ref[0].toFixed(6)} cov ${f.ref[1].toFixed(6)}; ${ta} ${f.a.map((v) => v.toFixed(6)).join(" ")}; ${tb} ${f.b.map((v) => v.toFixed(6)).join(" ")}`);
}
writeFileSync(join(cmpDir, "ref.txt"), txt.join("\n") + "\n");
writeFileSync(join(cmpDir, "ref.json"), JSON.stringify(out, null, 1));
console.log(txt.join("\n"));
