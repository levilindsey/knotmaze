import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { RIPPLE_DECL, RIPPLE_SUM } from "../../../../src/render/ripple_glsl";
const pick = (src: string) => { const m = /const FRAG = `([\s\S]*?)`;/.exec(src); if (!m) throw new Error("no FRAG"); return m[1].replace(/\r\n/g, "\n"); };
const oldT = pick(execSync("git show HEAD:src/render/pluck_ripple.ts", { encoding: "utf8" })).replaceAll("${RIPPLE_MAX}", "8").replaceAll("${REACH_BANDS.toFixed(1)}", "3.0");
const newT = pick(readFileSync("src/render/pluck_ripple.ts", "utf8")).replace("${RIPPLE_DECL}", RIPPLE_DECL).replace("${RIPPLE_SUM}", RIPPLE_SUM);
console.log("old len", oldT.length, "new len", newT.length, "identical", oldT === newT, "leftover ${", /\$\{/.test(oldT), /\$\{/.test(newT));
