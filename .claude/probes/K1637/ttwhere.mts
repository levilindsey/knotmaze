import { build, MAZES } from "../K1636/common.mts";
const { pre } = build((MAZES as any).A_3);
let mx = 0, my = 0; for (const n of pre.nodes.values()) { mx = Math.max(mx, n.latticePos[0]); my = Math.max(my, n.latticePos[1]); }
const h: Record<string, number> = {};
for (const e of pre.edges.values()) {
  const ta = pre.nodes.get(e.nodeA)!.type, tb = pre.nodes.get(e.nodeB)!.type;
  const cls = ta === "turn" && tb === "turn" ? "TT" : ta === "crossing" && tb === "crossing" ? "XX" : "XT";
  const p0 = e.latticePoints[0], p1 = e.latticePoints[e.latticePoints.length - 1];
  const x = (p0[0] + p1[0]) / 2, y = (p0[1] + p1[1]) / 2;
  const b = Math.min(x, y, mx - x, my - y);
  const k = `${cls} ${b < 1.5 ? "rim" : "in"}`; h[k] = (h[k] ?? 0) + 1;
}
console.log(`bbox ${mx}x${my}`, JSON.stringify(h));
