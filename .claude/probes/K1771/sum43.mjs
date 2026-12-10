// K1771: one line per k1643 json (drag10 outputs): build, phase rest/drag: fps, rafBusy, phys ms/s, substeps/s, gf gpu ms, rebuilds/s, script ms/frame
//   node sum43.mjs <file-or-dir>...
import fs from "node:fs"; import path from "node:path";
const files = process.argv.slice(2).flatMap((a) => fs.statSync(a).isDirectory() ? fs.readdirSync(a).filter((f) => /\.json$/.test(f) && !/warm/.test(f)).map((f) => path.join(a, f)) : [a]);
const r1 = (x) => x == null ? "-" : (+x).toFixed(1);
for (const f of files) {
  let j; try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { console.log(path.basename(f), "unreadable"); continue; }
  const ph = (n) => { const d = j[n]; if (!d) return `${n}:-`; const s = (d.wallMs ?? 0) / 1000;
    return `${n}: fps ${r1(d.fps)} busy ${r1(d.cdp?.mainBusyPct)} scr/f ${r1(d.cdp && d.frames ? d.cdp.scriptMs / d.frames : null)} phys/s ${r1(d.physMsPerS)} sub/s ${r1(d.substepsPerS)} gf ${r1(d.gpuGf?.mean)} rb/s ${r1(s ? d.gfRebuilds / s : null)} lost ${d.lost ?? "-"} wall ${r1(s)}`; };
  const q = (j.query ?? "").replace("4.FGH1HtvQeDjm6e4BII", "A4");
  console.log(`${path.basename(path.dirname(f))}/${path.basename(f)} [${q}] lostT ${j.lostTotal ?? "-"}\n   ${ph("rest")}\n   ${ph("drag")}`);
}
