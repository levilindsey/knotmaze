// K1456 S27: the start-up before the compile worker has its sources, from cold27's JSONs: when the page's first
// WebGL program linked (Pixi's, so the context exists), when gf made the worker and posted the sources (wk.srcAt),
// and the gap between them: what "sending the worker its sources earlier" (S24's untested idea) could gain at most.
//   node src27.mjs <out dir> [kind regex, default ^(m|b|s)$]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [, , dir, kre = "^(m|b|s)$"] = process.argv;
const re = new RegExp(kre);
const by = new Map();
for (const f of readdirSync(dir).filter((x) => /^\w+?_\w+_r\d+\.json$/.test(x))) {
  const [link, kind] = f.replace(/\.json$/, "").split("_");
  if (!re.test(kind)) continue;
  const j = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const gl0 = Math.min(...(j.k?.links ?? []).map((l) => l.t));
  const src = j.k?.wk?.srcAt ?? -1;
  if (!(src > 0) || !Number.isFinite(gl0)) continue;
  const k = `${link} ${kind}`;
  if (!by.has(k)) by.set(k, []);
  by.get(k).push({ gl0, src, gap: src - gl0 });
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const c = (a) => `${(med(a) / 1000).toFixed(2)} [${(Math.min(...a) / 1000).toFixed(2)}-${(Math.max(...a) / 1000).toFixed(2)}]`;
console.log("link kind | n | first GL link s | sources posted s | gap s (the most an earlier post could gain)");
for (const [k, v] of [...by.entries()].sort()) console.log(`${k} | ${v.length} | ${c(v.map((x) => x.gl0))} | ${c(v.map((x) => x.src))} | ${c(v.map((x) => x.gap))}`);
