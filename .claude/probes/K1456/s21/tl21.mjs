// K1456 S21 step 2: the page-side timeline of one cold21.mjs load (no trace needed): workers created, the compile
// worker's sources (length per index, first set) and each link it reported, every main-context link (fragment length,
// Pixi SHADER_NAME, context), main-thread status waits >= 5 ms, gf's own queue (compileLog), long tasks summed by
// window, first pass and loader gone.  Times are s from navigation.
//   node tl21.mjs <cold21 out.json> [upToS]
import { readFileSync } from "node:fs";
const R = JSON.parse(readFileSync(process.argv[2], "utf8"));
const K = R.k; const up = +(process.argv[3] ?? 1e9) * 1000;
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
console.log(`pass1 ${s(K.pass1)} shown ${s(K.shown)} lost ${K.lost} gf ${JSON.stringify(R.gf ? { worker: R.gf.worker, warmed: R.gf.warmed, routeAt: R.gf.routeAt, startAt: R.gf.startAt } : null)}`);
console.log(`workers: ${(K.workers ?? []).map((w) => `${w.name}@${s(w.t)}`).join(" ")}`);
const lens = K.wk.lens ?? [];
console.log(`compile worker: created ${s(K.wk.created)} sources@${s(K.wk.srcAt)} n ${K.wk.n} par ${K.wk.par} fpar ${K.wk.fpar} first [${K.wk.first}] order [${K.wk.order0}]`);
console.log(`  lens(k): ${lens.map((l, i) => `${i}:${(l / 1000).toFixed(1)}`).join(" ")}`);
console.log(`  orders later: ${(K.wk.orders ?? []).map((o) => `@${s(o.t)}[${o.order}]`).join(" ")}`);
console.log(`  done: ${K.wk.done.filter((d) => d.t <= up).map((d) => (typeof d.idx === "number" ? `${d.idx}@${s(d.t)}` : d.all ? `ALL@${s(d.t)}` : `?${d.error ?? ""}@${s(d.t)}`)).join(" ")}`);
const links = K.links.filter((l) => l.t <= up);
console.log(`main-context links (${links.length}): ${links.map((l) => `${s(l.t)}:${(l.fs / 1000).toFixed(1)}k${l.name ? ":" + l.name.slice(0, 18) : ""}${l.c !== "canvas" ? ":" + l.c : ""}`).join(" ")}`);
const waits = K.waits.filter((w) => w.t <= up);
console.log(`main waits >= 5 ms (${waits.length}, ${waits.reduce((a, w) => a + w.d, 0)} ms): ${waits.slice(0, 25).map((w) => `${s(w.t)}+${w.d}:${w.what}${w.fs >= 0 ? ":" + (w.fs / 1000).toFixed(1) + "k" : ""}`).join(" ")}`);
const L = R.log ?? {};
console.log(`gf queue: total ${L.total} ready ${L.ready} pending ${L.pending}`);
for (const e of (L.pass ?? []).filter((e) => e.at <= up)) console.log(`  ${e.set}/${e.kind} ${(e.len / 1000).toFixed(1)}k issued ${s(e.at)} done ${s(e.done)} fin ${e.finMs >= 0 ? e.finMs.toFixed(0) : "-"} ms`);
for (const e of (L.comp ?? []).filter((e) => e.done <= up)) console.log(`  composite ${e.prog} done ${s(e.done)} fin ${e.finMs.toFixed(0)} ms`);
const win = (a, b) => K.lt.filter(([t]) => t >= a && t < b).reduce((x, [, d]) => x + d, 0);
const p1 = K.pass1 > 0 ? K.pass1 : 30000;
const edges = [0, 1000, 2000, 4000, 8000, 12000, 16000, 20000, p1];
console.log(`long tasks ms by window: ${edges.slice(1).filter((e, i) => edges[i] < p1).map((e, i) => `${s(edges[i])}-${s(Math.min(e, p1))}:${win(edges[i], Math.min(e, p1))}`).join(" ")} | total<pass1 ${win(0, p1)}`);
if (R.errors?.length) console.log(`errors: ${R.errors.slice(0, 3).join(" | ")}`);
