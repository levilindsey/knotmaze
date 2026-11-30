// K1637 s1: build-time features of every junction arm (no settle), joined to arms.mts's settled rows by
// (j, chain, slot, dir). For the arms that reach a crossing: lat1 (lattice distance to the first crossing),
// lat2 (to the second pass beyond it on the same chain, or the next junction/end: `beyond`), the opposite arm's
// lat1 on the same member (host arms), the other thread's lattice distance from the crossing to its nearest
// junction (either way: oJ) and whether the first crossing is a self-crossing / twist (same two chains again
// within 2 edges).
//   node scripts/run_node.mjs .claude/probes/K1637/feat.mts <tag> [mazes]   -> out/<tag>/feat_<maze>.json
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build, MAZES } from "../K1636/common.mts";
import { ParticleSystem } from "../../../src/physics/particle_system";

const HERE = dirname(fileURLToPath(import.meta.url));
const tag = process.argv[2] ?? "base";
const names = process.argv[3] ? process.argv[3].split(",") : Object.keys(MAZES);
const OUT = join(HERE, "out", tag);
mkdirSync(OUT, { recursive: true });
type Pass = { chain: number; ctrl: number };
for (const name of names) {
  const { graph } = build((MAZES as any)[name] ?? name);
  const ps: any = new ParticleSystem(graph);
  const P: Float32Array = ps.positions;
  const chains: number[][] = ps.chains;
  const brk: number[] = ps.chainBreakAfter;
  const slotOf = new Map<number, [number, number]>();
  chains.forEach((ch, c) => ch.forEach((q, s) => slotOf.set(q, [c, s])));
  const juncs = (ps.fusedJunctions as number[][]).map((g, id) => ({ id, members: g.map((m) => slotOf.get(m)!) }));
  const passOn = new Map<number, Map<number, { x: number; other: Pass }>>(); // chain -> slot -> crossing
  (ps.crossings as Array<{ over: Pass; under: Pass }>).forEach((X, xi) => {
    for (const [A, B] of [[X.over, X.under], [X.under, X.over]]) {
      if (!passOn.has(A.chain)) passOn.set(A.chain, new Map());
      passOn.get(A.chain)!.set(Math.round(A.ctrl), { x: xi, other: B });
    }
  });
  const jSlot = new Map<number, Map<number, number>>();
  for (const J of juncs) for (const [c, s] of J.members) { if (!jSlot.has(c)) jSlot.set(c, new Map()); jSlot.get(c)!.set(s, J.id); }
  const seg = (c: number, a: number, b: number): number => { const ch = chains[c]; return Math.hypot(P[ch[b] * 2] - P[ch[a] * 2], P[ch[b] * 2 + 1] - P[ch[a] * 2 + 1]); };
  // walk from slot s in dir d; return the list of events (crossing or junction or end) with lattice distances
  const events = (c: number, s: number, d: number, max: number): Array<{ kind: string; at: number; x?: number; j?: number; slot: number }> => {
    const ch = chains[c]; const n = ch.length; const b = brk[c]; const ev: Array<{ kind: string; at: number; x?: number; j?: number; slot: number }> = [];
    let k = s, arc = 0;
    for (let step = 0; step < n; step++) {
      const segSlot = d > 0 ? k : (k - 1 + n) % n;
      if (b >= 0 && segSlot === b) { ev.push({ kind: "end", at: arc, slot: k }); break; }
      const k2 = (k + d + n) % n; arc += seg(c, k, k2); k = k2;
      const x = passOn.get(c)?.get(k); if (x) ev.push({ kind: "x", at: arc, x: x.x, slot: k });
      const j = jSlot.get(c)?.get(k); if (j !== undefined) { ev.push({ kind: "j", at: arc, j, slot: k }); }
      if (arc > max || ev.length >= 3) break;
    }
    return ev;
  };
  const rows: any[] = [];
  for (const J of juncs) {
    for (const [c, s] of J.members) for (const d of [1, -1]) {
      const n = chains[c].length; const segSlot = d > 0 ? s : (s - 1 + n) % n;
      if (brk[c] >= 0 && segSlot === brk[c]) continue;
      const ev = events(c, s, d, 8);
      const f = ev[0];
      if (!f || f.kind !== "x") { rows.push({ j: J.id, chain: c, slot: s, dir: d, first: f?.kind ?? "none" }); continue; }
      const X = (ps.crossings as Array<{ over: Pass; under: Pass }>)[f.x!];
      const mine = Math.round(X.over.chain === c && Math.round(X.over.ctrl) === f.slot ? X.over.ctrl : X.under.ctrl);
      const oth = X.over.chain === c && Math.round(X.over.ctrl) === f.slot ? X.under : X.over;
      const beyond = ev[1] ? `${ev[1].kind}@${(ev[1].at - f.at).toFixed(2)}` : "none";
      const opp = events(c, s, -d, 8)[0];
      const oc = oth.chain, os = Math.round(oth.ctrl);
      const oa = events(oc, os, 1, 6), ob = events(oc, os, -1, 6);
      const ojA = oa.find((e) => e.kind === "j" || e.kind === "end"), ojB = ob.find((e) => e.kind === "j" || e.kind === "end");
      const oxA = oa.find((e) => e.kind === "x"), oxB = ob.find((e) => e.kind === "x");
      // twist: the next crossing beyond on my chain pairs the same two chains
      let twist = false;
      if (ev[1]?.kind === "x") { const Y = ps.crossings[ev[1].x!]; const ch2 = new Set([Y.over.chain, Y.under.chain]); twist = ch2.has(c) && ch2.has(oc) && ev[1].at - f.at < 3; }
      // bridge lean: unit dir of this arm vs the junction's bridge arm (a terminal member's single arm)
      const dirOf = (cc: number, ss: number, dd: number): [number, number] => { const ch = chains[cc]; const n2 = ch.length; const q = ch[(ss + dd + n2) % n2]; const p0 = ch[ss]; const vx = P[q * 2] - P[p0 * 2], vy = P[q * 2 + 1] - P[p0 * 2 + 1]; const L = Math.hypot(vx, vy) || 1; return [vx / L, vy / L]; };
      const me = dirOf(c, s, d);
      let lean: number | null = null; let bLen: number | null = null;
      for (const [bc, bs] of J.members) { if (bc === c) continue; if (brk[bc] < 0) continue; const nb = chains[bc].length; if (bs !== 0 && bs !== nb - 1) continue; const bd = bs === 0 ? 1 : -1; const v = dirOf(bc, bs, bd); lean = +(me[0] * v[0] + me[1] * v[1]).toFixed(3); let L = 0; for (let k = 0; k < nb - 1; k++) L += seg(bc, k, k + 1); bLen = +L.toFixed(3); }
      // the bridge's far-end junction's host chains (non-terminal members), and whether the crossing's other thread is one
      let farHosts: number[] = []; let bSeg = 0;
      for (const [bc, bs] of J.members) { if (bc === c || brk[bc] < 0) continue; const nb = chains[bc].length; if (bs !== 0 && bs !== nb - 1) continue; bSeg = nb - 1; const far = bs === 0 ? nb - 1 : 0; const fj = jSlot.get(bc)?.get(far); if (fj === undefined) continue; farHosts = juncs[fj].members.filter(([mc, ms]) => mc !== bc).map(([mc]) => mc); }
      const sameHost = farHosts.includes(oc);
      const oDir = dirOf(oc, os, 1); const xAng = +Math.abs(me[0] * oDir[0] + me[1] * oDir[1]).toFixed(3);
      rows.push({
        lean, bLen, xAng, sameHost, bSeg,
        j: J.id, chain: c, slot: s, dir: d, first: "x", x: f.x, lat1: +f.at.toFixed(3), beyond, twist,
        self: oc === c, opp: opp ? `${opp.kind}@${opp.at.toFixed(2)}` : "none",
        oJ: Math.min(ojA && ojA.kind === "j" ? ojA.at : 99, ojB && ojB.kind === "j" ? ojB.at : 99),
        oX: Math.min(oxA?.at ?? 99, oxB?.at ?? 99), mine,
      });
    }
  }
  writeFileSync(join(OUT, `feat_${name.replace(/[^A-Za-z0-9_]/g, "_")}.json`), JSON.stringify(rows));
  // join with settled rows when present
  const sf = join(OUT, `${name}.json`);
  if (existsSync(sf)) {
    const S = JSON.parse(readFileSync(sf, "utf8"));
    const key = (a: any): string => `${a.j}:${a.chain}:${a.slot}:${a.dir}`;
    const fm = new Map(rows.map((r) => [key(r), r]));
    let miss = 0; for (const a of S.arms) { const r = fm.get(key(a)); if (!r) { miss++; continue; } Object.assign(a, { f: r }); }
    writeFileSync(join(OUT, `join_${name}.json`), JSON.stringify(S));
    console.log(`${name} joined ${S.arms.length - miss}/${S.arms.length}`);
  } else console.log(`${name} feat only`);
}
