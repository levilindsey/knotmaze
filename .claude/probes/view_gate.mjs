// K1718: the view gate. Two loads compare as pictures only when the camera
// put the knot in the same place: __knotView() x, y and s BIT-EQUAL. K1715
// found a cold load's camera resting 2e-4 CSS px from a warm load's, which a
// pixel diff read as a 2,458 px rendering difference (K1718 fixed the camera;
// the gate keeps a view difference from ever reading as a render one again).
//   import { viewGate } from "../view_gate.mjs";
//   const why = viewGate(viewA, viewB); // null when bit-equal, else the reason
//   if (why) { console.log(`REFUSED <a> vs <b>: ${why}`); /* no pixel diff */ }
export function viewGate(a, b) {
  const num = (v, q) => v && typeof v[q] === "number";
  const qs = ["x", "y", "s"];
  if (!qs.every((q) => num(a, q)) || !qs.every((q) => num(b, q)))
    return `no __knotView() x/y/s on ${qs.every((q) => num(a, q)) ? "" : "A"}${qs.every((q) => num(b, q)) ? "" : "B"} (K1715 view gate)`;
  const bad = qs.filter((q) => !Object.is(a[q], b[q]));
  if (!bad.length) return null;
  return `__knotView() not bit-equal (${bad.map((q) => `${q} ${a[q]} vs ${b[q]}`).join(", ")}): a view difference, not a render one (K1715 view gate)`;
}
