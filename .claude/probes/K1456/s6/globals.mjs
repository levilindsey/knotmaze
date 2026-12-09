// K1456 S6: the globals pass A's cut part writes (the configuration loop and the through corner, with every function
// they reach) that pass B's look (main's look block and every function it reaches) reads. Each is state B must get
// from A's output (or recompute).
//   node globals.mjs <src.frag>
import { readFileSync } from "node:fs";
const src = readFileSync(process.argv[2], "utf8");
const lines = src.split("\n");
const fnRe = /^(?:highp |mediump |lowp )?[A-Za-z_]\w*(?:\[\d+\])?\s+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{\s*$/;
const fns = new Map();
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(fnRe);
  if (!m) continue;
  let e = i + 1; while (e < lines.length && lines[e] !== "}") e++;
  const prev = fns.get(m[1]) ?? "";
  fns.set(m[1], prev + "\n" + lines.slice(i + 1, e).join("\n"));
  i = e;
}
// globals: column-0 declarations outside functions (not uniforms, not #define)
const glob = new Set();
let depth = 0;
for (const l of lines) {
  if (depth === 0 && /^(?:highp |mediump |lowp )?(?:int|uint|float|bool|vec[234]|ivec[234]|uvec[234]|mat[234])\s/.test(l) && !l.includes("(")) {
    for (const part of l.replace(/=[^,;]*/g, "").split(/[;,]/)) { const m = part.match(/([A-Za-z_]\w*)\s*(\[[^\]]*\])?\s*$/); if (m) glob.add(m[1]); }
  }
  // crude: multiple decls on one line "int a; float b;" handled by split above
  if (depth === 0 && /^(?:highp |mediump |lowp )?(?:int|uint|float|bool|vec[234]|ivec[234]|uvec[234])\s/.test(l) && l.includes("(") && l.trim().endsWith(";")) {
    // e.g. "int lkCs = -1;" has no parens; skip function prototypes
  }
  for (const ch of l) { if (ch === "{") depth++; else if (ch === "}") depth--; }
}
const callsOf = (body) => [...new Set([...body.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)].map((m) => m[1]).filter((n) => fns.has(n)))];
const reach = (body) => { const r = new Set(); const st = callsOf(body); while (st.length) { const n = st.pop(); if (r.has(n)) continue; r.add(n); st.push(...callsOf(fns.get(n))); } return r; };
const L0 = src.indexOf("    for (int cfg = 0; cfg <= nr; cfg++) {");
const L1 = src.indexOf("    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n");
const L2 = src.indexOf("    oInk = min(1.0, ink); oCov = min(1.0, cov);", L1);
if (L0 < 0 || L1 < 0 || L2 < 0 || !(L0 < L1)) throw new Error("anchors");
const aText = src.slice(L0, L1);
const bText = src.slice(L1, src.indexOf("\n}\n", L2));
const aR = reach(aText); const bR = reach(bText);
const aAll = aText + [...aR].map((n) => fns.get(n)).join("\n");
const bAll = bText + [...bR].map((n) => fns.get(n)).join("\n");
const writes = (t, g) => new RegExp(`\\b${g}\\b(\\s*\\[[^\\]]*\\])?\\s*([-+*/]?=(?!=)|\\+\\+|--)`).test(t) || new RegExp(`(\\+\\+|--)\\s*${g}\\b`).test(t);
const reads = (t, g) => new RegExp(`\\b${g}\\b`).test(t);
console.log(`globals ${glob.size}; A reaches ${aR.size} fns, B ${bR.size}; shared fns: ${[...aR].filter((n) => bR.has(n)).length}`);
const hits = [...glob].filter((g) => writes(aAll, g) && reads(bAll, g));
console.log("A writes, B reads:", hits.join(" "));
const outs = [...glob].filter((g) => writes(aAll, g)).filter((g) => !hits.includes(g));
console.log("A writes, B does not read:", outs.slice(0, 80).join(" "));
