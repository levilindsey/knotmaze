import { readFileSync } from "node:fs";
import { fns } from "../../K1673/flat.mjs";
const [, , inp, ...names] = process.argv;
const src = readFileSync(inp, "utf8");
for (const f of fns(src)) if (names.includes(f.name)) { const s = src.lastIndexOf("\n", f.open) ; const h = src.lastIndexOf("\n", s - 1); console.log(src.slice(src.lastIndexOf("\n", f.open - 1) + 1, f.close + 1)); console.log("----"); }
