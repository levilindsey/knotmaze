// K1762 s2: summarize hold2.ps1's FXC batch (fxcbatch.ps1 JSON lines). The list is r1 + r2 + r1 + r2 dealt
// round-robin to 6 lanes (r1 = m_c n_c m_a n_a m_b n_b, r2 swapped per pair), so lane L's 1st and 3rd compiles are
// m when L is even, n when odd; its 2nd and 4th the other. Prints per program and build: ms (median), bytes, slots,
// asm lines, and n against m.
//   node fxcsum.mjs <fxc.log>
import { readFileSync } from "node:fs";
const rows = readFileSync(process.argv[2], "utf8").split(/\r?\n/).filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
const seen = new Map(); const by = new Map();
for (const r of rows) {
  const k = seen.get(r.lane) ?? 0; seen.set(r.lane, k + 1);
  const tag = (r.lane % 2 === 0) === (k % 2 === 0) ? "m" : "n";
  const key = `${r.hlsl}|${tag}`; by.set(key, [...(by.get(key) ?? []), r]);
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const pct = (a, b) => `${(((b - a) / a) * 100).toFixed(1)}%`;
for (const h of [...new Set(rows.map((r) => r.hlsl))]) {
  const m = by.get(`${h}|m`) ?? [], n = by.get(`${h}|n`) ?? [];
  const f = (rs) => ({ ms: med(rs.map((r) => r.ms)), bytes: rs[0]?.bytes, slots: rs[0]?.slots, asm: rs[0]?.asmLines, err: rs.filter((r) => r.err || r.hr !== "0x00000000").length, varies: new Set(rs.map((r) => r.bytes)).size });
  const a = f(m), b = f(n);
  console.log(`${h}: m ms ${a.ms} bytes ${a.bytes} slots ${a.slots} asm ${a.asm} (n=${m.length}, err ${a.err}, byte variants ${a.varies}) | n ms ${b.ms} (${pct(a.ms, b.ms)}) bytes ${b.bytes} (${pct(a.bytes, b.bytes)}) slots ${b.slots} (${pct(a.slots, b.slots)}) asm ${b.asm} (${pct(a.asm, b.asm)}) (n=${n.length}, err ${b.err}, byte variants ${b.varies})`);
}
