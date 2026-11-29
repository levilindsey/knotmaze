// K1636 s1: difficulty before | after from two diff.mts outputs.   node cmp.cjs <tagA> <tagB>
const path = require("node:path");
const [ta, tb] = process.argv.slice(2);
const a = require(path.join(__dirname, "out", ta, "diff.json"));
const b = require(path.join(__dirname, "out", tb, "diff.json"));
const pct = (u, v) => ((v - u) / u) * 100;
let so = 0, ao = 0, sj = 0, aj = 0;
console.log("| maze | junctions | optimal | dead ends | choice splices |");
console.log("|---|---|---|---|---|");
for (let i = 0; i < a.length; i++) {
  const x = a[i], y = b[i];
  const o = pct(x.optimal, y.optimal), j = pct(x.junctions, y.junctions);
  so += o; ao += Math.abs(o); sj += j; aj += Math.abs(j);
  console.log(`| ${x.name} | ${x.junctions} \\| ${y.junctions} (${j.toFixed(1)}%) | ${x.optimal} \\| ${y.optimal} (${o.toFixed(1)}%) | ${x.deadEnds} \\| ${y.deadEnds} | ${x.choice} \\| ${y.choice} |`);
}
const n = a.length;
console.log(`mean junctions ${(sj / n).toFixed(2)}% (|${(aj / n).toFixed(2)}|), mean optimal ${(so / n).toFixed(2)}% (|${(ao / n).toFixed(2)}|)`);
