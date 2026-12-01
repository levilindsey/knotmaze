// node lines.cjs <cpuprofile> <bundle.js> <fn,fn,...> [top]: self ticks per source line of the named functions (unminified build).
const fs = require("fs");
const [, , prof, js, fns, topN] = process.argv;
const p = JSON.parse(fs.readFileSync(prof, "utf8"));
const src = fs.readFileSync(js, "utf8").split("\n");
const want = new Set(fns.split(","));
const per = new Map(); let tot = 0;
const base = js.split(/[\\/]/).pop();
for (const n of p.nodes) {
  const c = n.callFrame;
  if (!want.has(c.functionName) || !c.url.endsWith(base)) continue;
  for (const t of n.positionTicks ?? []) { const k = c.functionName + ":" + t.line; per.set(k, (per.get(k) ?? 0) + t.ticks); tot += t.ticks; }
}
console.log("ticks", tot);
for (const [k, v] of [...per].sort((a, b) => b[1] - a[1]).slice(0, +(topN ?? 15))) {
  const line = +k.split(":")[1];
  console.log(String(v).padStart(6), k.padEnd(18), (src[line - 1] ?? "").trim().slice(0, 110));
}
