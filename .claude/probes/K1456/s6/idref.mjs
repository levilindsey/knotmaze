// K1456 S6: which functions (reachable from the look block) read the given identifiers.
//   node idref.mjs <src.frag> id1,id2,...
// Prints, per identifier, the top-level functions that mention it, and the set of functions reachable from main's
// look block (between the look anchors), so a reader can see whether pass B needs layer state.
import { readFileSync } from "node:fs";
const [file, idsArg] = process.argv.slice(2);
const src = readFileSync(file, "utf8");
const lines = src.split("\n");
// top-level functions: a line at column 0 like "type name(args) {"
const fnRe = /^(?:highp |mediump |lowp )?[A-Za-z_][\w]*(?:\[\d+\])?\s+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{\s*$/;
const fns = [];
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(fnRe);
  if (m) fns.push({ name: m[1], start: i });
}
for (let k = 0; k < fns.length; k++) {
  // end: the first column-0 "}" after start
  let e = fns[k].start + 1;
  while (e < lines.length && lines[e] !== "}") e++;
  fns[k].end = e;
  fns[k].body = lines.slice(fns[k].start + 1, e).join("\n");
}
const names = new Set(fns.map((f) => f.name));
const calls = (body) => [...new Set([...body.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)].map((m) => m[1]).filter((n) => names.has(n)))];
const a0 = src.indexOf("    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n");
const a1 = src.indexOf("    oInk = min(1.0, ink); oCov = min(1.0, cov);", a0);
if (a0 < 0 || a1 < 0) throw new Error("anchors");
const block = src.slice(a0, src.indexOf("\n", a1));
const reach = new Set();
const stack = calls(block);
while (stack.length) { const n = stack.pop(); if (reach.has(n)) continue; reach.add(n); for (const f of fns.filter((x) => x.name === n)) stack.push(...calls(f.body)); }
console.log("look block reaches", reach.size, "functions");
for (const id of idsArg.split(",")) {
  const re = new RegExp(`\\b${id}\\b`);
  const inBlock = re.test(block);
  const where = fns.filter((f) => reach.has(f.name) && re.test(f.body)).map((f) => f.name);
  console.log(`${id}: block=${inBlock} reached-fns=[${where.join(",")}]`);
}
