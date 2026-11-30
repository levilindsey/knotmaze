// K1637: stability of the under-1 w set across sim checkpoints 10..60 s (arms_t output)
const fs = require("fs"), path = require("path");
for (const m of ["A_3", "A_6", "A_a"]) {
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, "out", "base", `t_${m}.json`), "utf8"));
  const cnt = [0, 0, 0, 0, 0, 0]; const ever = new Set(); const always = [];
  S.arms.forEach((a, i) => { if (!a.hist) return; let all = a.hist.length === 6; a.hist.forEach((w, k) => { if (w !== null && w < 1) { cnt[k]++; ever.add(i); } else all = false; }); if (all) always.push(i); });
  console.log(`${m} under 1 w at 10/20/30/40/50/60 s: ${cnt.join(" ")}  ever ${ever.size}  at every checkpoint ${always.length}`);
}
