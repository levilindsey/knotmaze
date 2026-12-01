// K1654 s1: GfGapTable.values on the FULL sources capture.mjs recorded from the page (joint data included), master
// against this worktree. Run from the worktree:
//   node scripts/run_node.mjs .claude/probes/K1654/bench.ts check <fxDir> <name...>   bit-for-bit vs master + page sha
//   node scripts/run_node.mjs .claude/probes/K1654/bench.ts time <fxDir> <reps> <name...>  alternating medians
//   node --cpu-prof ... bench.ts prof <fxDir> <reps> <name...>                            the worktree's only
// The master side loads from MASTER (a detached checkout of master, default ../k1654-m) through /@fs/.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const fsUrl = (p: string): string => "/@fs/" + resolve(p).replace(/\\/g, "/");
const MASTER = process.env.MASTER ?? resolve(process.cwd(), "../k1654-m");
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
const median = (a: number[]): number => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

const M = await import(/* @vite-ignore */ fsUrl(join(MASTER, "src/render/gpu_field/gf_look.ts")));
const W = await import(/* @vite-ignore */ fsUrl("src/render/gpu_field/gf_look.ts"));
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
}
