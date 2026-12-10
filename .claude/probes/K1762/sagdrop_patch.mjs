// temp debug patch of tables.ts (reverted with git checkout right after use): every retry corner the sag gate drops
import { readFileSync, writeFileSync } from "node:fs";
const f = process.argv[2];
let s = readFileSync(f, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n");
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error("not unique: " + a.slice(0, 60)); s = s.replace(a, b); };
rep("      const c0 = got[0]; const c1 = got[1];", "      const c0 = got[0]; const c1 = got[1]; if (c1 && !kOk(c1) && c1.r >= GF_KRMIN * h && c1.r <= GF_KRMAX * h) console.log(`SAGDROP g ${g} c${xa.chain}/${xb.chain} r ${(c1.r / h).toFixed(3)}h th ${(th * 180 / Math.PI).toFixed(1)} sag ${(c1.r * (1 / Math.sin(th / 2) - 1) / h).toFixed(3)}h c0 ${c0 ? (c0.r / h).toFixed(3) : 'none'} cx ${c1.cx} cy ${c1.cy}`);");
writeFileSync(f, crlf ? s.replace(/\n/g, "\r\n") : s);
console.log("patched");
