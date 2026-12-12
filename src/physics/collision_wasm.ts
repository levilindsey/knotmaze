// K1773: THE WASM COLLISION. applySegmentCollision (forces.ts) has a second implementation, an AssemblyScript port
// (wasm/collision.ts, built to ./collision.wasm by `npm run build:wasm`), that gives the same bytes about 1.2x
// faster in the app's drag. particle_system.ts calls applySegmentCollision from HERE: the WASM when the module is
// ready, else the JS. The two agree bit for bit (test/physics/collision_wasm.test.ts: per call and on whole runs),
// so which one runs never changes a result, and a switch mid-run is harmless.
//
// Loading: the physics worker and the in-thread host each call loadCollisionWasm() when they start; it fetches
// the one shipped asset and compiles it while the scene builds, and the steps run the JS until it is ready (the
// load never waits on it). No WebAssembly, a failed fetch, or a trap mid-call: the JS from then on. Node (the
// tests) has no asset to fetch; its setup reads the bytes and calls initCollisionWasm.
//
// Memory: each call copies the inputs into the module's linear memory and positions, zPos and the new collector
// and violation rows back (about 0.05 ms a substep on A_4), so ParticleSystem's arrays, the snapshot layout and
// the host seam are unchanged. A trap leaves the caller's arrays untouched (nothing is copied back), so the JS
// rerun of that call starts from the same state.
//
// K1816: applyRepulsion (forces.ts) is ported too (`repulse` in the module), dispatched the same way from the same
// instance; a trap in either switches both to the JS.
import {
  applyRepulsion as applyRepulsionJs,
  applySegmentCollision as applySegmentCollisionJs,
} from "./forces";
import type {
  EmergentCollector,
  JunctionCover,
  PassCover,
  SegmentTopology,
  ViolationList,
} from "./forces";

interface CollisionExports {
  memory: WebAssembly.Memory;
  alloc(bytes: number): number;
  collide(n: number, minDist: number, renderWidth: number, stiffness: number, sameChainRest: number): void;
  repulse(n: number, minDist: number, stiffness: number): void;
  [ptr: string]: unknown;
}
type G = WebAssembly.Global;

export type CollisionImpl = "js" | "wasm";

// What a probe reads (the worker sets it on its own global, `__knotCollision`): the implementation in use, when
// the load started and ended, and the first collision call and what ran it (performance.now() ms on this thread's
// clock, whose zero is `origin`, performance.timeOrigin; -1 = not yet).
export interface CollisionInfo {
  impl: CollisionImpl;
  loadStartMs: number;
  readyMs: number;
  compileMs: number;
  firstCallMs: number;
  firstCallImpl: CollisionImpl | "";
  origin: number;
  error: string;
}
const info: CollisionInfo = {
  impl: "js",
  loadStartMs: -1,
  readyMs: -1,
  compileMs: -1,
  firstCallMs: -1,
  firstCallImpl: "",
  origin: -1,
  error: "",
};
export function collisionInfo(): Readonly<CollisionInfo> {
  return info;
}

let ex: CollisionExports | null = null; // The instance, once ready.
let on = true; // Tests turn it off (setCollisionWasm(false)) to run the JS with a module loaded.
let pending: Promise<CollisionImpl> | null = null;

const imports = {
  env: {
    abort: (): never => {
      throw new Error("collision.wasm abort");
    },
  },
};

function adopt(inst: WebAssembly.Instance): void {
  ex = inst.exports as unknown as CollisionExports;
  info.impl = on ? "wasm" : "js";
  for (const k of Object.keys(R)) delete R[k];
  buf = null;
}

// Synchronous: Node's tests (and anything else holding the bytes). False when WebAssembly is missing or the bytes
// do not instantiate; the JS runs then.
export function initCollisionWasm(bytes: BufferSource): boolean {
  if (ex) return true;
  if (typeof WebAssembly !== "object") return false;
  try {
    adopt(new WebAssembly.Instance(new WebAssembly.Module(bytes), imports));
    return true;
  } catch (e) {
    info.error = e instanceof Error ? e.message : String(e);
    return false;
  }
}

// Fetch and compile the shipped module once; resolves to the implementation in use, never rejects.
export function loadCollisionWasm(): Promise<CollisionImpl> {
  if (ex) return Promise.resolve(collisionImpl());
  if (pending) return pending;
  (globalThis as { __knotCollision?: CollisionInfo }).__knotCollision = info;
  pending = (async (): Promise<CollisionImpl> => {
    if (typeof WebAssembly !== "object" || typeof fetch !== "function") return "js";
    // A literal `new URL(..., import.meta.url)`: Vite emits the asset once and rewrites this to its URL.
    const url = new URL("./collision.wasm", import.meta.url);
    if (url.protocol === "file:") return collisionImpl();
    info.origin = performance.timeOrigin;
    info.loadStartMs = performance.now();
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`fetch ${res.status}`);
      const bytes = await res.arrayBuffer();
      const t0 = performance.now();
      const mod = await WebAssembly.compile(bytes);
      info.compileMs = performance.now() - t0;
      if (!ex) adopt(await WebAssembly.instantiate(mod, imports));
      info.readyMs = performance.now();
    } catch (e) {
      info.error = e instanceof Error ? e.message : String(e);
    }
    return collisionImpl();
  })();
  return pending;
}

export function collisionImpl(): CollisionImpl {
  return ex && on ? "wasm" : "js";
}

// Tests: run the JS (false) or the WASM (true, when loaded) from the next call.
export function setCollisionWasm(enabled: boolean): void {
  on = enabled;
  info.impl = collisionImpl();
}

// K1816, tests only: hold one ported function to its JS while the others run the WASM, so each port is checked
// against the JS on its own (both true unless a test says otherwise).
const fnOn = { collide: true, repulse: true };
export function setWasmFunction(name: keyof typeof fnOn, enabled: boolean): void {
  fnOn[name] = enabled;
}

// Linear-memory regions the glue copies through: name -> [byte pointer, capacity in elements]. The stub runtime
// never frees, so a region only grows (1.25x headroom).
const R: Record<string, [number, number]> = {};
function region(e: CollisionExports, name: string, count: number, bytesPer: number): number {
  const r = R[name];
  if (r && r[1] >= count) return r[0];
  const cap = Math.ceil(count * 1.25) + 16;
  const p = e.alloc(cap * bytesPer);
  R[name] = [p, cap];
  return p;
}
let buf: ArrayBuffer | null = null;
let F32 = new Float32Array(0);
let I32 = new Int32Array(0);
let F64 = new Float64Array(0);
let U8 = new Uint8Array(0);
function views(e: CollisionExports): void {
  if (buf !== e.memory.buffer) {
    buf = e.memory.buffer;
    F32 = new Float32Array(buf);
    I32 = new Int32Array(buf);
    F64 = new Float64Array(buf);
    U8 = new Uint8Array(buf);
  }
}
function set(e: CollisionExports, name: string, v: number): void {
  (e[name] as G).value = v;
}

function collideWasm(
  e: CollisionExports,
  positions: Float32Array,
  zPos: Float32Array,
  n: number,
  topology: SegmentTopology,
  minDist: number,
  renderWidth: number,
  stiffness: number,
  contacts: Float32Array,
  passCover: PassCover | undefined,
  collector: EmergentCollector | undefined,
  violations: ViolationList | undefined,
  jnCover: JunctionCover | undefined,
  anchored: Uint8Array | undefined
): void {
  const pP = region(e, "P", n * 2, 4);
  const pZ = region(e, "Z", n, 4);
  const pNext = region(e, "NEXT", n, 4);
  const pChain = region(e, "CHAIN", n, 4);
  const pCtrl = region(e, "CTRL", n, 4);
  const pClen = region(e, "CLEN", n, 4);
  const pJn = region(e, "JN", n, 4);
  const { restAt, restSeg, restLoop, contactPass: cp } = topology;
  const hasRest = restAt !== undefined && restSeg !== undefined && restLoop !== undefined;
  const pRat = hasRest ? region(e, "RAT", n, 8) : 0;
  const pRseg = hasRest ? region(e, "RSEG", n, 8) : 0;
  const pRloop = hasRest ? region(e, "RLOOP", n, 8) : 0;
  const pCp = cp ? region(e, "CP", cp.length, 4) : 0;
  const pCont = region(e, "CONT", contacts.length, 4);
  const pPcs = passCover ? region(e, "PCS", passCover.slot.length, 4) : 0;
  const pPcc = passCover ? region(e, "PCC", passCover.cov.length, 4) : 0;
  const pColl = collector ? region(e, "COLL", collector.data.length, 4) : 0;
  const pViol = violations ? region(e, "VIOL", violations.data.length, 4) : 0;
  const pJnId = jnCover ? region(e, "JNID", jnCover.id.length, 4) : 0;
  const pJnCov = jnCover ? region(e, "JNCOV", jnCover.cov.length, 4) : 0;
  const pAnch = anchored ? region(e, "ANCH", n, 1) : 0;
  views(e);
  F32.set(positions.subarray(0, n * 2), pP >> 2);
  F32.set(zPos.subarray(0, n), pZ >> 2);
  I32.set(topology.next.subarray(0, n), pNext >> 2);
  I32.set(topology.chainOf.subarray(0, n), pChain >> 2);
  I32.set(topology.ctrlOf.subarray(0, n), pCtrl >> 2);
  I32.set(topology.chainLen.subarray(0, n), pClen >> 2);
  I32.set(topology.junctionOf.subarray(0, n), pJn >> 2);
  if (hasRest) {
    F64.set(restAt.subarray(0, n), pRat >> 3);
    F64.set(restSeg.subarray(0, n), pRseg >> 3);
    F64.set(restLoop.subarray(0, n), pRloop >> 3);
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
  set(e, "P", pP);
  set(e, "Z", pZ);
  set(e, "NEXT", pNext);
  set(e, "CHAIN", pChain);
  set(e, "CTRL", pCtrl);
  set(e, "CLEN", pClen);
  set(e, "JN", pJn);
  set(e, "RAT", pRat);
  set(e, "RSEG", pRseg);
  set(e, "RLOOP", pRloop);
  set(e, "CP", pCp);
  set(e, "cpLen", cp ? cp.length : 0);
  set(e, "CONT", pCont);
  set(e, "contLen", contacts.length);
  set(e, "PCS", pPcs);
  set(e, "PCC", pPcc);
  set(e, "COLL", pColl);
  set(e, "collCap", collector ? collector.data.length : -1);
  const c0 = collector ? collector.n : 0;
  set(e, "collN", c0);
  set(e, "VIOL", pViol);
  set(e, "violCap", violations ? violations.data.length : -1);
  const v0 = violations ? violations.n : 0;
  set(e, "violN", v0);
  set(e, "JNID", pJnId);
  set(e, "JNCOV", pJnCov);
  set(e, "ANCH", pAnch);
  e.collide(n, minDist, renderWidth, stiffness, topology.sameChainRest ?? 0);
  views(e);
  positions.set(F32.subarray(pP >> 2, (pP >> 2) + n * 2));
  zPos.set(F32.subarray(pZ >> 2, (pZ >> 2) + n));
  if (collector) {
    const c1 = (e.collN as G).value as number;
    if (c1 > c0) collector.data.set(F32.subarray((pColl >> 2) + c0 * 4, (pColl >> 2) + c1 * 4), c0 * 4);
    collector.n = c1;
  }
  if (violations) {
    const v1 = (e.violN as G).value as number;
    if (v1 > v0) violations.data.set(F32.subarray((pViol >> 2) + v0 * 3, (pViol >> 2) + v1 * 3), v0 * 3);
    violations.n = v1;
  }
}

// forces.ts's applySegmentCollision, same signature and same bytes: the WASM when ready, else the JS.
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
  const e = on && fnOn.collide ? ex : null;
  if (info.firstCallMs < 0 && pending) {
    info.firstCallMs = performance.now();
    info.firstCallImpl = e !== null ? "wasm" : "js";
  }
  if (e !== null) {
    try {
      collideWasm(e, positions, zPos, particleCount, topology, minDist, renderWidth, stiffness, contacts, passCover,
        collector, violations, jnCover, anchored);
      return;
    } catch (err) {
      // A trap (memory, an abort): nothing was copied back, so the JS reruns this call from the same state.
      ex = null;
      info.impl = "js";
      info.error = err instanceof Error ? err.message : String(err);
    }
  }
  applySegmentCollisionJs(positions, zPos, particleCount, topology, minDist, renderWidth, stiffness, contacts,
    passCover, collector, violations, jnCover, anchored);
}

// K1816: the repulsion's copies: positions, zPos and the topology rows it reads in, positions and zPos back.
function repulseWasm(
  e: CollisionExports,
  positions: Float32Array,
  zPos: Float32Array,
  n: number,
  topology: SegmentTopology,
  minDist: number,
  stiffness: number
): void {
  const pP = region(e, "P", n * 2, 4);
  const pZ = region(e, "Z", n, 4);
  const pChain = region(e, "CHAIN", n, 4);
  const pCtrl = region(e, "CTRL", n, 4);
  const pClen = region(e, "CLEN", n, 4);
  const pJn = region(e, "JN", n, 4);
  const kinkOf = topology.kinkOf;
  const pKink = kinkOf ? region(e, "KINK", n, 4) : 0;
  views(e);
  F32.set(positions.subarray(0, n * 2), pP >> 2);
  F32.set(zPos.subarray(0, n), pZ >> 2);
  I32.set(topology.chainOf.subarray(0, n), pChain >> 2);
  I32.set(topology.ctrlOf.subarray(0, n), pCtrl >> 2);
  I32.set(topology.chainLen.subarray(0, n), pClen >> 2);
  I32.set(topology.junctionOf.subarray(0, n), pJn >> 2);
  if (kinkOf) I32.set(kinkOf.subarray(0, n), pKink >> 2);
  set(e, "P", pP);
  set(e, "Z", pZ);
  set(e, "CHAIN", pChain);
  set(e, "CTRL", pCtrl);
  set(e, "CLEN", pClen);
  set(e, "JN", pJn);
  set(e, "KINK", pKink);
  e.repulse(n, minDist, stiffness);
  views(e);
  positions.set(F32.subarray(pP >> 2, (pP >> 2) + n * 2));
  zPos.set(F32.subarray(pZ >> 2, (pZ >> 2) + n));
}

// forces.ts's applyRepulsion, same signature and same bytes: the WASM when ready, else the JS.
export function applyRepulsion(
  positions: Float32Array,
  zPos: Float32Array,
  particleCount: number,
  topology: SegmentTopology,
  minDist: number,
  stiffness: number
): void {
  const e = on && fnOn.repulse ? ex : null;
  if (e !== null) {
    try {
      repulseWasm(e, positions, zPos, particleCount, topology, minDist, stiffness);
      return;
    } catch (err) {
      // As in applySegmentCollision: nothing was copied back, and the JS reruns this call.
      ex = null;
      info.impl = "js";
      info.error = err instanceof Error ? err.message : String(err);
    }
  }
  applyRepulsionJs(positions, zPos, particleCount, topology, minDist, stiffness);
}
