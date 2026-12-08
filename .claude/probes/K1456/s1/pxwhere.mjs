import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [fa, fb] = process.argv.slice(2);
const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
const pts = [];
for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) { const i = y * a.W + x; let m = 0, s = "";
  for (let c = 0; c < 3; c++) { const d = b.data[i * b.ch + c] - a.data[i * a.ch + c]; m = Math.max(m, Math.abs(d)); s += d + ","; }
  if (m) pts.push(`${x},${y} d=${s} a=${[0,1,2].map(c=>a.data[i*a.ch+c]).join("/")}`); }
console.log(`W ${a.W} H ${a.H} n ${pts.length}`); console.log(pts.slice(0, 40).join("\n"));