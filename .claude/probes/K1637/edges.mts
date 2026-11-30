import { build, MAZES } from "../K1636/common.mts";
for (const name of ["A_3", "D_1", "L"]) {
  const { pre } = build((MAZES as any)[name]);
  const t: Record<string, number> = {};
  for (const e of pre.edges.values()) {
    const p0 = e.latticePoints[0], p1 = e.latticePoints[e.latticePoints.length - 1];
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(3);
    const ta = pre.nodes.get((e as any).from ?? (e as any).a ?? (e as any).nodeA)?.type, tb = pre.nodes.get((e as any).to ?? (e as any).b ?? (e as any).nodeB)?.type;
    const k = `${L} ${[ta, tb].sort().join("-")} pts${e.latticePoints.length}`; t[k] = (t[k] ?? 0) + 1;
  }
  console.log(name, JSON.stringify(t));
}
const e0: any = build((MAZES as any).A_3).pre.edges.values().next().value; console.log(Object.keys(e0));
