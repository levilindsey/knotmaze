// K1805 s5b probe: the canvas pixel and the half/out lanes at given pixels across every capture of one scene/pose
// (gl, gl2, wg, wg2 ...), plus each capture's look settings from its json.
//   node canvasat.mjs <runDir> <scene_pose> <tags,comma> <x,y> [<x,y> ...]
import { readFileSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";

const [, , runDir, sp, tagList, ...pts] = process.argv;
const u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);
const asF = (u) => { u32[0] = u; return f32[0]; };
const hw = (w) => (w === 0xffffffff ? "clear" : `k${w & 3} j${((w >>> 2) & 7) - 1} a${(w >>> 5) & 1} i${w >>> 6}`);
const bytes = (u) => [0, 8, 16, 24].map((k) => (u >>> k) & 255).join(",");
for (const tag of tagList.split(",")) {
  const jf = join(runDir, `${sp}_${tag}.json`);
  if (!existsSync(jf)) { console.log(`${tag}: missing`); continue; }
  const j = JSON.parse(readFileSync(jf, "utf8"));
  const png = decodePNG(readFileSync(join(runDir, `${sp}_${tag}.png`)));
  const lanes = {};
  for (const role of ["half", "out"]) {
    const m = j.files?.[role]; if (!m) continue;
    const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tag}_${role}.u32.gz`)));
    const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
    lanes[role] = (x, y) => { const q = (m.rows === "bottom-up" ? (m.h - 1 - y) * m.w + x : y * m.w + x) * 4; return [...d.subarray(q, q + 4)]; };
  }
  const look = j.look ?? j.params?.threadLook ?? j.threadLook ?? "?";
  const parts = [];
  for (const p of pts) {
    const [x, y] = p.split(",").map(Number);
    const ch = png.channels ?? (png.data.length / (png.W * png.H));
    const q = (y * png.W + x) * ch;
    const px = [...png.data.subarray(q, q + ch)].join(",");
    const h = lanes.half?.(x, y), o = lanes.out?.(x, y);
    parts.push(`(${x},${y}) canvas ${px}${h ? ` ink ${asF(h[0]).toFixed(6)} w[${hw(h[3])}]` : ""}${o ? ` o0 ${bytes(o[0])} o1 ${bytes(o[1])} o2 ${bytes(o[2])}` : ""}`);
  }
  console.log(`${tag} (look ${JSON.stringify(look)}):\n  ${parts.join("\n  ")}`);
}
