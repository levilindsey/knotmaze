// K1456 S1f: one markdown row per visit from visits.mjs's jsonl files.
//   node s1f_table.mjs <file.jsonl> ...
import { readFileSync } from "node:fs";
import { basename } from "node:path";
const mb = (b) => (b / 1048576).toFixed(2);
console.log("| run | visit | first gf pass s | load s | worker | GPUCache MB / files / largest MB | GrShaderCache MB | other caches |");
console.log("|---|---|---|---|---|---|---|---|");
for (const f of process.argv.slice(2)) {
  for (const line of readFileSync(f, "utf8").split("\n").filter(Boolean)) {
    const r = JSON.parse(line);
    const c = r.caches ?? {};
    const gpu = c["Default/GPUCache"] ?? c["GPUCache"];
    const gr = c["GrShaderCache"];
    const other = Object.entries(c).filter(([k]) => k !== "Default/GPUCache" && k !== "GPUCache" && k !== "GrShaderCache").map(([k, v]) => `${k} ${mb(v.bytes)}`).join(", ");
    console.log(`| ${basename(f, ".jsonl")}${r.extra?.length ? " " + r.extra.join(" ") : ""} | ${r.visit} | ${r.passS ?? "ERR"} | ${r.loadS ?? "-"} | ${r.gf?.compileWorker ?? "-"} | ${gpu ? `${mb(gpu.bytes)} / ${gpu.files} / ${mb(gpu.max)}` : "-"} | ${gr ? mb(gr.bytes) : "-"} | ${other} |`);
  }
}
