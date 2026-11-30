// K1637: rough splice-candidate pool by end safety (geometry filters only, no bridgeClear / same-strand sep)
import { build, MAZES } from "../K1636/common.mts";
for (const name of ["A_3", "A_6", "A_d"]) {
  const { pre } = build((MAZES as any)[name]);
  const E: any[] = [];
  for (const e of pre.edges.values()) {
    const p0 = e.latticePoints[0], p1 = e.latticePoints[e.latticePoints.length - 1];
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const ta = pre.nodes.get(e.nodeA)!.type, tb = pre.nodes.get(e.nodeB)!.type;
    E.push({ mx: (p0[0] + p1[0]) / 2, my: (p0[1] + p1[1]) / 2, dx: (p1[0] - p0[0]) / L, dy: (p1[1] - p0[1]) / L, cls: ta === "crossing" && tb === "crossing" ? "XX" : ta === "turn" && tb === "turn" ? "TT" : "XT" });
  }
  const t: Record<string, number> = {};
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const a = E[i], b = E[j];
    if (Math.abs(a.dx * b.dx + a.dy * b.dy) < 0.7) continue;
    const gx = b.mx - a.mx, gy = b.my - a.my, g = Math.hypot(gx, gy);
    if (g < 1.2 || g > 2.2) continue;
    if (Math.abs((gx / g) * a.dx + (gy / g) * a.dy) > 0.5 || Math.abs((gx / g) * b.dx + (gy / g) * b.dy) > 0.5) continue;
    const k = [a.cls, b.cls].sort().join("+"); t[k] = (t[k] ?? 0) + 1;
  }
  console.log(name, JSON.stringify(t));
}
