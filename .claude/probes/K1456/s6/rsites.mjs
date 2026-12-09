// K1456 S6: where (function, snippet) the look side (main's look block and every function it reaches) mentions the given globals; was: written, among the functions the configuration loop and
// the through corner reach (pass A's cut part), and whether each such function is also reached from the look block.
//   node wsites.mjs <src.frag> g1,g2
import { readFileSync } from "node:fs";
const [file, gArg] = process.argv.slice(2);
const src = readFileSync(file, "utf8");
const lines = src.split("\n");
const fnRe = /^(?:highp |mediump |lowp )?[A-Za-z_]\w*(?:\[\d+\])?\s+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{\s*$/;
const fns = new Map();
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(fnRe);
  if (!m) continue;
  let e = i + 1; while (e < lines.length && lines[e] !== "}") e++;
  fns.set(m[1], (fns.get(m[1]) ?? "") + "\n" + lines.slice(i + 1, e).join("\n"));
  i = e;
}
const callsOf = (body) => [...new Set([...body.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)].map((m) => m[1]).filter((n) => fns.has(n)))];
const reach = (body) => { const r = new Set(); const st = callsOf(body); while (st.length) { const n = st.pop(); if (r.has(n)) continue; r.add(n); st.push(...callsOf(fns.get(n))); } return r; };
const L0 = src.indexOf("    for (int cfg = 0; cfg <= nr; cfg++) {");
const L1 = src.indexOf("    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n");
const L2 = src.indexOf("    oInk = min(1.0, ink); oCov = min(1.0, cov);", L1);
const aText = src.slice(L0, L1); const bText = src.slice(L1, src.indexOf("\n}\n", L2));
const aR = reach(aText); const bR = reach(bText);
console.log("A's direct calls:", callsOf(aText).join(" "));
console.log("A-reached lk* fns:", [...aR].filter((n) => n.startsWith("lk")).join(" "));
for (const g of gArg.split(",")) {
  const re = new RegExp(`\\b${g}\\b`, "g");
  for (const [name, body] of [["<B text>", bText], ...[...bR].filter((n) => n !== "main").map((n) => [n, fns.get(n)])]) {
    for (const m of body.matchAll(re)) console.log(`${g} read in ${name}: ...${body.slice(Math.max(0, m.index - 70), m.index + 50).replace(/\n/g, " | ")}...`);
  }
}
