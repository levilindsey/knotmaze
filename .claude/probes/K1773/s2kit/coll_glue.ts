// K1773 s2: JS side of the WASM applySegmentCollision probe (coll.ts). Same signature as forces.ts's function.
// Each call copies the inputs into the module's linear memory, runs collide(), and copies positions, zPos and the
// new collector / violation rows back. Copy and run times are kept apart (wasmStats()).
// Check mode (globalThis.__k1773Check = true, or env K1773_CHECK=1 in Node): each call also runs the JS function
// (installed by the patched forces.ts through installJs) on clones of the inputs and compares every output bit.
import { WASM_B64 } from "./coll_bytes";

type Topo = {
  next: Int32Array;
  chainOf: Int32Array;
  ctrlOf: Int32Array;
  chainLen: Int32Array;
  junctionOf: Int32Array;
  restAt?: Float64Array;
  restSeg?: Float64Array;
  restLoop?: Float64Array;
  sameChainRest?: number;
  contactPass?: Float32Array;
};
type Rows = { data: Float32Array; n: number };
type PassCover = { slot: Int32Array; cov: Float32Array };
type JnCover = { id: Int32Array; cov: Float32Array };
type CollFn = (
  positions: Float32Array,
  zPos: Float32Array,
  particleCount: number,
  topology: Topo,
  minDist: number,
  renderWidth: number,
  stiffness: number,
  contacts: Float32Array,
  passCover: PassCover | undefined,
  collector?: Rows,
  violations?: Rows,
  jnCover?: JnCover,
  anchored?: Uint8Array,
) => void;

function b64bytes(s: string): Uint8Array {
  const g = globalThis as unknown as { Buffer?: { from(s: string, e: string): Uint8Array }; atob?: (s: string) => string };
  if (g.Buffer) return new Uint8Array(g.Buffer.from(s, "base64"));
  const bin = g.atob!(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let ex: any = null;
let mem: WebAssembly.Memory;
let buf: ArrayBuffer | null = null;
let F32 = new Float32Array(0);
let I32 = new Int32Array(0);
let F64 = new Float64Array(0);
let U8 = new Uint8Array(0);

function init(): void {
  const mod = new WebAssembly.Module(b64bytes(WASM_B64));
  const inst = new WebAssembly.Instance(mod, {
    env: {
      abort: () => {
        throw new Error("k1773 wasm abort");
      },
    },
  });
  ex = inst.exports;
  mem = ex.memory as WebAssembly.Memory;
}
function views(): void {
  if (buf !== mem.buffer) {
    buf = mem.buffer;
    F32 = new Float32Array(buf);
    I32 = new Int32Array(buf);
    F64 = new Float64Array(buf);
    U8 = new Uint8Array(buf);
  }
}

// Regions: [pointer, capacity in elements].
const R: Record<string, [number, number]> = {};
function region(name: string, count: number, bytesPer: number): number {
  const r = R[name];
  if (r && r[1] >= count) return r[0];
  const cap = Math.ceil(count * 1.25) + 16;
  const p = ex.alloc(cap * bytesPer) as number;
  R[name] = [p, cap];
  return p;
}

let jsFn: CollFn | null = null;
export function installJs(fn: CollFn): void {
  jsFn = fn;
}

// "wasm" (default) or "js": the JS function through the same wrapper, timed (jsCalls, jsMs).
let mode: "wasm" | "js" = "wasm";
export function setMode(m: "wasm" | "js"): void {
  mode = m;
}

const stats = {
  jsCalls: 0,
  jsMs: 0,
  calls: 0,
  copyInMs: 0,
  runMs: 0,
  copyOutMs: 0,
  checked: 0,
  mismatches: 0,
  first: "" as string,
};
export function wasmStats(): typeof stats {
  return stats;
}
export function resetStats(): void {
  stats.jsCalls = 0;
  stats.jsMs = 0;
  stats.calls = 0;
  stats.copyInMs = 0;
  stats.runMs = 0;
  stats.copyOutMs = 0;
  stats.checked = 0;
  stats.mismatches = 0;
  stats.first = "";
}

function checkOn(): boolean {
  const g = globalThis as unknown as { __k1773Check?: boolean; process?: { env?: Record<string, string | undefined> } };
  return g.__k1773Check === true || g.process?.env?.K1773_CHECK === "1";
}

function cmp(name: string, a: Float32Array, b: Float32Array, len: number): void {
  if (stats.first) return;
  const ua = new Uint32Array(a.buffer, a.byteOffset, len);
  const ub = new Uint32Array(b.buffer, b.byteOffset, len);
  for (let k = 0; k < len; k++) {
    if (ua[k] !== ub[k]) {
      stats.mismatches++;
      stats.first = `call ${stats.calls} ${name}[${k}] js ${a[k]} wasm ${b[k]}`;
      return;
    }
  }
}

export const applySegmentCollisionWasm: CollFn = (
  positions,
  zPos,
  particleCount,
  topology,
  minDist,
  renderWidth,
  stiffness,
  contacts,
  passCover,
  collector,
  violations,
  jnCover,
  anchored,
) => {
  if (mode === "js") {
    const tj = performance.now();
    jsFn!(positions, zPos, particleCount, topology, minDist, renderWidth, stiffness, contacts, passCover, collector, violations, jnCover, anchored);
    stats.jsMs += performance.now() - tj;
    stats.jsCalls++;
    return;
  }
  if (ex === null) init();
  const n = particleCount;
  const check = jsFn !== null && checkOn();
  let refP: Float32Array | null = null;
  let refZ: Float32Array | null = null;
  let refC: Rows | undefined;
  let refV: Rows | undefined;
  if (check) {
    refP = positions.slice();
    refZ = zPos.slice();
    refC = collector ? { data: collector.data.slice(), n: collector.n } : undefined;
    refV = violations ? { data: violations.data.slice(), n: violations.n } : undefined;
    jsFn!(refP, refZ, n, topology, minDist, renderWidth, stiffness, contacts, passCover, refC, refV, jnCover, anchored);
  }

  const t0 = performance.now();
  const pP = region("P", n * 2, 4);
  const pZ = region("Z", n, 4);
  const pNext = region("NEXT", n, 4);
  const pChain = region("CHAIN", n, 4);
  const pCtrl = region("CTRL", n, 4);
  const pClen = region("CLEN", n, 4);
  const pJn = region("JN", n, 4);
  const hasRest = topology.restAt !== undefined && topology.restSeg !== undefined && topology.restLoop !== undefined;
  const pRat = hasRest ? region("RAT", n, 8) : 0;
  const pRseg = hasRest ? region("RSEG", n, 8) : 0;
  const pRloop = hasRest ? region("RLOOP", n, 8) : 0;
  const cp = topology.contactPass;
  const pCp = cp ? region("CP", cp.length, 4) : 0;
  const pCont = region("CONT", contacts.length, 4);
  const pPcs = passCover ? region("PCS", passCover.slot.length, 4) : 0;
  const pPcc = passCover ? region("PCC", passCover.cov.length, 4) : 0;
  const pColl = collector ? region("COLL", collector.data.length, 4) : 0;
  const pViol = violations ? region("VIOL", violations.data.length, 4) : 0;
  const pJnId = jnCover ? region("JNID", jnCover.id.length, 4) : 0;
  const pJnCov = jnCover ? region("JNCOV", jnCover.cov.length, 4) : 0;
  const pAnch = anchored ? region("ANCH", n, 1) : 0;
  views();
  F32.set(positions.subarray(0, n * 2), pP >> 2);
  F32.set(zPos.subarray(0, n), pZ >> 2);
  I32.set(topology.next.subarray(0, n), pNext >> 2);
  I32.set(topology.chainOf.subarray(0, n), pChain >> 2);
  I32.set(topology.ctrlOf.subarray(0, n), pCtrl >> 2);
  I32.set(topology.chainLen.subarray(0, n), pClen >> 2);
  I32.set(topology.junctionOf.subarray(0, n), pJn >> 2);
  if (hasRest) {
    F64.set(topology.restAt!.subarray(0, n), pRat >> 3);
    F64.set(topology.restSeg!.subarray(0, n), pRseg >> 3);
    F64.set(topology.restLoop!.subarray(0, n), pRloop >> 3);
  }
  if (cp) F32.set(cp, pCp >> 2);
  F32.set(contacts, pCont >> 2);
  if (passCover) {
    I32.set(passCover.slot, pPcs >> 2);
    F32.set(passCover.cov, pPcc >> 2);
  }
  if (jnCover) {
    I32.set(jnCover.id, pJnId >> 2);
    F32.set(jnCover.cov, pJnCov >> 2);
  }
  if (anchored) U8.set(anchored.subarray(0, n), pAnch);
  ex.P.value = pP;
  ex.Z.value = pZ;
  ex.NEXT.value = pNext;
  ex.CHAIN.value = pChain;
  ex.CTRL.value = pCtrl;
  ex.CLEN.value = pClen;
  ex.JN.value = pJn;
  ex.RAT.value = pRat;
  ex.RSEG.value = pRseg;
  ex.RLOOP.value = pRloop;
  ex.CP.value = pCp;
  ex.cpLen.value = cp ? cp.length : 0;
  ex.CONT.value = pCont;
  ex.contLen.value = contacts.length;
  ex.PCS.value = pPcs;
  ex.PCC.value = pPcc;
  ex.COLL.value = pColl;
  ex.collCap.value = collector ? collector.data.length : -1;
  const c0 = collector ? collector.n : 0;
  ex.collN.value = c0;
  ex.VIOL.value = pViol;
  ex.violCap.value = violations ? violations.data.length : -1;
  const v0 = violations ? violations.n : 0;
  ex.violN.value = v0;
  ex.JNID.value = pJnId;
  ex.JNCOV.value = pJnCov;
  ex.ANCH.value = pAnch;
  const t1 = performance.now();
  ex.collide(n, minDist, renderWidth, stiffness, topology.sameChainRest ?? 0);
  const t2 = performance.now();
  views();
  positions.set(F32.subarray(pP >> 2, (pP >> 2) + n * 2));
  zPos.set(F32.subarray(pZ >> 2, (pZ >> 2) + n));
  if (collector) {
    const c1 = ex.collN.value as number;
    if (c1 > c0) collector.data.set(F32.subarray((pColl >> 2) + c0 * 4, (pColl >> 2) + c1 * 4), c0 * 4);
    collector.n = c1;
  }
  if (violations) {
    const v1 = ex.violN.value as number;
    if (v1 > v0) violations.data.set(F32.subarray((pViol >> 2) + v0 * 3, (pViol >> 2) + v1 * 3), v0 * 3);
    violations.n = v1;
  }
  const t3 = performance.now();
  stats.copyInMs += t1 - t0;
  stats.runMs += t2 - t1;
  stats.copyOutMs += t3 - t2;

  if (check) {
    stats.checked++;
    cmp("positions", refP!, positions, n * 2);
    cmp("zPos", refZ!, zPos, n);
    if (collector && refC) {
      if (refC.n !== collector.n && !stats.first) {
        stats.mismatches++;
        stats.first = `call ${stats.calls} collector.n js ${refC.n} wasm ${collector.n}`;
      }
      cmp("collector", refC.data, collector.data, collector.n * 4);
    }
    if (violations && refV) {
      if (refV.n !== violations.n && !stats.first) {
        stats.mismatches++;
        stats.first = `call ${stats.calls} violations.n js ${refV.n} wasm ${violations.n}`;
      }
      cmp("violations", refV.data, violations.data, violations.n * 3);
    }
  }
  stats.calls++;
};
