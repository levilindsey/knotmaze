// temp debug patch of tables.ts (reverted with git checkout right after use)
import { readFileSync, writeFileSync } from "node:fs";
const f = process.argv[2];
let s = readFileSync(f, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n");
const DBG = `const __G = +((globalThis as any).process?.env?.GF_DBGG ?? -9); const __d = (...a: unknown[]) => { if (g === __G) console.log("DBG", ...a); };`;
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error("not unique: " + a.slice(0, 60)); s = s.replace(a, b); };
rep("const g = jGroup[ji]; const ne = J.arms.length; const styles = J.corners ?? [];", "const g = jGroup[ji]; const ne = J.arms.length; const styles = J.corners ?? []; " + DBG);
rep("      if (!(A.L > 1e-9 && B.L > 1e-9)) continue;\n      const t2 = Math.tan(th / 2);",
  "      __d(`pair i ${i} far ${far} pass ${pass} th ${(th*180/Math.PI).toFixed(1)} A c${xa.chain} ${xa.kind} s${xa.s?.toFixed?.(2)} L ${A.L.toFixed(3)} Lcut ${A0.Lcut?.toFixed?.(3)} B c${xb.chain} ${xb.kind} s${xb.s?.toFixed?.(2)} L ${B.L.toFixed(3)} Lcut ${B0.Lcut?.toFixed?.(3)} st ${st}`);\n      if (!(A.L > 1e-9 && B.L > 1e-9)) continue;\n      const t2 = Math.tan(th / 2);");
rep("      const vsol = solveV(J, A, B, PCa.p, PCb.p, th);\n      if (!vsol) continue;", "      const vsol = solveV(J, A, B, PCa.p, PCb.p, th);\n      __d(`  vsol ${vsol ? 'ok' : 'none'}`);\n      if (!vsol) continue;");
rep("      if (!(dVa > tolV && dVa < A.L - tolV && dVb > tolV && dVb < B.L - tolV)) continue;", "      __d(`  dVa ${dVa.toFixed(3)}/${A.L.toFixed(3)} dVb ${dVb.toFixed(3)}/${B.L.toFixed(3)}`);\n      if (!(dVa > tolV && dVa < A.L - tolV && dVb > tolV && dVb < B.L - tolV)) continue;");
rep("        if (!(crA * sgn > 0 && crB * sgn < 0)) continue;", "        __d(`  chord ${crA * sgn > 0 && crB * sgn < 0}`);\n        if (!(crA * sgn > 0 && crB * sgn < 0)) continue;");
rep("      const c0 = got[0]; const c1 = got[1];", "      const c0 = got[0]; const c1 = got[1]; __d(`  end c0 r ${c0?.r?.toFixed?.(4)} c1 r ${c1?.r?.toFixed?.(4)} th ${c1?.theta?.toFixed?.(3)} kOk ${kOk(c1)}`);");
writeFileSync(f, crlf ? s.replace(/\n/g, "\r\n") : s);
console.log("patched");
