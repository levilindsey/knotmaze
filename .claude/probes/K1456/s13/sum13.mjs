// K1456 S13: one line per long capture (fc13.mjs's fc.json summaries under the given run13 output dirs), then per
// build the median worst frame. Checks: nNotLoader / nBlank 0 (no blank frame after the loader's first frame), rib
// (today's ribbon layers visible: root and children 0/1) never true after the loader hid, each program swap's d = 0 px
// (progs "t:[ids] d<px>"; the d is the frame-to-frame px across the swap), worst frame against master's.
//   node sum13.mjs <runDir>...
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const by = {};
for (const dir of process.argv.slice(2)) {
  for (const n of readdirSync(dir).sort()) {
    const f = join(dir, n, "fc.json");
    if (!existsSync(f)) continue;
    const S = JSON.parse(readFileSync(f, "utf8")).summary;
    const tag = n.split("-")[1];
    const swaps = (S.progs ?? []).map((p) => { const m = /^([\d.]+):.*\sd(\d+)$/.exec(p); return m ? `${(+m[1]).toFixed(1)}:d${m[2]}` : p.slice(0, 16); });
    const q = S.atQuiet ? ` atQuiet ${S.atQuiet.t}/${S.atQuiet.maxGap}ms@${S.atQuiet.maxGapAt}` : "";
    console.log(`${n}: pass1 ${S.pass1?.toFixed?.(2)} fade ${S.fadeT} end ${S.endBy ?? (S.capped ? "capped" : "tail")} lastSwap ${S.lastSwap} src ${S.srcAt}` +
      ` | notLoader ${S.nNotLoader} blank ${S.nBlank} minInk ${S.postMinInk} | rib ${JSON.stringify(S.rib ?? []).slice(0, 120)}` +
      ` | swaps ${swaps.join(" ")} | worst ${S.maxGap}@${S.maxGapAt}${q} | lost ${S.lost} all ${S.all} err ${(S.errors ?? []).length}`);
    (by[tag] ??= []).push(S.maxGap);
  }
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
for (const [t, a] of Object.entries(by)) console.log(`${t}: worst frames ${a.join(", ")} median ${med(a)}`);
