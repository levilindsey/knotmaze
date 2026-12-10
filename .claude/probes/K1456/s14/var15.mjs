// K1456 S14: construct-level HLSL rewrites (ANGLE output) for FXC experiments.  node var15.mjs <in.hlsl> <out.hlsl> <mode,...>
//   oaflag: outsideArms' return inside its loop -> a flag and a break; entflag: entry()'s likewise;
//   noclamp: ANGLE's dynamic-index clamp int_ctor(clamp(float_ctor_int(x), 0.0, N)) -> x (not reachable from GLSL; a cost probe)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp, modes] = process.argv; const M = new Set(modes.split(","));
let t = readFileSync(inp, "utf8"); const notes = [];
const fnBody = (name) => {
  const i = t.search(new RegExp(`^\\w+ ${name}\\(`, "m")); if (i < 0) return null;
  const s = t.indexOf("{", i); let d = 0, j = s;
  for (; j < t.length; j++) { if (t[j] === "{") d++; else if (t[j] === "}") { d--; if (d === 0) break; } }
  return [s, j + 1];
};
const edit = (name, f) => { const r = fnBody(name); if (!r) { notes.push(`${name}: MISSING`); return; } const b = t.slice(r[0], r[1]); const nb = f(b); notes.push(`${name}: ${nb === b ? "UNCHANGED" : "ok"}`); t = t.slice(0, r[0]) + nb + t.slice(r[1]); };
if (M.has("oaflag")) edit("f_outsideArms_int_int", (b) => b.replace("{\n", "{\nbool _tres_oa = true;\n").replace("return false;", "{ _tres_oa = false; break; }").replace(/return true;\s*\}$/, "return _tres_oa;\n}"));
if (M.has("entflag")) edit("f_entry_int", (b) => {
  const m = /if \(\((_tsid_\d+\[[^\n]*\] == _tid_\d+)\)\)\n\{\nreturn (_ti_\d+);\n\}/.exec(b); if (!m) return b;
  return b.replace("{\n", "{\nint _tr_en = -1;\n").replace(m[0], `if ((${m[1]}))\n{\n_tr_en = ${m[2]}; break;\n}`).replace(/\}\n\}\nint (_ti_\d+) = /, (s, v) => `}\n}\nif (_tr_en >= 0) return _tr_en;\nint ${v} = `);
});
if (M.has("noclamp")) {
  const key = "int_ctor(clamp(float_ctor_int("; let out = "", i = 0, n = 0;
  for (;;) {
    const k = t.indexOf(key, i); if (k < 0) { out += t.slice(i); break; }
    out += t.slice(i, k); let j = k + key.length, d = 1; for (; j < t.length && d > 0; j++) { if (t[j] === "(") d++; else if (t[j] === ")") d--; }
    const x = t.slice(k + key.length, j - 1); const m = /^, 0\.0, [\d.]+\)\)/.exec(t.slice(j));
    if (!m) { out += t.slice(k, j); i = j; continue; }
    out += `(${x})`; i = j + m[0].length; n++;
  }
  t = out; notes.push(`noclamp: ${n}`);
}
writeFileSync(outp, t); console.log(`${outp.split(/[\\/]/).pop()}: ${notes.join("; ")}`);
