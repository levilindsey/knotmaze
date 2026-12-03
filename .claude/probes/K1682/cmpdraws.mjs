// K1682 s1: what differs between two cap.mjs loads: gf's tables (hash per field), gw, stats, then the steady frame's
// draws in order (program, GL state, uniforms, sampled textures' content hashes). Prints only differences.
//   node .claude/probes/K1682/cmpdraws.mjs <dirA> <nameA> <dirB> <nameB> [all]
import { readFileSync } from "node:fs";
import { join } from "node:path";
const [, , dA, nA, dB, nB, all] = process.argv;
const ja = JSON.parse(readFileSync(join(dA, `${nA}.json`), "utf8")), jb = JSON.parse(readFileSync(join(dB, `${nB}.json`), "utf8"));
const da = JSON.parse(readFileSync(join(dA, `${nA}_draws.json`), "utf8")), db = JSON.parse(readFileSync(join(dB, `${nB}_draws.json`), "utf8"));
const S = (v) => JSON.stringify(v);
const cmpObj = (label, a, b) => {
  const keys = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]);
  let n = 0;
  for (const k of keys) if (S(a?.[k]) !== S(b?.[k])) { n++; console.log(`${label}.${k}: ${S(a?.[k])?.slice(0, 300)} | ${S(b?.[k])?.slice(0, 300)}`); }
  return n;
};
console.log(`phys ${ja.hash} ${jb.hash}; view ${ja.view === jb.view ? "same" : "DIFFER"}; samples ${ja.samples} ${jb.samples}; steady ${ja.gf?.steadyHash} ${jb.gf?.steadyHash}`);
cmpObj("tables", ja.gf?.tables, jb.gf?.tables);
cmpObj("gw", ja.gf?.gw, jb.gf?.gw);
cmpObj("stats", ja.gf?.stats, jb.gf?.stats);
cmpObj("pre", ja.pre, jb.pre);
const A = da.list, B = db.list;
console.log(`draws ${A.length} ${B.length}; cbf ${da.cbf} ${db.cbf}; texErr ${da.texErr} ${db.texErr}`);
const progs = new Map();
for (const d of [...A, ...B]) if (d.prog) progs.set(d.prog.key, d.prog.name || `fs${d.prog.fsLen}${d.prog.gf ? " gf" : ""}`);
const n = Math.max(A.length, B.length);
for (let i = 0; i < n; i++) {
  const a = A[i], b = B[i];
  const pa = a?.prog?.key, pb = b?.prog?.key;
  const tag = `#${i} ${progs.get(pa) ?? pa}`;
  if (all) console.log(`${tag} ${a?.kind} ${S(a?.args)} fb ${a?.st?.fb} vp ${S(a?.st?.vp)} sc ${S(a?.st?.sc)} stn ${S(a?.st?.stn)}`);
  if (pa !== pb || a?.kind !== b?.kind || S(a?.args) !== S(b?.args)) { console.log(`${tag}: program/call differs: ${pa} ${a?.kind} ${S(a?.args)} | ${pb} ${b?.kind} ${S(b?.args)}`); continue; }
  const st = { ...a.st, fb: undefined }, stb = { ...b.st, fb: undefined };
  cmpObj(`${tag} st`, st, stb);
  cmpObj(`${tag} u`, a.u, b.u);
  const th = (t) => Object.fromEntries(Object.entries(t ?? {}).map(([k, v]) => [k, v ? `${v.hash}${v.why ? " " + v.why : ""} id${v.id} ${v.w}x${v.h} f${v.ifmt?.toString(16)} rt${v.rt}` : null]));
  cmpObj(`${tag} tex`, th(a.tex), th(b.tex));
  cmpObj(`${tag} tp`, a.tp, b.tp);
  if (S(a.va) !== S(b.va)) console.log(`${tag} va: ${S(a.va)} | ${S(b.va)}`);
  if (S(a.eb) !== S(b.eb)) console.log(`${tag} eb: ${a.eb} | ${b.eb}`);
  if (S(a.pa) !== S(b.pa)) console.log(`${tag} pa (vertices with alpha > 0: [v, vx, vy, px, py, r, g, b, a]): ${a.pa?.length ?? 0} | ${b.pa?.length ?? 0}\n   A ${S(a.pa)?.slice(0, 600)}\n   B ${S(b.pa)?.slice(0, 600)}`);
  if (a.err || b.err) console.log(`${tag} err: ${a.err} | ${b.err}`);
  if (a.box && b.box) { let nd = 0, mx = 0; for (let q = 0; q < a.box.length; q++) { const d = Math.abs(a.box[q] - b.box[q]); if (d) { nd++; mx = Math.max(mx, d); } } console.log(`${tag} box after: ${nd ? nd + ' values differ, max ' + mx : 'same'}`); }
}
