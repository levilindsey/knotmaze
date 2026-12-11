// K1740 round 2: one line per row of out/rows.jsonl whose tag starts with a prefix (load and drag rows), then the
// median and range per group (load: link + cold/warm; drag: all).   node table.mjs <tagPrefix> [--since <ISO>]
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const [pre, , since] = process.argv.slice(2);
const rows = readFileSync(join(process.env.K1740_OUT || join(here, "out"), "rows.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l))
  .filter((r) => r.tag && r.tag.startsWith(pre) && (!since || r.at >= since));
const s = (v) => (v == null || v < 0 ? null : +(v / 1000).toFixed(2));
const med = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? `${b[Math.floor((b.length - 1) / 2)]}${b.length % 2 ? "" : "/" + b[b.length / 2]} (${b[0]}-${b[b.length - 1]}, n=${b.length})` : "-"; };
const groups = new Map();
for (const r of rows) {
  if (r.mode === "load") {
    const K = r.k; const lt = K.lt[0];
    const o = { pass1: s(K.pass1), shown: s(K.shown), lastReady: s(r.lastReady), ltTop: lt ? lt[1] : 0, ltAt: lt ? s(lt[0]) : null, gw0: K.gw[0] ? `${K.gw[0][2]} ${K.gw[0][3]} ${K.gw[0][1]}ms@${s(K.gw[0][0])}` : "-",
      mid: K.gapMid.max, midN: K.gapMid.over100, after: K.gapAfter.max, afterN: K.gapAfter.over100, afterS: s(K.end - Math.max(K.pass1, K.shown)), th: r.thermal?.status, pres: s(K.cl.presentedAt), rvOff: s(K.rvOff), gapRv: K.gapRv };
    console.log(`${r.tag} ${r.link.slice(0, 7)}${r.nonce ? " cold" : ""}: pass1 ${o.pass1} shown ${o.shown} lastReady ${o.lastReady} | LT max ${o.ltTop}ms@${o.ltAt} | GL max ${o.gw0} | gap pass1-shown ${o.mid}ms (${o.midN} >100) | after ${o.after}ms (${o.afterN} >100) over ${o.afterS}s | presented ${o.pres} rv off ${o.rvOff ?? "-"}${o.gapRv ? ` (from 2 s before: max ${o.gapRv.max}ms@${s(o.gapRv.at)}, ${o.gapRv.over100} >100)` : ""} | th ${o.th}${r.capped ? " CAPPED" : ""}${r.stillPending ? " PENDING" : ""}`);
    const key = `${r.link.slice(0, 7)}${r.nonce ? " cold" : " warm"}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o);
  } else if (r.mode === "drag") {
    console.log(`${r.tag} drag grab ${r.grabbed}: sim/wall ${r.simPerWall} appFps ${r.appFps} frame p50 ${r.frame.p50} p90 ${r.frame.p90} main ${r.mainMsPerFrame} ms/f builds/s ${r.installsPerS} th ${r.thermal?.status}`);
    if (!groups.has("drag")) groups.set("drag", []); groups.get("drag").push({ simWall: r.simPerWall, fps: r.appFps, main: r.mainMsPerFrame, builds: r.installsPerS });
  }
}
for (const [k, a] of groups) {
  if (k === "drag") console.log(`== drag: sim/wall ${med(a.map((o) => o.simWall))} fps ${med(a.map((o) => o.fps))} main ms/f ${med(a.map((o) => o.main))} builds/s ${med(a.map((o) => o.builds))}`);
  else console.log(`== ${k}: pass1 ${med(a.map((o) => o.pass1))} shown ${med(a.map((o) => o.shown))} lastReady ${med(a.map((o) => o.lastReady))} LTmax ${med(a.map((o) => o.ltTop))} gapMid ${med(a.map((o) => o.mid))} gapAfter ${med(a.map((o) => o.after))}`);
}
