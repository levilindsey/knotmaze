import { readFileSync, readdirSync } from "node:fs";
const dir = process.argv[2];
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort((a, b) => parseInt(a.split("-")[1]) - parseInt(b.split("-")[1]))) {
  const r = JSON.parse(readFileSync(dir + "/" + f, "utf8")); const K = r.k; if (!K) continue;
  const s = (x) => (x / 1000).toFixed(2);
  const d = K.wk.done.filter((x) => typeof x.idx === "number").slice(0, 4).map((x) => `${x.idx}@${s(x.t)}`).join(" ");
  const big = (K.links ?? []).filter(([, fs]) => fs > 20000).map(([t, fs]) => `${(fs / 1000).toFixed(0)}k@${s(t)}`).join(" ");
  console.log(`${f.padEnd(22)} wk ${s(K.wk.created)} | ${d} | rdy ${K.rdy.slice(0, 5).map(([t, n]) => `${n}@${s(t)}`).join(" ")} | p1 ${s(K.pass1)} | big ${big.slice(0, 140)}`);
}
