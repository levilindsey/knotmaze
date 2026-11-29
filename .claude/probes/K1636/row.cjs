// K1636 s1: one census row across runs.   node row.cjs <maze> <ax,ay> [dirPrefix...]
const fs = require("node:fs");
const path = require("node:path");
const [name, at, ...pres] = process.argv.slice(2);
const out = path.join(__dirname, "out");
const prefixes = pres.length ? pres : ["t0", "base_g", "s1r_g", "s1s_g"];
for (const d of fs.readdirSync(out)) {
  if (!prefixes.some((p) => d === p || d.startsWith(p)) || d.includes(".")) continue;
  const f = path.join(out, d, "census.json");
  if (!fs.existsSync(f)) continue;
  for (const r of JSON.parse(fs.readFileSync(f, "utf8")).rows) {
    if (r.name !== name || !r.a) continue;
    if (`${r.a}` !== at && `${r.b}` !== at) continue;
    console.log(d, r.kind, r.same, r.ends, r.len, JSON.stringify(r.setR), r.crowded ? "CROWDED" : "", `${r.a}|${r.b}`);
  }
}
