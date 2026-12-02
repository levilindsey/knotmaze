// K1643 s10: the candidate src tree. Copies <root>/src to <candRoot>/src and rewrites its physics/forces.ts:
// master's applySegmentCollision becomes applySegmentCollisionJs (kept, exported for checks), and an exported
// applySegmentCollision with the same signature runs the wasm port instead (glue below, the .wasm inline as
// base64, instantiated synchronously on first use: fine in Node and in the physics worker). Self-contained:
// pmicro.mjs compiles the single file.
//   node gen.mjs <root> <candRoot> <collide.wasm>
import { readFileSync, writeFileSync, cpSync, rmSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const [, , root, candRoot, wasmPath] = process.argv;
const srcDir = resolve(root, "src");
const outSrc = resolve(candRoot, "src");
if (existsSync(outSrc)) rmSync(outSrc, { recursive: true, force: true });
cpSync(srcDir, outSrc, { recursive: true });

const forcesPath = join(outSrc, "physics", "forces.ts");
let src = readFileSync(forcesPath, "utf8");
const head = "export function applySegmentCollision(";
if (src.split(head).length !== 2) throw new Error("expected exactly one " + head);
src = src.replace(head, "function applySegmentCollisionJs(");
const b64 = readFileSync(resolve(wasmPath)).toString("base64");

const glue = String.raw`

// ===== K1643 s10 PROBE BUILD: applySegmentCollision runs the AssemblyScript port (.claude/probes/K1643s10/wasm/collide.ts) =====
export { applySegmentCollisionJs };
const K10_B64 = "${b64}";
let k10ex: any = null;
let k10mem: any = null;
let k10buf: ArrayBuffer | null = null;
let k10f32 = new Float32Array(0);
let k10i32 = new Int32Array(0);
let k10u8 = new Uint8Array(0);
const K10 = {
  n: -1, nc: -1, cl: -1, vl: -1, cap: 0, base: 0, end: 0,
  pos: 0, z: 0, next: 0, chain: 0, ctrl: 0, clen: 0, jn: 0, slot: 0, cov: 0, jid: 0, jcv: 0, anch: 0,
  contacts: 0, coll: 0, viol: 0, entries: 0, box: 0, kof: 0, cellof: 0, moved: 0, ps: 0, pl: 0,
  cs: 0, cc: 0, cur: 0, cb: 0,
};
export const k10Info = { wasmBytes: 0, memBytes: 0, relayouts: 0 };
function k10init(): void {
  const bin = Uint8Array.from(atob(K10_B64), (c) => c.charCodeAt(0));
  k10Info.wasmBytes = bin.length;
  const inst = new WebAssembly.Instance(new WebAssembly.Module(bin), {});
  k10ex = inst.exports;
  k10mem = k10ex.memory;
  K10.base = (k10ex.heapBase() + 15) & ~15;
}
function k10views(): void {
  if (k10buf !== k10mem.buffer) {
    k10buf = k10mem.buffer as ArrayBuffer;
    k10f32 = new Float32Array(k10buf);
    k10i32 = new Int32Array(k10buf);
    k10u8 = new Uint8Array(k10buf);
  }
}
function k10layout(n: number, nc: number, cl: number, vl: number, cap: number): void {
  let o = K10.base;
  const take = (bytes: number): number => {
    const p = o;
    o += (bytes + 7) & ~7;
    return p;
  };
  K10.pos = take(8 * n); K10.z = take(4 * n);
  K10.next = take(4 * n); K10.chain = take(4 * n); K10.ctrl = take(4 * n); K10.clen = take(4 * n); K10.jn = take(4 * n);
  K10.slot = take(16 * n); K10.cov = take(16 * n); K10.jid = take(8 * n); K10.jcv = take(8 * n); K10.anch = take(n);
  K10.contacts = take(4 * (nc + 1)); K10.coll = take(4 * cl); K10.viol = take(4 * vl);
  K10.entries = take(4 * n); K10.box = take(16 * n); K10.kof = take(4 * n); K10.cellof = take(4 * n);
  K10.moved = take(8 * n); K10.ps = take(4 * (n + 1)); K10.pl = take(4 * n);
  K10.cs = take(4 * (cap + 1)); K10.cc = take(4 * (cap + 1)); K10.cur = take(4 * cap); K10.cb = take(16 * cap);
  K10.end = o;
  const need = o - k10mem.buffer.byteLength;
  if (need > 0) k10mem.grow(Math.ceil(need / 65536));
  k10views();
  k10ex.setLayoutA(K10.pos, K10.z, K10.next, K10.chain, K10.ctrl, K10.clen, K10.jn, K10.slot, K10.cov, K10.jid,
    K10.jcv, K10.anch, K10.contacts, K10.coll, K10.viol);
  k10ex.setLayoutB(K10.entries, K10.box, K10.kof, K10.cellof, K10.moved, K10.ps, K10.pl, K10.cs, K10.cc, K10.cur, K10.cb);
  K10.n = n; K10.nc = nc; K10.cl = cl; K10.vl = vl; K10.cap = cap;
  k10Info.memBytes = k10mem.buffer.byteLength;
  k10Info.relayouts++;
}

// Copy the inputs into wasm memory.
export function k10In(
  positions: Float32Array, zPos: Float32Array, particleCount: number, topology: SegmentTopology,
  contacts: Float32Array, passCover: PassCover | undefined, collector?: EmergentCollector,
  violations?: ViolationList, jnCover?: JunctionCover, anchored?: Uint8Array
): void {
  if (k10ex === null) k10init();
  const n = particleCount;
  const cl = collector ? collector.data.length : 0;
  const vl = violations ? violations.data.length : 0;
  if (n !== K10.n || contacts.length !== K10.nc || cl !== K10.cl || vl !== K10.vl) {
    k10layout(n, contacts.length, cl, vl, Math.max(K10.cap, 1024));
  }
  k10views();
  k10f32.set(positions.subarray(0, 2 * n), K10.pos >> 2);
  k10f32.set(zPos.subarray(0, n), K10.z >> 2);
  k10i32.set(topology.next.subarray(0, n), K10.next >> 2);
  k10i32.set(topology.chainOf.subarray(0, n), K10.chain >> 2);
  k10i32.set(topology.ctrlOf.subarray(0, n), K10.ctrl >> 2);
  k10i32.set(topology.chainLen.subarray(0, n), K10.clen >> 2);
  k10i32.set(topology.junctionOf.subarray(0, n), K10.jn >> 2);
  if (passCover) {
    k10i32.set(passCover.slot.subarray(0, 4 * n), K10.slot >> 2);
    k10f32.set(passCover.cov.subarray(0, 4 * n), K10.cov >> 2);
  }
  if (jnCover) {
    k10i32.set(jnCover.id.subarray(0, 2 * n), K10.jid >> 2);
    k10f32.set(jnCover.cov.subarray(0, 2 * n), K10.jcv >> 2);
  }
  if (anchored !== undefined) k10u8.set(anchored.subarray(0, n), K10.anch);
  k10f32.set(contacts, K10.contacts >> 2);
  k10f32[(K10.contacts >> 2) + contacts.length] = NaN;
}

// The pass on what k10In copied; false when buildGrid would have returned false (nothing changed).
export function k10Run(
  particleCount: number, minDist: number, renderWidth: number, stiffness: number, contacts: Float32Array,
  passCover: PassCover | undefined, collector?: EmergentCollector, violations?: ViolationList,
  jnCover?: JunctionCover, anchored?: Uint8Array
): boolean {
  const cells = k10ex.prepare(particleCount, minDist);
  if (cells < 0) return false;
  if (cells > K10.cap) k10layout(K10.n, K10.nc, K10.cl, K10.vl, Math.ceil(cells * 1.5));
  k10ex.collide(
    particleCount, minDist, renderWidth, stiffness, contacts.length,
    passCover ? 1 : 0, collector ? 1 : 0, collector ? collector.n : 0, K10.cl,
    violations ? 1 : 0, violations ? violations.n : 0, K10.vl,
    jnCover ? 1 : 0, anchored !== undefined ? 1 : 0
  );
  return true;
}

// Copy the results back.
export function k10Out(
  positions: Float32Array, zPos: Float32Array, particleCount: number, collector?: EmergentCollector,
  violations?: ViolationList
): void {
  k10views();
  const n = particleCount;
  positions.set(k10f32.subarray(K10.pos >> 2, (K10.pos >> 2) + 2 * n));
  zPos.set(k10f32.subarray(K10.z >> 2, (K10.z >> 2) + n));
  if (collector) {
    const n1 = k10ex.collN();
    if (n1 > collector.n) {
      collector.data.set(k10f32.subarray((K10.coll >> 2) + collector.n * 4, (K10.coll >> 2) + n1 * 4), collector.n * 4);
    }
    collector.n = n1;
  }
  if (violations) {
    const n1 = k10ex.violN();
    if (n1 > violations.n) {
      violations.data.set(k10f32.subarray((K10.viol >> 2) + violations.n * 3, (K10.viol >> 2) + n1 * 3), violations.n * 3);
    }
    violations.n = n1;
  }
}

export function applySegmentCollision(
  positions: Float32Array,
  zPos: Float32Array,
  particleCount: number,
  topology: SegmentTopology,
  minDist: number,
  renderWidth: number,
  stiffness: number,
  contacts: Float32Array,
  passCover: PassCover | undefined,
  collector?: EmergentCollector,
  violations?: ViolationList,
  jnCover?: JunctionCover,
  anchored?: Uint8Array
): void {
  k10In(positions, zPos, particleCount, topology, contacts, passCover, collector, violations, jnCover, anchored);
  if (!k10Run(particleCount, minDist, renderWidth, stiffness, contacts, passCover, collector, violations, jnCover, anchored)) return;
  k10Out(positions, zPos, particleCount, collector, violations);
}
`;
writeFileSync(forcesPath, src + glue);
console.log(`cand: ${outSrc} (forces.ts ${src.length + glue.length} chars, wasm ${b64.length} b64 chars)`);
