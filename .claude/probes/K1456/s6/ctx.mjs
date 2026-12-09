// K1456 S6: snippets (+-W chars) around each use of the given identifiers inside named functions or main's look block.
//   node ctx.mjs <src.frag> <fn1,fn2|block> <id1,id2> [W]
import { readFileSync } from "node:fs";
const [file, fnArg, idArg, wArg] = process.argv.slice(2);
const W = Number(wArg ?? 90);
const src = readFileSync(file, "utf8");
const bodyOf = (name) => {
  if (name === "block") {
    const a0 = src.indexOf("    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n");
    const a1 = src.indexOf("    oInk = min(1.0, ink); oCov = min(1.0, cov);", a0);
    return src.slice(a0, a1);
  }
  const re = new RegExp(`^[^\\n(]*\\b${name}\\s*\\([^;\\n]*\\)\\s*\\{\\s*$`, "m");
  const m = src.match(re);
  if (!m) return "";
  const s = m.index; const e = src.indexOf("\n}\n", s);
  return src.slice(s, e);
};
for (const fn of fnArg.split(",")) {
  const b = bodyOf(fn);
  for (const id of idArg.split(",")) {
    const re = new RegExp(`\\b${id}\\b`, "g");
    for (const m of b.matchAll(re)) console.log(`[${fn}:${id}] ...${b.slice(Math.max(0, m.index - W), m.index + W).replace(/\n/g, " | ")}...`);
  }
}
