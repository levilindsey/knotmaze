// K1682 s1: one line per cap.mjs load in <dir> whose name starts with <prefix>: physics hash, view, steady pixel
// hash, px differing from the reference load (first, or REF=<name>) at the steady capture with the box, and the gf
// inputs that name an install (waitFrames, inhRows, rebuilds, threadBuilds, gw table hash). Clusters by steady hash.
//   node .claude/probes/K1682/sum.mjs <dir> <prefix> [refDir refName]
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const [, , dir, prefix, refDir, refName] = process.argv;
const names = readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith(".json") && !f.endsWith("_draws.json")).map((f) => f.slice(0, -5))
  .sort((a, b) => (+(/\d+$/.exec(a)?.[0] ?? 0)) - (+(/\d+$/.exec(b)?.[0] ?? 0)));
const rd = refDir ?? dir, rn = refName ?? names[0];
const ref = readFileSync(join(rd, `${rn}_steady.rgba`));
const W = JSON.parse(readFileSync(join(rd, `${rn}.json`), "utf8")).caps.steady.w;
const diff = (b) => {
  let px = 0, mx = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let i = 0; i < ref.length; i += 4) {
    let d = 0; for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(ref[i + c] - b[i + c]));
    if (d) { px++; mx = Math.max(mx, d); const p = i / 4, x = p % W, y = (p / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  return px ? `${px}px d${mx} box ${x0}-${x1}x${y0}-${y1}` : "0px";
};
const clusters = new Map();
for (const n of names) {
  const j = JSON.parse(readFileSync(join(dir, `${n}.json`), "utf8"));
  const f = join(dir, `${n}_steady.rgba`);
  const d = existsSync(f) ? diff(readFileSync(f)) : "missing";
  const g = j.gf ?? {}; const s = g.stats ?? {};
  const vh = (j.view ?? "").split(",").map((x) => (+x).toFixed(6)).join(",");
  const tabs = Object.entries(g.tables ?? {}).map(([k, v]) => `${k}=${typeof v === "object" ? JSON.stringify(v) : v}`).join(";");
  let th = 2166136261; for (let i = 0; i < tabs.length; i++) { th ^= tabs.charCodeAt(i); th = Math.imul(th, 16777619) >>> 0; }
  const key = g.steadyHash ?? "?";
  if (!clusters.has(key)) clusters.set(key, []);
  clusters.get(key).push(n);
  console.log(`${n}: phys ${j.hash} view ${j.view === JSON.parse(readFileSync(join(rd, `${rn}.json`), "utf8")).view ? "=ref" : vh} steady ${key} ${d} | wf ${s.waitFrames} inh ${JSON.stringify(s.inhRows)} rb ${s.rebuilds} tb ${s.threadBuilds} gwV ${g.gw?.Vtab} gi ${g.gw?.gi} tex ${g.gw?.texels} tabs ${th.toString(16)} busy ${j.busy} samples ${j.samples} fx pre ${j.fx?.preAlive ?? "-"} alive ${j.fx?.alive ?? (j.fx?.none ? 0 : "-")}`);
}
console.log(`clusters: ${[...clusters].map(([k, v]) => `${k} x${v.length}`).join(", ")}`);
