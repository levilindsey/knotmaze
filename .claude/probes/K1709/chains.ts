// K1709 s2b: chain rest totals of a built query, in floors (sameChainRest after one frame).
//   node scripts/run_node.mjs .claude/probes/K1709/chains.ts <query> [chain,chain,...]
// Prints the histogram of chain totals in floors, then a line per listed chain (or every chain under
// 12 floors): id, open, slots, total rest, floors, the gated-class pairs (rest between near ends < floor).
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, list] = process.argv;
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
host.frame(0.04, tuning, performance.now(), true, 0);
const top = ps.topology; const chains = ps.chains as number[][]; const cum = ps.chainRestCum as Float64Array[];
const brk = ps.chainBreakAfter as ArrayLike<number>;
const scr = top.sameChainRest as number;
const pick = list ? new Set(list.split(",").map(Number)) : null;
const hist = new Map<number, number>();
const rows: string[] = [];
chains.forEach((ch, c) => {
  const L = ch.length, open = brk[c] >= 0 && brk[c] < L - 1 ? "mid" : brk[c] >= 0 ? "o" : "c";
  const total = brk[c] >= 0 ? cum[c][L - 1] : cum[c][L];
  const fl = total / scr;
  const b = Math.min(20, Math.floor(fl)); hist.set(b, (hist.get(b) ?? 0) + 1);
  if (pick ? !pick.has(c) : fl >= 12) return;
  const pairs: string[] = [];
  for (let a = 0; a + 3 < L; a++) for (let d = 3; a + d < L; d++) {
    const r = cum[c][a + d] - cum[c][a + 1];
    if (r >= scr) break;
    pairs.push(`${a}-${a + d}:${r.toFixed(2)}`);
  }
  const jn = ps.junctionOf as Int32Array | undefined; const ends = jn ? `${jn[ch[0]]}/${jn[ch[L - 1]]}` : "-";
  rows.push(`c${c}${open} jn ${ends} L${L} total ${total.toFixed(2)} floors ${fl.toFixed(2)} gated ${pairs.length} [${pairs.slice(0, 8).join(" ")}]`);
});
console.log(JSON.stringify({ query, scr: +scr.toFixed(4), chains: chains.length, hist: [...hist.entries()].sort((x, y) => x[0] - y[0]) }));
for (const r of rows) console.log(r);
