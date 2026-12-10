import { readFileSync } from "node:fs";
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  const S = j.summary ?? j;
  console.log("== " + f.split(/[\\/]/).slice(-2)[0] + " keys: " + Object.keys(j).join(","));
  for (const [k, v] of Object.entries(S)) { const s = typeof v === "object" ? JSON.stringify(v) : String(v); console.log("  " + k + ": " + s.slice(0, 150)); }
}
