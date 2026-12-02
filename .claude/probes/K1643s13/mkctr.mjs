// K1643 s13: a counting copy of src/render/gpu_field/gf_look.ts at ctr/gf_look_ctr.ts (imports re-pointed at src/),
// so bench.ts (WSRC=...) can count the gap window's work without touching src. Every patch must match once.
//   node .claude/probes/K1643s13/mkctr.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
let s = readFileSync(join(root, "src/render/gpu_field/gf_look.ts"), "utf8").replace(/\r\n/g, "\n");
s = s.replace(/from "\.\.\/\.\.\//g, 'from "../../../../src/').replace(/from "\.\.\//g, 'from "../../../../src/render/').replace(/from "\.\//g, 'from "../../../../src/render/gpu_field/');
const P = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`patch matched ${n}x: ${a.slice(0, 80)}`); s = s.replace(a, b); };
s = `export const C: Record<string, number> = {};\nconst inc = (k: string, n = 1): void => { C[k] = (C[k] ?? 0) + n; };\n` + s;
if (!process.env.TONLY) {
// gapPointAt calls and whether the closed wrap's input lies in (-T, T) or [T, 2T)
P("const a = S.closed ? ((arc % S.total) + S.total) % S.total",
  "inc('gpa'); if (S.closed) inc(arc > -S.total && arc < S.total ? 'gpaIn' : arc >= S.total && arc < 2 * S.total ? 'gpaHi' : 'gpaOut');\n  const a = S.closed ? ((arc % S.total) + S.total) % S.total");
P("const nO = Math.max(2, Math.round((oNeg + oPos) / stepO) + 1);", "const nO = Math.max(2, Math.round((oNeg + oPos) / stepO) + 1); inc('gw'); inc('nO', nO);");
// s13 lever counters (the lazy dAt): calls, lazy returns, scans, chunk tests/scans, recomputes, steps, clean, sinAt
P("    gapPointAt(su, arcU, pt);\n    let lx = 0", "    inc('dAt'); if (wL || wR) inc('dAtB');\n    gapPointAt(su, arcU, pt);\n    let lx = 0");
P("lR))) return false;", "lR))) { inc('lazy'); return false; }");
P("    let bd = Infinity, bi = 0, bl = Infinity, br = Infinity, blI = -1, brI = -1;\n", "    let bd = Infinity, bi = 0, bl = Infinity, br = Infinity, blI = -1, brI = -1;\n    inc('scan'); if (wC) inc('scanC'); if (wL || wR) inc('scanB');\n");
P("      if (c < 0 || c >= nChunk) continue;\n", "      if (c < 0 || c >= nChunk) continue;\n      inc('ct');\n");
P("      if (!needC && !needL && !needR) continue;\n", "      if (!needC && !needL && !needR) continue;\n      inc('cs'); if (needC) inc('csC'); if (needL || needR) inc('csB');\n");
P("          dAt(uC + dir * prevS, true, wL, wR, false, 0, 0, 0);", "          inc('recomp'); dAt(uC + dir * prevS, true, wL, wR, false, 0, 0, 0);");
P("      const sc = Math.min(s, cap);\n      const wL", "      const sc = Math.min(s, cap); inc('step');\n      const wL");
P("          if (dAt(uC + dir * Math.min(s, cap), false", "          inc('clean'); if (dAt(uC + dir * Math.min(s, cap), false");
P("  const sinAt = (arcU: number, bi: number): number => {\n", "  const sinAt = (arcU: number, bi: number): number => {\n    inc('sin');\n");
P("          const d2 = (s: number): number => {\n", "          inc('desc');\n          const d2 = (s: number): number => {\n            inc('d2');\n");
P("      if (su.closed) {\n        // offOf(k) inline", "      inc('tmp', su.count);\n      if (su.closed) {\n        // offOf(k) inline");
}
// s13 timers: per crossing, the pre-window part, gapWindow, flags + tmp loop, the descent + ent.o writes; the crossing loop
P("      const { x, su, so, uC, oC } = e;\n", "      const { x, su, so, uC, oC } = e; const tA = performance.now();\n");
P("      const gw = gapWindow(", "      inc('tPre', performance.now() - tA); const tG0 = performance.now();\n      const gw = gapWindow(");
P("perB ? bRoom : undefined, pairB);\n", "perB ? bRoom : undefined, pairB); inc('tGw', performance.now() - tG0); const tT0 = performance.now();\n");
P("      let ro = GAP_OVER_RANGE;\n", "      inc('tTmp', performance.now() - tT0); const tD0 = performance.now();\n      let ro = GAP_OVER_RANGE;\n");
{ const a = "      for (let i = 0; i < ks.length; i++) {\n        const k = ks[i];\n        ent.o[3 * k]"; P(a, "      inc('tDesc', performance.now() - tD0);\n" + a); }
{ const i = s.indexOf("    for (const e of cents) {\n      if (!e) continue;\n      const { x, su"); if (i < 0) throw new Error("no loop"); s = s.slice(0, i) + "    inc('tSetup', performance.now() - t0); const tL0 = performance.now();\n" + s.slice(i); }
{ const a = "      inc('tDesc', performance.now() - tD0);\n"; const i = s.indexOf(a); const j = s.indexOf("    this.ms = performance.now() - t0;\n", i); s = s.slice(0, j) + "    inc('tVal', performance.now() - t0);\n" + s.slice(j); }
mkdirSync(join(here, "ctr"), { recursive: true });
writeFileSync(join(here, process.env.TONLY ? "ctr/gf_look_tim.ts" : "ctr/gf_look_ctr.ts"), s);
console.log("wrote ctr/gf_look_ctr.ts");
