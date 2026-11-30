// K1643 s3: record GfGapTable fixtures (settled A, D, L + one mid-drag A) from a checkout's code and
// print each fixture's GfGapTable.values SHA-256 (the digest test's pins). Positions are frozen:
// graph + physics + spline sampling exactly as the renderer builds them (passCounts from the initial
// arc at SAMPLE_SPACING 0.09, min 48; renderCtrl = displayF ?? ctrl; joints from junction arm slots).
//   node scripts/run_node.mjs .claude/probes/K1643/gap_fixtures.ts <root> <outDir> [settledSteps=100] [dragSteps=10]
import { createHash } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const [, , root, outDir, settledArg, dragArg] = process.argv;
const SETTLED = +(settledArg ?? 100), DRAG = +(dragArg ?? 10);
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const load = async (p: string) => import(/* @vite-ignore */ fsUrl(p));
const { ParticleSystem } = await load("src/physics/particle_system.ts");
const { buildSceneGraph } = await load("src/core/scene_graph.ts");
const { parseParams } = await load("src/ui/url_state.ts");
const { sampleClosedSpline, sampleOpenSpline } = await load("src/geometry/spline_generator.ts");
const { writeGeomTable } = await load("src/render/paint_math.ts");
const { renderCtrl } = await load("src/render/ribbon/sampling.ts");
const { GfGapTable, gfJointClear, lookGap } = await load("src/render/gpu_field/gf_look.ts");
const { FILLET_REACH_PER_HALF } = await load("src/render/ribbon/joinery.ts");

const SAMPLE_SPACING = 0.09, MIN_SAMPLES = 48;
const b64 = (a: Float32Array | Float64Array): string => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64");
const sha = (a: Float32Array): string => createHash("sha256").update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest("hex");

function build(query: string, steps: number) {
  const p = parseParams(query);
  const tuning = { temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend, smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth };
  const graph = buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new ParticleSystem(graph);
  for (let f = 0; f < steps; f++) ps.step(0.1, tuning);
  const fillHalf = p.threadWidth / 2;
  const margin = lookGap({ style: { casingWidth: p.threadWidth + 0.2, threadWidth: p.threadWidth } });
  const fade = Math.max(0, p.fadeLength);
  const jointClear = gfJointClear(fillHalf, FILLET_REACH_PER_HALF, p.cuspRadius, margin);
  // per-chain samples, the renderer's way (ribbon_renderer update: controls from positions, count from the initial arc)
  const samples = ps.chains.map((chain: number[], i: number) => {
    const controls = new Float64Array(chain.length * 2);
    for (let k = 0; k < chain.length; k++) { controls[2 * k] = ps.positions[chain[k] * 2]; controls[2 * k + 1] = ps.positions[chain[k] * 2 + 1]; }
    let arc = 0;
    for (let k = 0; k < chain.length; k++) { const a = chain[k], b = chain[(k + 1) % chain.length]; arc += Math.hypot(ps.positions[b * 2] - ps.positions[a * 2], ps.positions[b * 2 + 1] - ps.positions[a * 2 + 1]); }
    const count = Math.max(MIN_SAMPLES, Math.round(arc / SAMPLE_SPACING));
    return ps.chainBreakAfter[i] < 0 ? sampleClosedSpline(controls, count) : sampleOpenSpline(controls, count, ps.chainBreakAfter[i]);
  });
  // KGEOM, writeGeomTable's layout
  let texels = 0; const bases: number[] = [];
  for (let i = 0; i < ps.chains.length; i++) { bases.push(texels); texels += 1 + Math.ceil(ps.chains[i].length / 4); }
  const geom = new Float32Array(texels * 4);
  const kcv = ps.chains.map((chain: number[], i: number) => {
    writeGeomTable(geom, bases[i], samples[i].totalLength, samples[i].count, samples[i].closed, samples[i].controlArcLengths, 1e9, 0);
    return { ch: i, nCtrl: chain.length, closed: samples[i].closed, count: samples[i].count, idx: 0, geom: bases[i], src0: 0, srcN: 0, total: samples[i].totalLength, arcPer: geom[bases[i] * 4 + 1], fxDone: 1e9, paintOn: false };
  });
  const kd = { stat: new Float32Array(0), geom, reveal: new Float32Array(0), paint: new Float32Array(0) };
  const crossings = ps.crossings.map((c: any) => ({ overChain: c.over.chain, overCtrl: renderCtrl(c.over), underChain: c.under.chain, underCtrl: renderCtrl(c.under) }));
  // joints: each junction arm terminal's slot on its chain
  const slotOf = new Map<number, [number, number]>();
  ps.chains.forEach((chain: number[], ci: number) => chain.forEach((pt: number, slot: number) => slotOf.set(pt, [ci, slot])));
  const jointMap = new Map<number, number[]>();
  for (const j of ps.junctions) for (const arm of j.arms) { const s = slotOf.get(arm.terminal); if (!s) continue; const L = jointMap.get(s[0]) ?? []; L.push(s[1]); jointMap.set(s[0], L); }
  const joints = new Map([...jointMap.entries()].map(([ch, ctrls]) => [ch, ctrls.map((ctrl) => ({ ctrl }))]));
  const src = { kd, kcv, chainSamples: samples.map((s: any) => ({ positions: s.positions, count: s.count })), crossings, fillHalf, margin, fade, joints, jointClear };
  return { p, ps, samples, src, bases };
}

const jobs: Array<[string, string, number]> = [
  ["A_settled", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant", SETTLED],
  ["D_settled", "?196lh5l", SETTLED],
  ["L_settled", "?3.FCBQ1H6L4-6NPbeg8HHN09w", SETTLED],
  ["A_drag", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant", DRAG],
];
mkdirSync(outDir, { recursive: true });
for (const [name, query, steps] of jobs) {
  const t0 = performance.now();
  const { ps, samples, src, bases } = build(query, steps);
  const V = new GfGapTable().values(src as never);
  const fx = {
    name, query, steps, simTime: ps.simTime, fillHalf: src.fillHalf, margin: src.margin, fade: src.fade, jointClear: src.jointClear,
    valuesSha: sha(V), valuesLen: V.length,
    chains: samples.map((s: any, i: number) => ({ closed: s.closed, nCtrl: ps.chains[i].length, geom: bases[i], total: s.totalLength, count: s.count, posB64: b64(s.positions), calB64: b64(Float64Array.from(s.controlArcLengths)) })),
    crossings: src.crossings, joints: [...(src.joints as Map<number, { ctrl: number }[]>).entries()].map(([ch, L]) => [ch, L.map((j) => j.ctrl)]),
  };
  const file = join(outDir, `${name}.json`);
  writeFileSync(file, JSON.stringify(fx));
  const nSamp = samples.reduce((a: number, s: any) => a + s.count, 0);
  console.log(`${name}: steps ${steps} sim ${ps.simTime.toFixed(1)}s chains ${samples.length} samples ${nSamp} crossings ${src.crossings.length} valuesLen ${V.length} sha ${fx.valuesSha} (${((performance.now() - t0) / 1000).toFixed(1)}s) -> ${file}`);
}
