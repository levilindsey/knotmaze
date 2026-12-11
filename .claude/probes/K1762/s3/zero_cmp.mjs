// K1762 s3: the 0 px check on cap_a3.mjs's output: master m against the branch's default mb and the control m2
// (master again), per link and per shot (pre, on, nogold); px = pixels whose any channel differs at all, plus the
// count over 6 levels. The view gate: refuses a pair whose json view, hash or walk differs.
//   node zero_cmp.mjs <capDir> <link>...
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { decodePNG, toRGB } from "../png.mjs";
const [dir, ...links] = process.argv.slice(2);
const pairs = (process.env.PAIRS ?? "m-mb,m-m2").split(",").map((p) => p.split("-"));
for (const link of links) {
  const J = (t) => JSON.parse(readFileSync(join(dir, `${link}_${t}.json`), "utf8"));
  for (const [a, b] of pairs) {
    if (!existsSync(join(dir, `${link}_${b}.json`))) { console.log(`${link} ${a}-${b}: missing`); continue; }
    const ja = J(a), jb = J(b);
    // the view gate (probes.md, K1715): the camera's x, y, s, zoom and pan bit-equal; other view fields are noted
    const cam = (v) => JSON.stringify([v.x, v.y, v.s, v.zoom, v.panX, v.panY]);
    const why = [["view", cam(ja.view), cam(jb.view)], ["hash", ja.hash, jb.hash], ["walk", JSON.stringify(ja.walk), JSON.stringify(jb.walk)]].filter(([, x, y]) => x !== y).map(([k]) => k);
    if (why.length) { console.log(`${link} ${a}-${b}: REFUSED (${why.join(", ")} differ)`); continue; }
    const note = Object.keys(ja.view).filter((k) => JSON.stringify(ja.view[k]) !== JSON.stringify(jb.view[k])).map((k) => `${k} ${JSON.stringify(ja.view[k])} vs ${JSON.stringify(jb.view[k])}`);
    const res = [];
    // cap_a3 writes three shots a load (pre, on, nogold); cap3 one (<link>_<tag>.png)
    const shots = existsSync(join(dir, `${link}_${a}_pre.png`)) ? ["pre", "on", "nogold"] : [""];
    for (const s of shots) {
      const fa = join(dir, `${link}_${a}${s ? "_" + s : ""}.png`), fb = join(dir, `${link}_${b}${s ? "_" + s : ""}.png`);
      if (!existsSync(fa) || !existsSync(fb)) { res.push(`${s || "still"} missing`); continue; }
      const ia = toRGB(decodePNG(readFileSync(fa))), ib = toRGB(decodePNG(readFileSync(fb)));
      let n = 0, n6 = 0;
      for (let i = 0; i < ia.W * ia.H; i++) {
        let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(ia.data[3 * i + c] - ib.data[3 * i + c]));
        if (d > 0) n++; if (d > 6) n6++;
      }
      res.push(`${s || "still"} ${n} px (${n6} > 6)`);
    }
    console.log(`${link} ${a}-${b}: hash ${ja.hash} gf ${ja.gf?.passes ?? ja.gf} | ${res.join(" | ")}${note.length ? ` | view also: ${note.join("; ")}` : ""}`);
  }
}
