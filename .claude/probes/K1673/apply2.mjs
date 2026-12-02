// K1673 s1: apply a second-cut candidate (make2.mjs's v1 / v3 / v13) to the worktree's gf_look.ts.
//   node apply2.mjs <v1|v3|v13> [--dry]
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const which = process.argv[2];
if (!["v1", "v3", "v13"].includes(which)) throw new Error("usage: apply2.mjs <v1|v3|v13> [--dry]");
const file = join(here, "..", "..", "..", "src", "render", "gpu_field", "gf_look.ts");
const raw = readFileSync(file, "utf8");
const crlf = raw.includes("\r\n");
let s = crlf ? raw.replace(/\r\n/g, "\n") : raw;
const rep = (a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error("anchor not unique: " + a.slice(0, 80)); s = s.slice(0, i) + b + s.slice(i + a.length); };
// The candidate texts are make2.mjs's (read from its source so the two never drift).
const m2 = readFileSync(join(here, "make2.mjs"), "utf8");
const V1_A = "  for (int i = -40; i <= 40; i++) {\n    if (i < -n) continue;\n    if (i > n) break;\n";
const V1_B = "  for (int i = -n; i <= n; i++) {\n";
const V3_B = m2.slice(m2.indexOf("const V3_B = `") + 14, m2.indexOf("`;\nconst v3 ="));
if (which !== "v1") {
  const a = s.indexOf("  if (uGwLive > 0.5 && wm > -pxw && g < 0.999) {\n    if (sl.x >= 0.0) {\n      int cO");
  const b = s.indexOf("  return vec2(g, gA);\n}", a);
  if (a < 0 || b < 0) throw new Error("lkGap tail not found");
  s = s.slice(0, a) + V3_B + s.slice(b);
}
if (which !== "v3") rep(V1_A, V1_B);
if (process.argv.includes("--dry")) { console.log("ok", which, s.length - raw.length); process.exit(0); }
writeFileSync(file, crlf ? s.replace(/\n/g, "\r\n") : s);
console.log("applied", which);
