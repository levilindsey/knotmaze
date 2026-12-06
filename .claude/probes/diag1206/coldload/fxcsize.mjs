// diag1206 coldload: each D3DCompile over 0.5 s in a cold.mjs trace, with its HLSL size and the
// shader's name (Pixi's SHADER_NAME, or "gf" for a gf program), to see how FXC's time scales with size.
//   node --max-old-space-size=4096 fxcsize.mjs <name.trace.json>
import { readFileSync } from "node:fs";
const T = JSON.parse(readFileSync(process.argv[2], "utf8"));
const ev = Array.isArray(T) ? T : T.traceEvents;
let ts0 = Infinity; for (const e of ev) if (e.ts > 0 && e.ph !== "M" && e.ts < ts0) ts0 = e.ts;
const rows = [];
for (const e of ev) {
  if (e.name !== "D3DCompile" || e.ph !== "X" || !(e.dur > 5e5)) continue;
  const src = Object.values(e.args ?? {}).find((v) => typeof v === "string" && v.length > 1000) ?? "";
  const nm = (src.match(/SHADER_NAME[^\n]*?([\w-]+)/) ?? [])[1] ?? (/\buOCh\b|_uOCh/.test(src) ? "gf" : "?");
  rows.push([((e.ts - ts0) / 1e6).toFixed(1), (e.dur / 1e6).toFixed(1), (src.length / 1000).toFixed(1), (src.match(/\bfor\s*\(/g) ?? []).length, nm]);
}
console.log("start s | FXC s | HLSL k chars | for | name");
for (const r of rows.sort((a, b) => +a[2] - +b[2])) console.log(r.join(" | "));
