// K1362 t2: a gf pool slice worker. The coordinator (gf_worker.ts) gives it
// one kind of work, a pure slice of buildTables (tables.ts) whose results
// the coordinator merges in order, bit for bit: "solve" is one junction
// range's corners (solveGfCorners) and one chunk range's bin lists
// (gfChunkBinPart) over the broadcast prefix. K1774 s3: "gap" is one group
// of under chains' gap-table entries (gf_gap.ts gfGapPartOf) from the
// build's snapshot, which the coordinator assembles (gfGapBakeFrom).
// It holds no state between messages.
import {
  buildGfArms,
  gfChunkBinPart,
  solveGfCorners,
  type GfChunkMeta,
  type GfPrefix,
} from "./tables";
import { gfGapJointsUnpack, gfGapPartOf, gfGapUnpack, type GfGapArg } from "./gf_gap";

interface SolveReq {
  kind: "solve";
  id: number;
  P: GfPrefix;
  meta: GfChunkMeta;
  jLo: number;
  jHi: number;
  qLo: number;
  qHi: number;
}
interface GapReq {
  kind: "gap";
  id: number;
  F: ArrayBuffer; // gfGapPack's input
  o: GfGapArg;
  J: Float64Array | null; // gfGapJointsPack's joints
  chains: number[];
}
type Req = SolveReq | GapReq;

interface WorkerScope {
  postMessage(msg: unknown, options?: { transfer: Transferable[] }): void;
  onmessage: ((e: MessageEvent<Req>) => void) | null;
}
const scope = self as unknown as WorkerScope;
scope.onmessage = (e: MessageEvent<Req>): void => {
  const d = e.data;
  try {
    if (d.kind === "gap") {
      // at: this slice's start and end on the shared clock (timeOrigin + now), for the coordinator's G timings
      const t0 = performance.now();
      const P = gfGapPartOf(gfGapUnpack(d.F), d.o, d.J ? gfGapJointsUnpack(d.J) : null, d.chains);
      const t1 = performance.now();
      const at = [performance.timeOrigin + t0, performance.timeOrigin + t1];
      scope.postMessage({ kind: "gap", id: d.id, P, ms: t1 - t0, at }, { transfer: [P.m.buffer as ArrayBuffer, P.o.buffer as ArrayBuffer] });
      return;
    }
    const arms = buildGfArms(d.P, 0, d.P.junctions.length);
    const P = { ...d.P, arms };
    const K = solveGfCorners(P, d.jLo, d.jHi);
    const part = gfChunkBinPart(P, d.meta, d.qLo, d.qHi);
    scope.postMessage(
      { kind: "solve", id: d.id, K, arms, cellChN: part.cellChN, cellChList: part.cellChList },
      { transfer: [part.cellChN.buffer as ArrayBuffer, part.cellChList.buffer as ArrayBuffer] }
    );
  } catch (err) {
    scope.postMessage({ kind: d.kind, id: d.id, error: err instanceof Error ? err.message : String(err) });
  }
};
scope.postMessage({ hello: true });
