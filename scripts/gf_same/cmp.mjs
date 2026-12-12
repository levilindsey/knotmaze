// K1805 s5 (the sameness kit, comparison half): compares cap.mjs's captures of one run, tag against tag, per scene and
// pose, against plan 4.4's bar.
//   node scripts/gf_same/cmp.mjs <runDir> <a>:<b> [<a>:<b> ...]      e.g. gl:wg gl:gl2 wg:wg2
// A pair is compared only at one physics hash and one view (__knotView() x, y, s bit-equal; view_gate.mjs); otherwise
// it is REFUSED, never diffed. Lanes (gf_halves.ts, gf_pass.ts packForm):
//   cj   x, y, z float (pass C's M values), w integer (three 7-bit records, bit 31 the lost flag)
//   half x ink, y cov, z the look lanes (float), w integer (kind, lkJb + 1, ha, index)
//   out  x, y, z, w: four packed bytes each (gfB of o0, o1, o2, oSh): 8-bit colours, compared in levels
// Integer lanes must be exact (any mismatch is listed); float lanes get the max abs difference and an ulp histogram;
// byte lanes and the final canvas (the page screenshot) get level counts; every canvas pixel beyond 2 levels inside
// the maze rect (gf's draw scissor) is listed with its position, both colours, its lanes and whether a neighbour is
// also beyond, and the kit cuts crops (A | B | diff, 8x) around them. cj and half are compared where WebGL's pass A
// ran (half.w != 0xffffffff, the route: WebGL's tier pixels never run C or A); out and the canvas over the whole rect.
// Writes <runDir>/cmp_<a>_<b>/: summary.txt, summary.json, <scene>_<pose>_canvas.png (diff map), _floats.png (where
// half's float lanes differ), crops/*.png.
// BAR (env): strict (the default: plan 4.4 as written) or eps (K1805 s5b), which prints the strict lines too and writes
// to cmp_<a>_<b>_eps/. Under eps an integer mismatch is FORGIVEN when margin.mjs's margin.tsv (env MARGIN) puts its
// deciding float input within EPS world of its threshold (env EPS, default 1e-3; the smaller of the gate margin and
// the positional one; a pixel with no row is not forgiven). The canvas then drops the rects in MASKS (env: JSON inline
// or in a file, {"<scene>": [[x0, y0, x1, y1], ...]}, inclusive, both poses: the markers) from the count, excuses a beyond-2 pixel
// within 1 px of a forgiven flip, and judges bar 2 on the rest; each remaining beyond-2 pixel gets a class (flip: an
// unforgiven mismatch within 1 px; tie: an unlabelled fringe pixel whose nearest-labelled-neighbour search picks
// another label scanning rows from the screen's top than from its bottom (GL's targets are bottom-up, WebGPU's
// top-down: s5b, the classt.mjs probe); composite: every out byte equal; byte1: no out byte off by more than 1 level;
// out>1) in <scene>_<pose>_eps_beyond.tsv, and every remaining cluster a crop (crops/*_eps_cluster_*).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { decodePNG, encodePNG } from "../../.claude/probes/diag1206/pulses/png.mjs";
import { viewGate } from "../../.claude/probes/view_gate.mjs";

const [, , runDir, ...pairs] = process.argv;
if (!runDir || !pairs.length) { console.error("usage: cmp.mjs <runDir> <a>:<b> ..."); process.exit(2); }
const SCENES = (process.env.SCENES ?? "A_4,D_1,L,daily").split(",").filter(Boolean);
const POSES = (process.env.POSES ?? "rest,drag").split(",").filter(Boolean);
const MAXCROPS = +(process.env.MAXCROPS ?? 24);
const BAR = process.env.BAR ?? "strict", EPS = +(process.env.EPS ?? 1e-3);
if (BAR !== "strict" && BAR !== "eps") { console.error(`BAR=${BAR}: strict or eps`); process.exit(2); }
let marginOf = null, masksOf = {};
if (BAR === "eps") {
  if (!process.env.MARGIN || !existsSync(process.env.MARGIN)) { console.error("BAR=eps needs MARGIN=<margin.tsv> (scripts/gf_same/margin.mjs)"); process.exit(2); }
  const rows = readFileSync(process.env.MARGIN, "utf8").split(/\r?\n/).filter(Boolean), hd = rows.shift().split("\t");
  const c = Object.fromEntries(["scene", "lane", "x", "y", "gate_world", "pos_world"].map((k) => [k, hd.indexOf(k)]));
  const num = (s) => { const v = Math.abs(parseFloat(s)); return Number.isFinite(v) ? v : Infinity; };
  marginOf = new Map();
  for (const r of rows) { const f = r.split("\t"); marginOf.set(`${f[c.scene]}|${f[c.lane]}|${f[c.x]},${f[c.y]}`, Math.min(num(f[c.gate_world]), num(f[c.pos_world]))); }
  const mk = process.env.MASKS; // inline JSON or a file
  if (mk) masksOf = JSON.parse(mk.trim().startsWith("{") ? mk : readFileSync(mk, "utf8"));
}

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
const asF = (u) => { u32[0] = u; return f32[0]; };
const ord = (u) => (u & 0x80000000 ? -(u & 0x7fffffff) : u); // monotonic in the float's value
const UB = [1, 16, 256, 4096, 65536, Infinity];

function loadTarget(stem, role, meta) {
  const p = join(runDir, `${stem}_${role}.u32.gz`);
  if (!meta || !existsSync(p)) return null;
  const b = gunzipSync(readFileSync(p));
  const src = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  const { w, h } = meta;
  if (src.length !== w * h * 4) throw new Error(`${stem}_${role}: ${src.length} words for ${w}x${h}`);
  if (meta.rows === "top-down") return { w, h, d: src };
  const d = new Uint32Array(src.length); // GL rows are bottom-up: flip to top-down
  for (let y = 0; y < h; y++) d.set(src.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  return { w, h, d };
}

// The maze rect, top-down: gf's draw scissor (GL's is bottom-up).
function rectOf(j, h) {
  const s = j.roles?.scissor;
  if (!s) return null;
  return j.wg ? { x0: s[0], y0: s[1], x1: s[0] + s[2], y1: s[1] + s[3] } : { x0: s[0], y0: h - (s[1] + s[3]), x1: s[0] + s[2], y1: h - s[1] };
}

function newFloatStat() { return { n: 0, diff: 0, nan: 0, max: 0, at: null, a: 0, b: 0, hist: UB.map(() => 0) }; }
function floatLane(st, ua, ub, x, y) {
  st.n++;
  if (ua === ub) return;
  st.diff++;
  const fa = asF(ua), fb = asF(ub);
  if (Number.isNaN(fa) || Number.isNaN(fb)) { st.nan++; return; }
  const d = Math.abs(fa - fb);
  const ul = Math.abs(ord(ua) - ord(ub));
  st.hist[UB.findIndex((b) => ul <= b)]++;
  if (d > st.max) { st.max = d; st.at = [x, y]; st.a = fa; st.b = fb; }
}

function decodeHalfW(w) { return w === 0xffffffff ? "clear" : `kind ${w & 3} lkJb ${((w >> 2) & 7) - 1} ha ${(w >> 5) & 1} idx ${w >>> 6}`; }

function comparePair(A, B, outDir) {
  const res = { scene: A.scene, pose: A.pose, a: A.tag, b: B.tag };
  const ja = A.j, jb = B.j;
  const why = viewGate(ja.view, jb.view);
  if (why) { res.refused = why; return res; }
  if (ja.hash !== jb.hash) { res.refused = `physics hash ${ja.hash} vs ${jb.hash}`; return res; }
  res.hash = ja.hash; res.backends = [ja.backend, jb.backend]; res.stamps = [ja.stamp, jb.stamp];
  const T = {};
  for (const r of ["cj", "half", "out"]) T[r] = [loadTarget(A.stem, r, ja.files?.[r]), loadTarget(B.stem, r, jb.files?.[r])];
  const W = T.out[0]?.w ?? T.out[1]?.w, H = T.out[0]?.h ?? T.out[1]?.h;
  const ra = rectOf(ja, H), rb = rectOf(jb, H);
  res.rect = [ra, rb];
  const R = ra ?? rb;
  if (ra && rb && JSON.stringify(ra) !== JSON.stringify(rb)) res.rectNote = "the two backends' draw rects differ";
  const inR = (x, y) => R && x >= R.x0 && x < R.x1 && y >= R.y0 && y < R.y1;
  // A GL side's route: where its pass A ran.
  const glHalf = !ja.wg ? T.half[0] : !jb.wg ? T.half[1] : null;
  const route = (i) => !glHalf || glHalf.d[i * 4 + 3] !== 0xffffffff;
  // Packed targets.
  res.lanes = {};
  const intAt = { cj: [], half: [] }; // every integer-lane mismatch's pixel index, for its consequence below
  for (const r of ["cj", "half"]) {
    const [ta, tb] = T[r];
    if (!ta || !tb) { res.lanes[r] = { missing: [!ta, !tb] }; continue; }
    const st = { compared: 0, offRoute: 0, int: { n: 0, diff: 0, list: [] }, x: newFloatStat(), y: newFloatStat(), z: newFloatStat() };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!inR(x, y)) continue;
      const i = y * W + x;
      if (!route(i)) { st.offRoute++; continue; }
      st.compared++;
      const o = i * 4;
      floatLane(st.x, ta.d[o], tb.d[o], x, y); floatLane(st.y, ta.d[o + 1], tb.d[o + 1], x, y); floatLane(st.z, ta.d[o + 2], tb.d[o + 2], x, y);
      st.int.n++;
      if (ta.d[o + 3] !== tb.d[o + 3]) {
        st.int.diff++; intAt[r].push(i);
        if (st.int.list.length < 40) st.int.list.push({ x, y, a: ta.d[o + 3] >>> 0, b: tb.d[o + 3] >>> 0, ...(r === "half" ? { da: decodeHalfW(ta.d[o + 3]), db: decodeHalfW(tb.d[o + 3]) } : { mA: [asF(ta.d[o]), asF(ta.d[o + 1])], mB: [asF(tb.d[o]), asF(tb.d[o + 1])] }) });
      }
    }
    res.lanes[r] = st;
  }
  {
    const [ta, tb] = T.out;
    if (ta && tb) {
      const st = { compared: 0, lanes: ["o0", "o1", "o2", "oSh"].map((name) => ({ name, diff: 0, lv: [0, 0, 0, 0], max: 0, at: null })), outside: 0 };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        if (!inR(x, y)) { if (ta.d[o] !== tb.d[o] || ta.d[o + 1] !== tb.d[o + 1] || ta.d[o + 2] !== tb.d[o + 2] || ta.d[o + 3] !== tb.d[o + 3]) st.outside++; continue; }
        st.compared++;
        for (let l = 0; l < 4; l++) {
          const a = ta.d[o + l], b = tb.d[o + l];
          if (a === b) continue;
          const L = st.lanes[l];
          L.diff++;
          let m = 0;
          for (let k = 0; k < 32; k += 8) m = Math.max(m, Math.abs(((a >>> k) & 255) - ((b >>> k) & 255)));
          L.lv[Math.min(3, m)]++;
          if (m > L.max) { L.max = m; L.at = [x, y]; }
        }
      }
      res.lanes.out = st;
    } else res.lanes.out = { missing: [!ta, !tb] };
  }
  // Final canvas.
  const pa = decodePNG(readFileSync(join(runDir, `${A.stem}.png`))), pb = decodePNG(readFileSync(join(runDir, `${B.stem}.png`)));
  if (pa.W !== pb.W || pa.H !== pb.H) { res.canvas = { refused: `sizes ${pa.W}x${pa.H} vs ${pb.W}x${pb.H}` }; return res; }
  const CW = pa.W, CH = pa.H;
  const cR = R && CW === W && CH === H ? R : { x0: 0, y0: 0, x1: CW, y1: CH };
  const lvl = new Uint8Array(CW * CH);
  const cs = { rectPx: 0, lv: [0, 0, 0, 0], max: 0, outsideDiff: 0, beyond: [] };
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = y * CW + x, oa = i * pa.ch, ob = i * pb.ch;
    const m = Math.max(Math.abs(pa.data[oa] - pb.data[ob]), Math.abs(pa.data[oa + 1] - pb.data[ob + 1]), Math.abs(pa.data[oa + 2] - pb.data[ob + 2]));
    lvl[i] = Math.min(255, m);
    const inside = x >= cR.x0 && x < cR.x1 && y >= cR.y0 && y < cR.y1;
    if (!inside) { if (m) cs.outsideDiff++; continue; }
    cs.rectPx++;
    cs.lv[Math.min(3, m)]++;
    if (m > cs.max) cs.max = m;
  }
  for (let y = cR.y0; y < cR.y1; y++) for (let x = cR.x0; x < cR.x1; x++) {
    const i = y * CW + x;
    if (lvl[i] <= 2) continue;
    let nb = false;
    for (let dy = -1; dy <= 1 && !nb; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < CW && yy < CH && lvl[yy * CW + xx] > 2) { nb = true; break; }
    }
    const rec = { x, y, lv: lvl[i], isolated: !nb, a: [...pa.data.subarray(i * pa.ch, i * pa.ch + 3)], b: [...pb.data.subarray(i * pb.ch, i * pb.ch + 3)] };
    if (CW === W && CH === H) {
      const o = i * 4;
      const lane = (t) => (t ? [...t.d.subarray(o, o + 4)].map((v) => (v >>> 0).toString(16)) : null);
      rec.lanes = { halfA: lane(T.half[0]), halfB: lane(T.half[1]), outA: lane(T.out[0]), outB: lane(T.out[1]), cjA: lane(T.cj[0]), cjB: lane(T.cj[1]) };
      if (T.half[0]) rec.lanes.ink = [asF(T.half[0].d[o]), T.half[1] ? asF(T.half[1].d[o]) : null];
    }
    cs.beyond.push(rec);
  }
  // Each integer-lane mismatch's consequence: the out bytes and the canvas at that pixel (and its 8 neighbours).
  for (const r of ["cj", "half"]) {
    const st = res.lanes[r]; if (!st?.int) continue;
    const q = { outSame: 0, canvasSame: 0, canvas12: 0, canvasBeyond: 0, nbBeyond: 0 };
    for (const i of intAt[r]) {
      const o = i * 4, x = i % W, y = (i / W) | 0;
      const [ta, tb] = T.out;
      if (ta && tb && ta.d[o] === tb.d[o] && ta.d[o + 1] === tb.d[o + 1] && ta.d[o + 2] === tb.d[o + 2] && ta.d[o + 3] === tb.d[o + 3]) q.outSame++;
      if (CW !== W || CH !== H) continue;
      const m = lvl[i];
      if (!m) q.canvasSame++; else if (m <= 2) q.canvas12++; else q.canvasBeyond++;
      let nb = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < CW && yy < CH) nb = Math.max(nb, lvl[yy * CW + xx]); }
      if (nb > 2) q.nbBeyond++;
    }
    st.int.effect = q;
    for (const e of st.int.list) { const i = e.y * W + e.x; e.canvasLv = CW === W && CH === H ? lvl[i] : null; }
  }
  cs.frac2 = cs.rectPx ? (cs.lv[0] + cs.lv[1] + cs.lv[2]) / cs.rectPx : 1;
  cs.isolatedAll = cs.beyond.every((p) => p.isolated);
  cs.clusteredN = cs.beyond.filter((p) => !p.isolated).length;
  // The clusters (8-connected beyond-2 pixels, 2 or more), and every beyond-2 pixel in a TSV (scene, position, lanes).
  {
    const lab = new Int32Array(CW * CH).fill(-1), blobs = [];
    for (const p of cs.beyond) {
      const i0 = p.y * CW + p.x; if (lab[i0] >= 0 || p.isolated) continue;
      const b = { n: 0, x0: p.x, y0: p.y, x1: p.x, y1: p.y, max: 0 }, stack = [i0]; lab[i0] = blobs.length;
      while (stack.length) {
        const i = stack.pop(), x = i % CW, y = (i / CW) | 0;
        b.n++; b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.max = Math.max(b.max, lvl[i]);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < cR.x0 || yy < cR.y0 || xx >= cR.x1 || yy >= cR.y1) continue;
          const j = yy * CW + xx; if (lab[j] < 0 && lvl[j] > 2) { lab[j] = blobs.length; stack.push(j); }
        }
      }
      blobs.push(b);
    }
    cs.blobs = blobs.sort((p, q) => q.n - p.n);
    cs.listFile = `${A.scene}_${A.pose}_beyond.tsv`;
    const rows = ["scene\tpose\tx\ty\tlv\tisolated\tA rgb\tB rgb\thalf A\thalf B\tout A\tout B\tcj A\tcj B"];
    for (const p of cs.beyond) rows.push([A.scene, A.pose, p.x, p.y, p.lv, p.isolated ? 1 : 0, p.a.join(","), p.b.join(","), ...(p.lanes ? [p.lanes.halfA, p.lanes.halfB, p.lanes.outA, p.lanes.outB, p.lanes.cjA, p.lanes.cjB].map((l) => (l ? l.join(" ") : "")) : [])].join("\t"));
    writeFileSync(join(outDir, cs.listFile), rows.join("\n") + "\n");
  }
  // BAR=eps: forgive the integer flips within EPS, mask the markers, excuse what forgiven flips touch, judge the rest.
  if (marginOf && CW === W && CH === H) {
    const sp = `${A.scene}_${A.pose}`, E = { eps: EPS, int: {}, masks: masksOf[A.scene] ?? [] };
    const near = (set, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < CW && yy < CH) set[yy * CW + xx] = 1; } };
    const excused = new Uint8Array(CW * CH), unf = new Uint8Array(CW * CH);
    for (const r of ["cj", "half"]) {
      if (!res.lanes[r]?.int) continue;
      const q = { n: intAt[r].length, forgiven: 0, unforgiven: [] };
      for (const i of intAt[r]) {
        const x = i % W, y = (i / W) | 0, m = marginOf.get(`${sp}|${r}.w|${x},${y}`);
        if (m !== undefined && m <= EPS) { q.forgiven++; near(excused, x, y); } else { q.unforgiven.push({ x, y, margin: m ?? null, canvasLv: lvl[i] }); near(unf, x, y); }
      }
      E.int[r] = q;
    }
    const masked = (x, y) => E.masks.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
    const hit = new Uint8Array(CW * CH);
    const ec = { px: 0, maskedPx: 0, lv: [0, 0, 0, 0], excusedN: 0, beyond: [] };
    for (let y = cR.y0; y < cR.y1; y++) for (let x = cR.x0; x < cR.x1; x++) {
      const i = y * CW + x;
      if (masked(x, y)) { ec.maskedPx++; continue; }
      ec.px++; ec.lv[Math.min(3, lvl[i])]++;
      if (lvl[i] <= 2) continue;
      if (excused[i]) { ec.excusedN++; continue; }
      hit[i] = 1;
    }
    const [oa, ob] = T.out, ha = T.half[0];
    // tie: the composite's fringe search (gf_look.ts: no colour label -> the nearest labelled neighbour's within 5x5,
    // the first found at the least distance, rows in TEXTURE order) takes a different label scanning from the screen's
    // bottom (GL's bottom-up targets) than from its top (WebGPU's top-down ones). Side A's o1 is the label.
    const hf = new Float32Array(ha ? ha.d.buffer : new ArrayBuffer(4), ha ? ha.d.byteOffset : 0, ha ? ha.d.length : 1);
    const labAt = (x, y) => oa.d[(Math.min(CH - 1, Math.max(0, y)) * CW + Math.min(CW - 1, Math.max(0, x))) * 4 + 1];
    const pickLab = (x, y, top) => {
      let bd = 1e9, best = null;
      for (let s = 0; s < 5; s++) { const dy = top ? s - 2 : 2 - s; for (let dx = -2; dx <= 2; dx++) { const dd = dx * dx + dy * dy, L = labAt(x + dx, y + dy); if (L >>> 24 && dd < bd) { bd = dd; best = L; } } }
      return best;
    };
    const tieAt = (x, y, i) => {
      if (!oa || !ha || !(hf[i * 4] > 0 || hf[i * 4 + 1] > 0) || labAt(x, y) >>> 24) return false;
      const b = pickLab(x, y, false), t = pickLab(x, y, true);
      return b !== null && t !== null && b !== t;
    };
    for (let y = cR.y0; y < cR.y1; y++) for (let x = cR.x0; x < cR.x1; x++) {
      const i = y * CW + x; if (!hit[i]) continue;
      let nb = false;
      for (let dy = -1; dy <= 1 && !nb; dy++) for (let dx = -1; dx <= 1; dx++) { if ((dx || dy) && hit[(y + dy) * CW + x + dx]) { nb = true; break; } }
      let ob1 = 0;
      if (oa && ob) for (let l = 0; l < 4; l++) for (let k = 0; k < 32; k += 8) ob1 = Math.max(ob1, Math.abs(((oa.d[i * 4 + l] >>> k) & 255) - ((ob.d[i * 4 + l] >>> k) & 255)));
      const cls = unf[i] ? "flip" : !oa || !ob ? "?" : tieAt(x, y, i) ? "tie" : ob1 === 0 ? "composite" : ob1 <= 1 ? "byte1" : "out>1";
      ec.beyond.push({ x, y, lv: lvl[i], isolated: !nb, cls, outLv: ob1 });
    }
    ec.beyondN = ec.beyond.length;
    ec.frac2 = ec.px ? (ec.px - ec.beyondN) / ec.px : 1;
    ec.isolatedAll = ec.beyond.every((p) => p.isolated);
    ec.clusteredN = ec.beyond.filter((p) => !p.isolated).length;
    ec.classes = {}; for (const p of ec.beyond) ec.classes[p.cls] = (ec.classes[p.cls] ?? 0) + 1;
    const lab = new Int32Array(CW * CH).fill(-1), blobs = [];
    for (const p of ec.beyond) {
      const i0 = p.y * CW + p.x; if (lab[i0] >= 0 || p.isolated) continue;
      const b = { n: 0, x0: p.x, y0: p.y, x1: p.x, y1: p.y, max: 0, cls: {} }, stack = [i0]; lab[i0] = blobs.length;
      while (stack.length) {
        const i = stack.pop(), x = i % CW, y = (i / CW) | 0;
        b.n++; b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.max = Math.max(b.max, lvl[i]);
        const c = ec.beyond.find((q) => q.x === x && q.y === y)?.cls; b.cls[c] = (b.cls[c] ?? 0) + 1;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (y + dy) * CW + x + dx; if (hit[j] && lab[j] < 0) { lab[j] = blobs.length; stack.push(j); } }
      }
      blobs.push(b);
    }
    ec.blobs = blobs.sort((p, q) => q.n - p.n);
    ec.listFile = `${sp}_eps_beyond.tsv`;
    writeFileSync(join(outDir, ec.listFile), ["scene\tpose\tx\ty\tlv\tisolated\tclass\tout max lv", ...ec.beyond.map((p) => [A.scene, A.pose, p.x, p.y, p.lv, p.isolated ? 1 : 0, p.cls, p.outLv].join("\t"))].join("\n") + "\n");
    E.canvas = { ...ec, beyond: ec.beyond.filter((p) => !p.isolated).slice(0, 200) };
    E.pass1 = Object.values(E.int).every((q) => !q.unforgiven.length) && ["cj", "half"].every((k) => res.lanes[k]?.int);
    E.pass2 = ec.frac2 >= 0.9999 && ec.isolatedAll;
    res.eps = E;
  }
  res.canvas = { ...cs, beyondN: cs.beyond.length, beyond: cs.beyond.slice(0, 400) };
  // Pictures: the canvas diff map over the rect (gray = A, yellow 1-2, orange 3-24, red > 24), the half floats map.
  const stem = `${A.scene}_${A.pose}`;
  {
    const w = cR.x1 - cR.x0, h = cR.y1 - cR.y0, img = Buffer.alloc(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y + cR.y0) * CW + x + cR.x0, o = (y * w + x) * 3, m = lvl[i];
      if (!m) { const g = (pa.data[i * pa.ch] + pa.data[i * pa.ch + 1] + pa.data[i * pa.ch + 2]) / 9; img[o] = img[o + 1] = img[o + 2] = g; }
      else if (m <= 2) { img[o] = 255; img[o + 1] = 230; img[o + 2] = 0; }
      else if (m <= 24) { img[o] = 255; img[o + 1] = 120; img[o + 2] = 0; }
      else { img[o] = 255; img[o + 1] = 0; img[o + 2] = 0; }
    }
    writeFileSync(join(outDir, `${stem}_canvas.png`), encodePNG({ W: w, H: h, data: img }));
  }
  if (T.half[0] && T.half[1] && R) {
    const w = R.x1 - R.x0, h = R.y1 - R.y0, img = Buffer.alloc(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y + R.y0) * W + x + R.x0, o = (y * w + x) * 3, q = i * 4, A0 = T.half[0].d, B0 = T.half[1].d;
      const dx = A0[q] !== B0[q], dy = A0[q + 1] !== B0[q + 1], dz = A0[q + 2] !== B0[q + 2], dw = A0[q + 3] !== B0[q + 3];
      if (dw) { img[o] = 255; img[o + 1] = 0; img[o + 2] = 255; continue; }
      img[o] = dx ? 255 : 30; img[o + 1] = dy ? 255 : 30; img[o + 2] = dz ? 255 : 30; // ink red, cov green, z blue
    }
    writeFileSync(join(outDir, `${stem}_floats.png`), encodePNG({ W: w, H: h, data: img }));
  }
  // Crops: A | B | diff, 32 x 32 px at 8x, around the worst beyond-2 pixels (one per 32-px cell).
  mkdirSync(join(outDir, "crops"), { recursive: true });
  const seen = new Set(), picks = [...cs.beyond].sort((p, q) => q.lv - p.lv).filter((p) => { const k = `${p.x >> 5},${p.y >> 5}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, MAXCROPS);
  res.crops = [];
  for (const p of picks) {
    const S = 32, Z = 8, x0 = Math.max(0, Math.min(CW - S, p.x - S / 2)), y0 = Math.max(0, Math.min(CH - S, p.y - S / 2));
    const w = (S * Z) * 3 + 2 * 4, h = S * Z, img = Buffer.alloc(w * h * 3, 255);
    for (let y = 0; y < h; y++) for (let x = 0; x < S * Z; x++) {
      const sx = x0 + Math.floor(x / Z), sy = y0 + Math.floor(y / Z), i = sy * CW + sx;
      for (let k = 0; k < 3; k++) {
        img[(y * w + x) * 3 + k] = pa.data[i * pa.ch + k];
        img[(y * w + x + S * Z + 4) * 3 + k] = pb.data[i * pb.ch + k];
      }
      const m = lvl[i], o = (y * w + x + 2 * (S * Z + 4)) * 3;
      const hit = sx === p.x && sy === p.y && (x % Z === 0 || y % Z === 0 || x % Z === Z - 1 || y % Z === Z - 1);
      if (hit) { img[o] = 0; img[o + 1] = 160; img[o + 2] = 255; }
      else if (!m) { img[o] = img[o + 1] = img[o + 2] = 40; }
      else { const v = Math.min(255, 60 + m * 8); img[o] = v; img[o + 1] = m <= 2 ? v : 0; img[o + 2] = 0; }
    }
    const f = `${stem}_${p.x}_${p.y}.png`;
    writeFileSync(join(outDir, "crops", f), encodePNG({ W: w, H: h, data: img }));
    res.crops.push(f);
  }
  // One crop per cluster (the 6 largest; under BAR=eps also the 12 largest that remain): its box plus 12 px,
  // A | B | diff, scaled to about 256 px.
  const clusterCrops = (cs.blobs ?? []).slice(0, 6).map((b) => [b, `${stem}_cluster_${b.x0}_${b.y0}.png`]);
  if (res.eps) clusterCrops.push(...res.eps.canvas.blobs.slice(0, 12).map((b) => [b, `${stem}_eps_cluster_${b.x0}_${b.y0}.png`]));
  for (const [b, f] of clusterCrops) {
    const P = 12, x0 = Math.max(0, b.x0 - P), y0 = Math.max(0, b.y0 - P), x1 = Math.min(CW - 1, b.x1 + P), y1 = Math.min(CH - 1, b.y1 + P);
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, Z = Math.max(2, Math.min(8, Math.floor(256 / Math.max(bw, bh))));
    const w = bw * Z * 3 + 2 * 4, h = bh * Z, img = Buffer.alloc(w * h * 3, 255);
    for (let y = 0; y < h; y++) for (let x = 0; x < bw * Z; x++) {
      const sx = x0 + Math.floor(x / Z), sy = y0 + Math.floor(y / Z), i = sy * CW + sx;
      for (let k = 0; k < 3; k++) {
        img[(y * w + x) * 3 + k] = pa.data[i * pa.ch + k];
        img[(y * w + x + bw * Z + 4) * 3 + k] = pb.data[i * pb.ch + k];
      }
      const m = lvl[i], o = (y * w + x + 2 * (bw * Z + 4)) * 3;
      if (!m) { img[o] = img[o + 1] = img[o + 2] = 40; }
      else { const v = Math.min(255, 60 + m * 8); img[o] = v; img[o + 1] = m <= 2 ? v : 0; img[o + 2] = 0; }
    }
    writeFileSync(join(outDir, "crops", f), encodePNG({ W: w, H: h, data: img }));
    res.crops.push(f);
  }
  return res;
}

function fmtFloat(s) {
  if (!s || s.n === undefined) return "n/a";
  return `${s.diff}/${s.n} differ${s.nan ? ` (${s.nan} NaN)` : ""}, max ${s.max.toPrecision(4)}${s.at ? ` at ${s.at} (${s.a.toPrecision(6)} vs ${s.b.toPrecision(6)})` : ""}; ulp <=1 ${s.hist[0]}, <=16 ${s.hist[1]}, <=256 ${s.hist[2]}, <=4096 ${s.hist[3]}, <=65536 ${s.hist[4]}, beyond ${s.hist[5]}`;
}

const all = [];
const lines = [];
for (const pr of pairs) {
  const [ta, tb] = pr.split(":");
  const outDir = join(runDir, `cmp_${ta}_${tb}${BAR === "eps" ? "_eps" : ""}`);
  mkdirSync(outDir, { recursive: true });
  const pl = [`# ${ta} vs ${tb} (${runDir})`];
  const results = [];
  for (const scene of SCENES) for (const pose of POSES) {
    const sa = `${scene}_${pose}_${ta}`, sb = `${scene}_${pose}_${tb}`;
    if (!existsSync(join(runDir, `${sa}.json`)) || !existsSync(join(runDir, `${sb}.json`))) { pl.push(`${scene} ${pose}: missing capture`); continue; }
    const r = comparePair({ scene, pose, tag: ta, stem: sa, j: JSON.parse(readFileSync(join(runDir, `${sa}.json`), "utf8")) },
      { scene, pose, tag: tb, stem: sb, j: JSON.parse(readFileSync(join(runDir, `${sb}.json`), "utf8")) }, outDir);
    results.push(r);
    if (r.refused) { pl.push(`${scene} ${pose}: REFUSED ${r.refused}`); continue; }
    const c = r.canvas, L = r.lanes;
    const ints = ["cj", "half"].map((k) => (L[k]?.int ? `${k}.w ${L[k].int.diff ? `${L[k].int.diff} MISMATCH` : "exact"} (${L[k].int.n} px${L[k].offRoute ? `, ${L[k].offRoute} off WebGL's route` : ""})` : `${k} missing`)).join("; ");
    const pass1 = ["cj", "half"].every((k) => L[k]?.int && !L[k].int.diff);
    const pass2 = c && !c.refused && c.frac2 >= 0.9999 && c.isolatedAll;
    pl.push(`${scene} ${pose}: hash ${r.hash}  backends ${r.backends.join("/")}  rect ${JSON.stringify(r.rect[0])}${r.rectNote ? " (" + r.rectNote + ")" : ""}`);
    pl.push(`  integer lanes: ${ints}  -> ${pass1 ? "PASS" : "FAIL"}`);
    for (const k of ["cj", "half"]) { const e = L[k]?.int?.effect; if (e && L[k].int.diff) pl.push(`    ${k}.w mismatches' effect: out bytes same at ${e.outSame}/${L[k].int.diff}; canvas same ${e.canvasSame}, 1-2 lv ${e.canvas12}, >2 lv ${e.canvasBeyond}; a >2 lv pixel within 1 px at ${e.nbBeyond}`); }
    for (const k of ["cj", "half"]) if (L[k]?.x) pl.push(`  ${k} floats: x ${fmtFloat(L[k].x)}\n             y ${fmtFloat(L[k].y)}\n             z ${fmtFloat(L[k].z)}`);
    if (L.out?.lanes) pl.push(`  out bytes (${L.out.compared} px; ${L.out.outside} differ outside the rect): ` + L.out.lanes.map((l) => `${l.name} ${l.diff} differ (1 lv ${l.lv[1]}, 2 lv ${l.lv[2]}, >2 ${l.lv[3]}, max ${l.max}${l.at ? " at " + l.at : ""})`).join("; "));
    if (c && !c.refused) pl.push(`  canvas: ${c.rectPx} rect px; same ${c.lv[0]}, 1 lv ${c.lv[1]}, 2 lv ${c.lv[2]}, >2 lv ${c.lv[3]} (max ${c.max}); within 2 levels ${(100 * c.frac2).toFixed(4)}%; beyond 2: ${c.beyondN}${c.beyondN ? (c.isolatedAll ? ", all isolated" : `, NOT all isolated (${c.clusteredN} with a neighbour beyond)`) : ""}; ${c.outsideDiff} px differ outside the rect  -> ${pass2 ? "PASS" : "FAIL"}`);
    if (c?.blobs?.length) pl.push(`    clusters (8-connected, >= 2 px): ${c.blobs.slice(0, 12).map((b) => `${b.n} px [${b.x0},${b.y0}..${b.x1},${b.y1}] max ${b.max}`).join("; ")}${c.blobs.length > 12 ? ` (+${c.blobs.length - 12})` : ""}; every beyond-2 pixel: ${c.listFile}`);
    else if (c?.refused) pl.push(`  canvas: REFUSED ${c.refused}`);
    for (const p of (c?.beyond ?? []).slice(0, 12)) pl.push(`    (${p.x},${p.y}) ${p.lv} lv ${p.isolated ? "isolated" : "clustered"} A ${p.a} B ${p.b}${p.lanes ? ` half.w A ${p.lanes.halfA?.[3]} B ${p.lanes.halfB?.[3]} ink ${p.lanes.ink?.map((v) => v?.toPrecision(6)).join(" vs ")}` : ""}`);
    const E = r.eps;
    if (E) {
      const ec = E.canvas, cl = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(", ");
      pl.push(`  EPS BAR (flips within ${E.eps} world forgiven; ${E.masks.length} mask rect(s), ${ec.maskedPx} px masked):`);
      pl.push(`    integer lanes: ${["cj", "half"].map((k) => (E.int[k] ? `${k}.w ${E.int[k].n} mismatches, ${E.int[k].forgiven} within EPS, ${E.int[k].unforgiven.length} not` : `${k} missing`)).join("; ")}  -> ${E.pass1 ? "PASS" : "FAIL"}`);
      for (const k of ["cj", "half"]) for (const u of (E.int[k]?.unforgiven ?? []).slice(0, 8)) pl.push(`      ${k}.w (${u.x},${u.y}) margin ${u.margin === null ? "no row" : u.margin.toExponential(2)} world, canvas ${u.canvasLv} lv`);
      pl.push(`    canvas: ${ec.px} px; >2 lv ${ec.lv[3]}, of which ${ec.excusedN} within 1 px of a forgiven flip; counted beyond 2: ${ec.beyondN} (${cl(ec.classes) || "none"}); within 2 levels ${(100 * ec.frac2).toFixed(4)}%; ${ec.beyondN ? (ec.isolatedAll ? "all isolated" : `${ec.clusteredN} with a neighbour beyond`) : ""}  -> ${E.pass2 ? "PASS" : "FAIL"}`);
      if (ec.blobs.length) pl.push(`    clusters: ${ec.blobs.slice(0, 12).map((b) => `${b.n} px [${b.x0},${b.y0}..${b.x1},${b.y1}] max ${b.max} (${cl(b.cls)})`).join("; ")}${ec.blobs.length > 12 ? ` (+${ec.blobs.length - 12})` : ""}; every counted pixel: ${ec.listFile}`);
    }
  }
  writeFileSync(join(outDir, "summary.txt"), pl.join("\n") + "\n");
  writeFileSync(join(outDir, "summary.json"), JSON.stringify(results, null, 1));
  lines.push(...pl, "");
  all.push(...results);
}
console.log(lines.join("\n"));
