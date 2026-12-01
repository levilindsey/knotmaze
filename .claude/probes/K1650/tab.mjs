// K1650 s1: medians and spread of k1650perf.mjs runs, per arm. node tab.mjs <dir> <groupA=prefix,prefix> <groupB=...> ...
// e.g. node tab.mjs out/perf "D master=cDm" "D mine=cDb"   (a group is every <prefix>*.json in <dir>)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const [, , dir, ...groups] = process.argv;
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const med = (a) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const fmt = (a, d = 1) => { const b = a.filter((x) => x != null && Number.isFinite(x)); if (!b.length) return "-"; return `${med(b).toFixed(d)} [${Math.min(...b).toFixed(d)}..${Math.max(...b).toFixed(d)}] n${b.length}`; };
const cols = {
  "pre-switch window": (j) => (j.rest ? (j.rest.preSwitch ? 1 : 0) : null),
  "gf builds/s (rest)": (j) => (j.rest ? (1000 * j.rest.gfRebuilds) / j.rest.wallMs : null),
  "main busy % (rest)": (j) => j.rest?.cdp?.mainBusyPct ?? null,
  "fps (rest)": (j) => j.rest?.fps ?? null,
  "rAF ms p50 (rest)": (j) => j.rest?.rafMs?.p50 ?? null,
  "rAF ms p95 (rest)": (j) => j.rest?.rafMs?.p95 ?? null,
  "app ms/loop frame (rest)": (j) => j.rest?.appCostMsPerFrame ?? null,
  "loop frames/s (rest)": (j) => (j.rest ? (1000 * j.rest.loopFrames) / j.rest.wallMs : null),
  "gf tables ms/s (rest)": (j) => (j.rest?.gf?.tablesMs ? (1000 * j.rest.gf.tablesMs.sum) / j.rest.wallMs : 0),
  "phys ms/s (rest)": (j) => j.rest?.physMsPerS ?? null,
  "substeps/s (rest)": (j) => j.rest?.substepsPerS ?? null,
  "switch-in s": (j) => j.sw?.switchS ?? null,
  "fps first 5 s": (j) => j.sw?.fpsFirst5 ?? null,
  "fps 5 s after switch": (j) => j.sw?.fpsAfterSwitch5 ?? null,
  "gf builds by switch+5.5 s": (j) => j.sw?.rebuilds ?? null,
  "wait frames": (j) => j.sw?.waitFrames ?? null,
  "fallback": (j) => (j.sw?.fallback ? 1 : 0),
};
const rows = [];
for (const g of groups) {
  const [label, pre] = g.split("=");
  const js = files.filter((f) => pre.split(",").some((p) => f.startsWith(p))).map((f) => ({ f, j: JSON.parse(readFileSync(join(dir, f), "utf8")) }));
  rows.push({ label, runs: js.map((x) => x.f.replace(/\.json$/, "")).join(" "), vals: Object.fromEntries(Object.entries(cols).map(([k, fn]) => [k, js.map((x) => { try { return fn(x.j); } catch { return null; } })])) });
}
for (const r of rows) console.log(`${r.label}: ${r.runs}`);
console.log(["metric", ...rows.map((r) => r.label)].join(" | "));
for (const k of Object.keys(cols)) console.log([k, ...rows.map((r) => fmt(r.vals[k], k.startsWith("pre") || k.startsWith("fall") ? 0 : 1))].join(" | "));
