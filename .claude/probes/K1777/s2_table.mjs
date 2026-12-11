// K1777 s2: one line per K1740 load row (env K1740_OUT or argv[3] = the rows folder), for tags starting with argv[2]:
// first pass, loader gone, last program ready, the longest rAF gap after the first pass (and where), the longest GL call
// (ms, call, what: "pr<v+f>" = a program by its shaders' source lengths; pr2052+1629 is Pixi's batch program), the
// longest Long Animation Frame that ran no script (its blocking ms: 0 = the main thread was free while no frame came),
// gf's compile log (each pass program: set kind issued->done), thermal status. Seconds from navigation.
//   node s2_table.mjs <tagPrefix> [rowsDir]
import { readFileSync } from "node:fs";
import { join } from "node:path";
const [pre, dir] = process.argv.slice(2);
const rows = readFileSync(join(dir || process.env.K1740_OUT, "rows.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l))
  .filter((r) => r.mode === "load" && r.tag?.startsWith(pre));
const s = (v) => (v == null || v < 0 ? "-" : (v / 1000).toFixed(2));
for (const r of rows) {
  const k = r.k; const g = [k.gapMid, k.gapAfter].filter(Boolean).sort((a, b) => b.max - a.max)[0];
  const gl = k.gw[0]; const quiet = (k.loaf || []).filter((x) => !x[3]?.length).sort((a, b) => b[1] - a[1])[0];
  const pass = k.cl.pass.map((e) => `${e[1]} ${s(e[3])}->${s(e[4])}`).join(", ");
  console.log(`${r.tag.padEnd(9)} ${r.nonce ? "cold" : "warm"} ${r.link.slice(0, 8).padEnd(8)} pass1 ${s(k.pass1)} shown ${s(k.shown)} lastReady ${s(r.lastReady)}` +
    ` | gap ${g ? `${g.max}ms@${s(g.at)}` : "-"} | GL ${gl ? `${gl[1]}ms ${gl[2]} ${gl[3]}@${s(gl[0])}` : "-"} | quietLoAF ${quiet ? `${quiet[1]}ms@${s(quiet[0])} blk ${quiet[2]}` : "-"}` +
    ` | ${pass} | th ${r.thermal?.status ?? "?"}${r.stillPending ? " PENDING" : ""}${r.capped ? " CAPPED" : ""}`);
}
