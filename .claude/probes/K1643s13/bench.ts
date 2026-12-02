// K1643 s13 (from K1654 s1's bench): GfGapTable.values on the FULL sources cap13.mjs recorded from the page (joint data included), master
// against this worktree. Run from the worktree:
//   node scripts/run_node.mjs .claude/probes/K1643s13/bench.ts check <fxDir> <name...>   bit-for-bit vs master + page sha
//   node scripts/run_node.mjs .claude/probes/K1643s13/bench.ts time <fxDir> <reps> <name...>  alternating medians
//   node --cpu-prof ... bench.ts prof <fxDir> <reps> <name...>                            the worktree's only
// The master side loads from MASTER (a detached checkout of master, default ../k1643-s13m) through /@fs/.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const fsUrl = (p: string): string => "/@fs/" + resolve(p).replace(/\\/g, "/");
const MASTER = process.env.MASTER ?? resolve(process.cwd(), "../k1643-s13m");
const [, , mode, fxDir, ...rest] = process.argv;

interface Cap {
  geom: { t: string; v: number[] }; kcv: Record<string, number | boolean>[];
  chainSamples: ({ positions: { t: string; v: number[] }; count: number } | null)[];
  crossings: { overChain: number; overCtrl: number; underChain: number; underCtrl: number }[];
  fillHalf: number; margin: number; fade: number; joints: [number, { ctrl: number }[]][] | null; jointClear: number | null;
  jointArcs: [number, number[]][] | null; jointLats: [number, number[]][] | null; jointPartners: [number, number[]][] | null;
  jointWedges: [number, number[]][] | null; outLen: number; nPos: number; ms: number; outSha: string;
}
const typed = (a: { t: string; v: number[] }): Float32Array | Float64Array => a.t === "Float64Array" ? Float64Array.from(a.v) : Float32Array.from(a.v);
const mapOf = <T>(e: [number, T][] | null): Map<number, T> | undefined => e == null ? undefined : new Map(e);

function source(c: Cap): any {
  const geom = typed(c.geom) as Float32Array;
  return {
    kd: { stat: new Float32Array(0), geom, reveal: new Float32Array(0), paint: new Float32Array(0) },
    kcv: c.kcv.map((k) => ({ ...k })),
    chainSamples: c.chainSamples.map((s) => s ? { positions: typed(s.positions), count: s.count } : null),
    crossings: c.crossings, fillHalf: c.fillHalf, margin: c.margin, fade: c.fade,
    joints: mapOf(c.joints), jointClear: c.jointClear ?? undefined,
    jointArcs: mapOf(c.jointArcs), jointLats: mapOf(c.jointLats), jointPartners: mapOf(c.jointPartners), jointWedges: mapOf(c.jointWedges),
  };
}
const sha = (f: Float32Array): string => createHash("sha256").update(Buffer.from(f.buffer, f.byteOffset, f.byteLength)).digest("hex");
function diff(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length) return -1;
  const ua = new Uint32Array(a.buffer, a.byteOffset, a.length), ub = new Uint32Array(b.buffer, b.byteOffset, b.length);
  let n = 0;
  for (let i = 0; i < ua.length; i++) if (ua[i] !== ub[i]) n++;
  return n;
}
if (process.env.UBR) (globalThis as { __UBR?: number }).__UBR = Number(process.env.UBR); // s13: the lazy bound's reach experiment
const median = (a: number[]): number => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

const M = await import(/* @vite-ignore */ fsUrl(join(MASTER, "src/render/gpu_field/gf_look.ts")));
const W = await import(/* @vite-ignore */ fsUrl(process.env.WSRC ?? "src/render/gpu_field/gf_look.ts"));
const caps = (names: string[]): [string, any, Cap][] => names.map((n) => { const c = JSON.parse(readFileSync(join(fxDir, `${n}.json`), "utf8")) as Cap; return [n, source(c), c]; });

if (mode === "check") {
  let bad = 0;
  for (const [n, src, c] of caps(rest)) {
    const vm = new M.GfGapTable().values(src).slice() as Float32Array;
    const vw = new W.GfGapTable().values(src).slice() as Float32Array;
    // a second call on the same table into its own buffer: the app reuses one table
    const tw = new W.GfGapTable(); tw.values(src); const vw2 = tw.values(src).slice() as Float32Array;
    const d = diff(vm, vw), d2 = diff(vm, vw2), page = sha(vm) === c.outSha;
    if (d !== 0 || d2 !== 0) bad++;
    console.log(`${n}: len ${vm.length} master=page ${page} diff ${d} diff(reuse) ${d2}`);
  }
  console.log(bad === 0 ? "EXACT" : `DIFFER on ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
} else if (mode === "time") {
  const reps = Number(rest[0]); const list = caps(rest.slice(1));
  for (const [n, src] of list) {
    const tm = new M.GfGapTable(), tw = new W.GfGapTable();
    for (let i = 0; i < 5; i++) { tm.values(src); tw.values(src); }
    const am: number[] = [], aw: number[] = [];
    for (let i = 0; i < reps; i++) {
      const order = i % 2 === 0;
      for (const side of order ? [0, 1] : [1, 0]) {
        const t0 = performance.now(); (side === 0 ? tm : tw).values(src); const dt = performance.now() - t0;
        (side === 0 ? am : aw).push(dt);
      }
    }
    const mm = median(am), mw = median(aw);
    console.log(`${n}: master ${mm.toFixed(2)} ms  new ${mw.toFixed(2)} ms  (${((mw / mm - 1) * 100).toFixed(1)} %)`);
  }
} else if (mode === "prof") {
  const reps = Number(rest[0]); const list = caps(rest.slice(1));
  const t = new W.GfGapTable();
  const t0 = performance.now();
  for (let i = 0; i < reps; i++) for (const [, src] of list) t.values(src);
  console.log(`prof: ${(performance.now() - t0) / reps / list.length} ms per values`);
} else if (mode === "seq") {
  // s13: the app's order: one table per side fed the captured installs in sequence (a cross-install cache sees what
  // it would see in the page), sides alternating per pass; the median per values() call over all passes
  const reps = Number(rest[0]); const list = caps(rest.slice(1));
  const tm = new M.GfGapTable(), tw = new W.GfGapTable();
  const bm = [new Float32Array(0)], bw = [new Float32Array(0)];
  for (let i = 0; i < 3; i++) for (const [, src] of list) { bm[0] = tm.values(src, bm[0]); bw[0] = tw.values(src, bw[0]); }
  const am: number[] = [], aw: number[] = [];
  for (let i = 0; i < reps; i++) {
    for (const side of i % 2 === 0 ? [0, 1] : [1, 0]) {
      const t = side === 0 ? tm : tw, b = side === 0 ? bm : bw, acc = side === 0 ? am : aw;
      for (const [, src] of list) { const t0 = performance.now(); b[0] = t.values(src, b[0]); acc.push(performance.now() - t0); }
    }
  }
  const mm = median(am), mw = median(aw);
  console.log(`seq ${list.map((l) => l[0]).join(",")}: master ${mm.toFixed(3)} ms  new ${mw.toFixed(3)} ms  (${((mw / mm - 1) * 100).toFixed(1)} %)`);
} else if (mode === "seqcheck") {
  // s13: one worktree table fed the installs in order, again and in reverse, each output against a fresh master table
  const list = caps(rest);
  const tw = new W.GfGapTable(); let bw = new Float32Array(0); let bad = 0;
  const order = [...list, ...list, ...[...list].reverse(), list[0], list[0]];
  for (const [n, src, c] of order) {
    const vm = new M.GfGapTable().values(src).slice() as Float32Array;
    bw = tw.values(src, bw); const d = diff(vm, bw.subarray(0, vm.length) as Float32Array);
    const page = sha(vm) === c.outSha;
    if (d !== 0 || !page) bad++;
    console.log(`${n}: master=page ${page} diff ${d}`);
  }
  console.log(bad === 0 ? "EXACT" : `DIFFER on ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
} else if (mode === "repeat") {
  // s13: how much of one install repeats the last: per chain, samples bit-identical; per crossing, its record
  const list = caps(rest);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1][2], b = list[i][2];
    let same = 0, n = 0, moved = 0;
    for (let ch = 0; ch < b.chainSamples.length; ch++) {
      const sa = a.chainSamples[ch], sb = b.chainSamples[ch];
      if (!sb) continue; n++;
      const eq = !!sa && sa.count === sb.count && sa.positions.v.every((v, j) => v === sb.positions.v[j]);
      if (eq) same++;
      else if (sa && sa.count === sb.count) { let mx = 0; for (let j = 0; j < sb.positions.v.length; j++) mx = Math.max(mx, Math.abs(sb.positions.v[j] - sa.positions.v[j])); if (mx > 1e-3) moved++; }
    }
    const xs = b.crossings.filter((x, j) => { const y = a.crossings[j]; return y && x.overChain === y.overChain && x.underChain === y.underChain && x.overCtrl === y.overCtrl && x.underCtrl === y.underCtrl; }).length;
    const gsame = a.geom.v.every((v, j) => v === b.geom.v[j]);
    console.log(`${list[i - 1][0]} -> ${list[i][0]}: chains same ${same}/${n} (moved > 1e-3: ${moved}), crossings same ${xs}/${b.crossings.length}, geom same ${gsame}, dt ${(b as unknown as { t: number }).t - (a as unknown as { t: number }).t} ms`);
  }
}
if (mode === "ctr") {
  // s13: the counting copy's counters (WSRC=.claude/probes/K1643s13/ctr/gf_look_ctr.ts), per values() call
  const list = caps(rest);
  for (const k of Object.keys(W.C)) delete W.C[k];
  const R = Number(process.env.CREPS ?? 1); for (let i = 0; i < R; i++) for (const [, src] of list) new W.GfGapTable().values(src);
  const n = list.length * R;
  console.log(Object.entries(W.C as Record<string, number>).map(([k, v]) => `${k} ${(v / n).toFixed(k.startsWith("t") ? 2 : 0)}`).join("  "));
}