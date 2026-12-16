// K1805 s11d (scal11d.mjs): prototype of the WGSL post-pass that turns small fixed arrays (module `var<private>` and
// function `var` arrays of scalars / vectors) into one variable per element: a read `A[i]` becomes a select chain,
// a write `A[i] = v;` one select per element. Same values as Dawn's robustness clamp (min(u32(i), N - 1)): an index
// out of range reads and writes the last element. No dynamic indexing reaches DXC, so the arrays stay registers.
export function scalarize(wgsl, maxN = 16) {
  const lines = wgsl.split("\n");
  const fnRanges = [];
  { let depth = 0, cur = null;
    for (let i = 0; i < lines.length; i++) {
      if (depth === 0 && /^(?:@\w+(?:\([^)]*\))?\s*)*fn \w+\(/.test(lines[i])) cur = { start: i };
      for (const ch of lines[i]) { if (ch === "{") depth++; else if (ch === "}") depth--; }
      if (cur && depth === 0) { cur.end = i; fnRanges.push(cur); cur = null; }
    } }
  const elemOk = (t) => /^(f32|i32|u32|bool|vec[234]<(f32|i32|u32|bool)>)$/.test(t);
  const out = [...lines];
  const plan = []; // {name, t, n, from, to, decl}
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^var<private> (\w+): array<(.+), (\d+)>;$/);
    if (m && elemOk(m[2]) && +m[3] <= maxN) plan.push({ name: m[1], t: m[2], n: +m[3], from: 0, to: lines.length - 1, decl: i, priv: true });
  }
  for (const r of fnRanges) for (let i = r.start; i <= r.end; i++) {
    const m = lines[i].match(/^(\s+)var (\w+): array<(.+), (\d+)>;$/);
    if (m && elemOk(m[3]) && +m[4] <= maxN) plan.push({ name: m[2], t: m[3], n: +m[4], from: r.start, to: r.end, decl: i, ind: m[1] });
  }
  if (plan.some((p) => /gfA_/.test(wgsl))) throw new Error("scalarize: gfA_ already in use");
  let reads = 0, writes = 0;
  for (const p of plan) {
    const el = (k) => `gfA_${p.name}_${k}`;
    const chain = (ix) => { let r = el(p.n - 1); for (let k = p.n - 2; k >= 0; k--) r = `select(${r}, ${el(k)}, (${ix}) == ${k})`; return r; };
    out[p.decl] = p.priv ? Array.from({ length: p.n }, (_, k) => `var<private> ${el(k)}: ${p.t};`).join("\n")
      : Array.from({ length: p.n }, (_, k) => `${p.ind}var ${el(k)}: ${p.t};`).join("\n");
    const wre = new RegExp(`^(\\s*)${p.name}\\[([^\\[\\]]+)\\] = (.+);$`);
    const rre = new RegExp(`\\b${p.name}\\[([^\\[\\]]+)\\]`, "g");
    for (let i = p.from; i <= p.to; i++) {
      if (i === p.decl) continue;
      let l = out[i];
      const w = l.match(wre);
      if (w) {
        const val = w[3].replace(rre, (_, ix) => (reads++, chain(ix)));
        const s = [`${w[1]}{`, `${w[1]}    let gfI = ${w[2]};`, `${w[1]}    let gfV = ${val};`];
        for (let k = 0; k < p.n - 1; k++) s.push(`${w[1]}    ${el(k)} = select(${el(k)}, gfV, gfI == ${k});`);
        s.push(`${w[1]}    ${el(p.n - 1)} = select(${el(p.n - 1)}, gfV, u32(gfI) >= ${p.n - 1}u);`, `${w[1]}}`);
        out[i] = s.join("\n");
        writes++;
        continue;
      }
      l = l.replace(rre, (_, ix) => (reads++, chain(ix)));
      if (new RegExp(`\\b${p.name}\\b`).test(l)) throw new Error(`scalarize: unhandled use of ${p.name}: ${l.trim()}`);
      out[i] = l;
    }
  }
  return { wgsl: out.join("\n"), arrays: plan.length, reads, writes };
}
