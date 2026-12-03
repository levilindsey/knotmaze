// K1682 s1: the steady capture's pixels in a box for two loads (A's RGBA and B - A where they differ; rows are
// readPixels rows, bottom-up), then B's steady draw list (program, call, fb, scissor, blend, uniform names).
//   node .claude/probes/K1682/px.mjs <dir> <nameA> <nameB> x0 x1 y0 y1 [cap=steady]
import { readFileSync } from "node:fs";
import { join } from "node:path";
const [, , dir, nA, nB, x0, x1, y0, y1, capA] = process.argv;
const cap = capA ?? "steady";
const a = readFileSync(join(dir, `${nA}_${cap}.rgba`)), b = readFileSync(join(dir, `${nB}_${cap}.rgba`));
const W = 1600;
for (let y = +y0; y <= +y1; y++) {
  let s = "";
  for (let x = +x0; x <= +x1; x++) {
    const i = 4 * (y * W + x);
    const d = [0, 1, 2, 3].map((c) => b[i + c] - a[i + c]);
    s += (d.some((v) => v) ? `[${Array.from(a.subarray(i, i + 3)).join(",")} ${d.slice(0, 3).join(",")}]` : `(${Array.from(a.subarray(i, i + 3)).join(",")})`) + " ";
  }
  console.log(y, s);
}
if (process.env.DRAWS !== "0") {
  const D = JSON.parse(readFileSync(join(dir, `${nB}_draws.json`), "utf8"));
  for (const [i, d] of D.list.entries()) console.log(`#${i} ${d.prog?.name} fs${d.prog?.fsLen} ${d.kind} ${JSON.stringify(d.args)} fb ${d.st?.fb} sc ${JSON.stringify(d.st?.sc)} bl ${JSON.stringify(d.st?.bl)} u ${Object.keys(d.u ?? {}).join(" ").slice(0, 400)}`);
}
