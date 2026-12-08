// K1709 s3b: a Node --import preload that lists the emergent rows given cover (through the __s3row S3HOOK in
// updatePassCover; it never switches one off). On exit it prints the ROWLOG_TOP (12) rows by substep count, keyed
// by chain:ctrl (ctrl rounded), with the sim-time span they were covered in. Env ROWLOG_UNTIL=<sim s> counts only
// before that time (e.g. a load's first sleep).
const rows = new Map();
const until = process.env.ROWLOG_UNTIL ? +process.env.ROWLOG_UNTIL : Infinity;
// Env ROWLOG_AT=<sim s>: once, at the first row after that time, print each registered crossing on either of that
// row's chains (pass chain:ctrl, clamp lag, intersected) - which crossing the row is near.
const at = process.env.ROWLOG_AT ? +process.env.ROWLOG_AT : Infinity;
let printed = false;
globalThis.__s3row = (ca, ka, cb, kb, t, ps) => {
  if (t > until) return false;
  if (!printed && t >= at && ps !== undefined) {
    printed = true;
    process.stdout.write(`ROWAT t ${t.toFixed(2)} row c${ca}:${ka.toFixed(2)} x c${cb}:${kb.toFixed(2)}\n`);
    ps.crossings.forEach((X, c) => {
      const o = X.over, u = X.under;
      if (![ca, cb].includes(o.chain) && ![ca, cb].includes(u.chain)) return;
      process.stdout.write(`ROWAT X${c} o c${o.chain}:${o.ctrl.toFixed(2)} lag ${(o.clampLag ?? 0).toFixed(2)} u c${u.chain}:${u.ctrl.toFixed(2)} lag ${(u.clampLag ?? 0).toFixed(2)} int ${o.intersected ?? u.intersected}\n`);
    });
  }
  const a = `c${ca}:${Math.round(ka)}`, b = `c${cb}:${Math.round(kb)}`;
  const k = a < b ? `${a} x ${b}` : `${b} x ${a}`;
  const r = rows.get(k);
  if (r === undefined) rows.set(k, { n: 1, t0: t, t1: t });
  else { r.n++; r.t1 = t; }
  return false;
};
process.on("exit", () => {
  const top = [...rows.entries()].sort((x, y) => y[1].n - x[1].n).slice(0, +(process.env.ROWLOG_TOP ?? 12));
  process.stdout.write(`ROWLOG rows ${rows.size}\n`);
  for (const [k, r] of top) process.stdout.write(`ROWLOG ${k} n ${r.n} t ${r.t0.toFixed(2)}-${r.t1.toFixed(2)}\n`);
});
