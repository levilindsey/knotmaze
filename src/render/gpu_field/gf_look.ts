/**
 * K1389 s1: today's thread look under rp=gf (section colours, fill / border / both).
 *
 * THE COLOUR TABLE (K1389 s2, GfLookTable: its own RGBA32F texture, beside the tables: the K1362 digest never sees
 * it). STATIC: it holds each chain's section colours by ctrl, so it is built only when what knotSection reads
 * changes (KSTATIC, the run base, the blend, the gamut), never for new tables. Texel c < nC is chain c's header
 * (first colour texel, first position, sample count (0: no label), closed); slot sl's colours follow as LOOK_R + 1
 * texels, knotSection at sl + i / LOOK_R (the last at the slot's end, from the left), lerped within the slot only,
 * so a run's hard edge at an integer ctrl stays hard.
 *
 * THE POSITIONS (GfLookTable.positions, one R32F per sample, a closed chain repeating sample 0): each sample's place
 * in its chain's colours, slot * (LOOK_R + 1) + fraction * LOOK_R, from the ctrl arcs of the same update the tables
 * are built from (paint_math kCtrlOfArc's walk over KGEOM; gf_app takes them when it gathers a build and uploads them
 * with that build's tables). A walk of the samples, no knotSection: the colours follow the material in motion.
 *
 * THE LOOK FORM (lookForm, a text transform like gf_reveal's revealForm; the original programs stay as they are and
 * draw whenever the look is off). Each label site also records the label's piece (or a corner's s) and key; after
 * the configurations, the pixel re-scans its label piece's segments (plo..phi) for the nearest one (a corner's s
 * finds its segment by a search over the chain's vertex s). The segment's two samples take their section colours
 * (position -> the table), lerped by the foot's fraction: the RIBBON's colour (kSectionAtArc's reading). It is
 * written to a second target, o1 = (rgb, 1); o1 = 0 is no label. It also cuts today's crossing gap: a piece whose
 * key is above the label's by more than zt and whose centre line is nearer than h + gap takes ink and coverage (the
 * under thread's backdrop gap beyond the over thread's edge, crossing_gaps.ts's margin). K1398: the cut ramps
 * over today's fade (fadeLength; gap_mask.ts's keep over fadeP) instead of one pixel. K1415: the ramp width
 * is fadeP at the pixel (fade * max(sin, 0.2) between the two threads' tangents at their feet, one-pixel
 * floor), not the full fadeLength. K1417: the gap clears to the background in every look (no casing band is painted: today draws only its faint continuous outline there; see LOOK_COMP_FS).
 *
 * THE COMPOSITE (LOOK_COMP_FS): fill = the section colour over the coverage (no outline); border = the stroke over
 * the ink band (the interior clear); both = the stroke mixed 0.9 over the ink band. The stroke is ribbon_shader's:
 * mix(section * 0.30, (0.09, 0.085, 0.08), 0.5), or the border colour when one is set. A pixel with coverage but
 * no label (the antialiased fringe outside h) takes its nearest labelled neighbour's colour.
 * K1405: the label's colour is mixed toward gold (uGold) by its baked paint amount (lkPaint over uPt, GfPaintTable below).
 * K1414 part 1 (24F): lkRim adds the hover rim (uRimA/B/C, uHov) along the rim run (paint_math kPaintAt RIM).
 * K1395 (24D): while the appearance reveal runs, the look draws over the reveal form and the site shades the
 * label by the baked FX (lkFx over uFx, GfFxTable: burn/roots tint, rainbow stripes, materialize alpha,
 * frontier glow; o0.z carries the border interior's solidity to LOOK_COMP_FS's uRvFx branch).
 * K1414 part 2 (24C): the same site then brightens by the label's pulse field (lkPulse over uDyn, GfDynTable:
 * paint_glsl kPulseCrest over the reduced clocks) toward the pulse colour, and mixes toward the telegraph
 * colour by its rims (lkTele, shaped across by the foot's distance over uH), in ribbon_shader's order.
 * K1396 (24E): the K76 thread reveal rides the same form (gf_explore.ts's table, unit 11): the segment scan
 * drops a hidden segment and a corner draws only under its gate flag (both in exAt's sites, live only while
 * uExLive is set), lkGap's cut scales by the over piece's visibility at its foot, and at the label the
 * visibility reshaped by the end look (lkExploreLook, explore_glsl.ts kExploreLook's port: the glow tint,
 * fray and dots/beacon shapes included) multiplies ink and coverage after the paint, pulses and FX. K1434: the label then takes the burn's char, ember and smolder (exBurnAt over the explore table's burn texels, lkCharLook/lkEmberLook; explore_glsl.ts kCharAt/kCharLook/kEmberLook's port), so a burnt thread darkens and glows under gf as under today's explore programs. K1423: lkGap's cut is windowed by the baked winM (GfGapTable, uGw), as today's gap shader windows it.
 * K1425: the label site also composes today's border indication over black (the gold, the pulse,
 * the unshaped telegraph, the rim; lookHi) into a third target o2 = (hiRgb, hiA), which the
 * composite's border branch draws in the cleared interior under the stroke; fill and both never
 * read it, so the fill look is unchanged. K1447: the pulse hi is gated by lkFanWin (no pulse
 * inside a junction fan, where today's fan fills dark). K1713: and by today's two junction cuts
 * (lkJCut over the FX bake's per-side margins, which gf_app re-bakes at rest in the border look),
 * where today's ribbon cuts its border-look material (ribbon_shader lookA, kJunctionCut /
 * kJunctionSideCut) and the fan draws no pulse: a short stub between a marker and its junction
 * lies wholly in a wedge's side window, which lkFanWin's fixed reach missed (A_4's grey patch
 * under the start). Gold, rim and telegraph keep their hi there: the route bands' gold (K1424)
 * rides the same lane at a junction.
 * K1414: lkRoute draws the K81 route bands over that (GfRouteTable polylines, uRt unit 13) and suppresses gold in a routed web outside its bands.
 * K1459 (26B): while the reveal runs, the interior solidity is cut at junctions by today's own two
 * cuts (fabric_sdf kJunctionCut / kJunctionSideCut, border look): the FX texel 1's free pair carries
 * each sample's per-side cut margins (world; lkJCut ramps them over one pixel), baked by GfFxTable
 * from the renderer's fused caps and junction side-cut entries. 25B windowed the fill by distance
 * to the nearest junction on every chain and deleted partly revealed runs; these margins are
 * today's cuts exactly (fused ends only, wedge-facing sides only), so a run today draws keeps its
 * stroke and only the fan's share of the interior goes.
 * K1500 (26K): lkMarker (uMkA/uMkB, gfMarkerUniforms) cuts piece labels by today's marker-disc gap
 * at the start/exit discs, its window clipped where a junction fan's flank covers the thread.
 */
import { kArcOfCtrl, kArcU, kBurnAge, kCA, kFxColor, kFxTail, kGlow, kIgnition, kSampleArc, kWall, kWrap, knotSection, type KChain, type KData, type KIgn } from "../paint_math";
import { PAINT_CONST, PULSE_FLAG, PULSE_MAP, PULSE_RIDGE_FADE } from "../paint_const";
import { kStatic, knotUniformValues } from "../paint_model";
import { EXPLORE_ASH_ALPHA, EXPLORE_ASH_RGB, EXPLORE_CHAR_ALPHA, EXPLORE_CHAR_RGB, EXPLORE_DOT_AT, EXPLORE_DOT_R, EXPLORE_DOTS_SPAN, EXPLORE_EMBER_ALPHA, EXPLORE_EMBER_CORE_RGB, EXPLORE_EMBER_RGB } from "../explore_glsl";
import { kRimScale } from "../paint_math";
import { routeCorner, routeCubic } from "../junction_routes";
import { normArc, paintArcAt, sampleAtSafe } from "../ribbon/sampling";
import type { SplineSamples } from "../../geometry/spline_generator";
import { CUT_BIAS } from "../ribbon/crossing_gaps";
import { GF_TW } from "./gf_pack";
import { INH_FLAG, INH_FR } from "./gf_inherit";
import { GAP_BALL_ARC, GAP_EXIT_PAD, GAP_INH_NAMED_EASE, GAP_INH_TAPER_ARC, GAP_INH_TAPER_DEPTH, GAP_INH_TAPER_STEPS, GAP_MARCH_STEP, GAP_OPEN_END, GAP_OPEN_FULL, GAP_WEDGE_THETA, gapPointAt, lookValid, type GapSamples } from "./gf_gap";
// K1774 s2: the gap bake lives in gf_gap.ts (the gf build worker bakes it too); everything it exports, from here as before
export * from "./gf_gap";

export interface GfLookSource {
  kd: KData;
  kcv: KChain[];
  chainSamples: ({ positions: ArrayLike<number>; count: number } | null)[];
}

/** The colour steps per ctrl slot (the table holds LOOK_R + 1 texels a slot). */
export const LOOK_R = 8;

/** The look's mode numbers (renderer.threadLook: 0 fill, 1 border, 2 both). */
export type GfLookMode = 0 | 1 | 2;

/**
 * K1389 s2: whether the colours may have changed since the last call, without hashing KSTATIC: its revision
 * (paint_model's FloatRows bumps it on every write), its mirror, the chain count and the uniforms knotSection reads.
 * A change here still rebuilds only when lookKey's hash moved.
 */
export class GfLookGate {
  private rev = -1;
  private stat: Float32Array | null = null;
  private nC = -1;
  private u = new Float64Array(6).fill(NaN);
  changed(r: GfLookSource): boolean {
    const U = knotUniformValues();
    const K = kStatic();
    let ch = false;
    // a source whose stat is not the paint model's (a test's) has no revision: always ask the hash
    if (r.kd.stat !== K.data || K.rev !== this.rev || r.kd.stat !== this.stat || r.chainSamples.length !== this.nC) ch = true;
    this.rev = K.rev; this.stat = r.kd.stat; this.nC = r.chainSamples.length;
    const g = U.uKGamut ?? [];
    const vals = [U.uKBase?.[0] ?? 0, U.uKSect?.[0] ?? 0, g[0] ?? 0, g[1] ?? 0, g[2] ?? 0, g[3] ?? 0];
    for (let i = 0; i < 6; i++) if (!(this.u[i] === vals[i])) { ch = true; this.u[i] = vals[i]; }
    return ch;
  }
}

let keyView: Uint32Array | null = null;
const keyF = new Float32Array(1);
const keyU = new Uint32Array(keyF.buffer);
/** A hash of what the colour table reads (KSTATIC, the run base, the blend, the gamut, the chains' shape). */
export function lookKey(r: GfLookSource): number {
  const U = knotUniformValues();
  const S = r.kd.stat;
  if (!keyView || keyView.buffer !== S.buffer || keyView.byteOffset !== S.byteOffset || keyView.length !== S.length) keyView = new Uint32Array(S.buffer, S.byteOffset, S.length);
  let h = 2166136261;
  const W = keyView;
  for (let i = 0; i < W.length; i++) h = Math.imul(h ^ W[i], 16777619);
  for (const v of [U.uKBase?.[0] ?? 0, U.uKSect?.[0] ?? 0, ...(U.uKGamut ?? [])]) { keyF[0] = v; h = Math.imul(h ^ keyU[0], 16777619); }
  for (let ch = 0; ch < r.chainSamples.length; ch++) {
    const c = r.kcv[ch]; const sm = r.chainSamples[ch];
    h = Math.imul(h ^ (sm ? sm.count : -1), 16777619);
    h = Math.imul(h ^ (c ? c.nCtrl * 2 + (c.closed ? 1 : 0) : -1), 16777619);
    h = Math.imul(h ^ (c ? c.ch : -1), 16777619);
  }
  return h >>> 0;
}

export class GfLookTable {
  data = new Float32Array(GF_TW * 4);
  rows = 0;
  /** The colour texels (the size against the texture's cap). */
  nColors = 0;
  /** The position entries (samples, plus one a closed chain). */
  nPos = 0;
  ms = 0;
  /** Bumped when a build changes the data (the pass uploads on a change). */
  version = 0;
  private next = new Float32Array(0);
  private rgb = [0, 0, 0];

  /** Rebuild from the renderer's state (KSTATIC and the uniforms; no samples, no arcs); true when it changed. */
  build(r: GfLookSource): boolean {
    const t0 = performance.now();
    const U = knotUniformValues();
    const D = r.kd;
    const nC = r.chainSamples.length;
    const R = LOOK_R;
    let nCol = 0; let nPos = 0;
    for (let ch = 0; ch < nC; ch++) {
      if (!lookValid(r, ch)) continue;
      nCol += r.kcv[ch].nCtrl * (R + 1);
      nPos += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    }
    // one texel spare: the last colour's right neighbour is fetched at weight 0
    const rows = Math.max(1, Math.ceil((nC + nCol + 1) / GF_TW));
    const len = rows * GF_TW * 4;
    if (this.next.length < len) this.next = new Float32Array(len);
    const d = this.next;
    d.fill(0, 0, len);
    const rgb = this.rgb;
    let O = nC; let pb = 0;
    for (let ch = 0; ch < nC; ch++) {
      const h = 4 * ch;
      if (!lookValid(r, ch)) continue;
      const c = r.kcv[ch]; const n = c.nCtrl; const count = r.chainSamples[ch]!.count;
      d[h] = O; d[h + 1] = pb; d[h + 2] = count; d[h + 3] = c.closed ? 1 : 0;
      for (let sl = 0; sl < n; sl++) {
        for (let i = 0; i <= R; i++) {
          // an open chain ends at its last control: its last slot holds that colour
          let ctrl = i < R ? sl + i / R : sl + 1 - 1e-9;
          if (!c.closed) ctrl = Math.min(ctrl, n - 1);
          knotSection(D, U, c, ctrl, rgb);
          const o = 4 * (O + sl * (R + 1) + i);
          d[o] = Number.isFinite(rgb[0]) ? rgb[0] : 0;
          d[o + 1] = Number.isFinite(rgb[1]) ? rgb[1] : 0;
          d[o + 2] = Number.isFinite(rgb[2]) ? rgb[2] : 0;
          d[o + 3] = 1;
        }
      }
      O += n * (R + 1);
      pb += count + (c.closed ? 1 : 0);
    }
    let same = rows === this.rows && this.data.length >= len;
    if (same) for (let i = 0; i < len; i++) if (this.data[i] !== d[i]) { same = false; break; }
    if (!same) {
      if (this.data.length < len) this.data = new Float32Array(len);
      this.data.set(d.subarray(0, len));
      this.rows = rows;
      this.version++;
    }
    this.nColors = nCol;
    this.nPos = nPos;
    this.ms = performance.now() - t0;
    return !same;
  }

  /**
   * Each pass vertex's place in its chain's colours (slot * (LOOK_R + 1) + fraction * LOOK_R) from r's current arcs, in
   * build()'s layout (a closed chain repeats its first). paint_math kCtrlOfArc's map, as a walk: the sample's arc
   * k * arcPer (kSectionAtArc's), the largest slot whose arc is at or before it, the clamped fraction to the next.
   */
  positions(r: GfLookSource, out?: Float32Array): Float32Array {
    const D = r.kd; const G = D.geom;
    const nC = r.chainSamples.length;
    const R = LOOK_R;
    let nPos = 0;
    for (let ch = 0; ch < nC; ch++) if (lookValid(r, ch)) nPos += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    // whole rows of the pass's R32F texture
    const len = Math.max(1, Math.ceil(nPos / GF_TW)) * GF_TW;
    const P = out && out.length >= len ? out : new Float32Array(len);
    let pb = 0;
    for (let ch = 0; ch < nC; ch++) {
      if (!lookValid(r, ch)) continue;
      const c = r.kcv[ch]; const n = c.nCtrl; const count = r.chainSamples[ch]!.count;
      const total = G[c.geom * 4]; const arcPer = G[c.geom * 4 + 1];
      let slot = 0;
      for (let k = 0; k < count; k++) {
        const a = k * arcPer;
        while (slot < n - 1 && kCA(D, c, slot + 1) <= a) slot++;
        const a0 = kCA(D, c, slot);
        const a1 = slot < n - 1 ? kCA(D, c, slot + 1) : total;
        const f = a1 > a0 ? Math.max(0, Math.min(1, (a - a0) / (a1 - a0))) : 0;
        const v = slot * (R + 1) + f * R;
        P[pb + k] = Number.isFinite(v) ? v : 0;
      }
      // The pass's vertex k is the field scene's KEPT sample k (scene_export mapChain drops a sample equal to the last
      // kept one, and a ring's last kept one equal to its first): compact to the kept samples, then fill the chain's
      // tail with its end (open: the clamp) or its wrap (closed: the closing vertex is sample 0).
      const xy = r.chainSamples[ch]!.positions;
      let kv = 0; let l = -1;
      for (let k = 0; k < count; k++) {
        if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) continue;
        P[pb + kv++] = P[pb + k]; l = k;
      }
      if (c.closed && kv > 1 && xy[2 * l] === xy[0] && xy[2 * l + 1] === xy[1]) kv--;
      const end = count + (c.closed ? 1 : 0);
      const pad = c.closed ? P[pb] : P[pb + kv - 1];
      for (let k = kv; k < end; k++) P[pb + k] = pad;
      pb += end;
    }
    return P;
  }
}

/**
 * K1405: the gold traveled path under the look. GfPaintTable bakes the fabric's paint declaration
 * (RibbonRenderer.setPaint's traveled spans and junction caps - walked gold, and in trail mode
 * trail_paint's fading spans, which arrive as the same spans) to one gold amount per kept sample,
 * in GfLookTable.positions' layout (same chains, same duplicate compaction, same end pad), from
 * paint_math kPaintAt's SPAN/CAP rules at zero pixel ramp (spans assign in declaration order,
 * caps never darken, in goldUOf's order). Pulse arms, the hover rim and the telegraph are not
 * baked: they animate off uniforms today's shader reads per frame. gf_app snapshots the values
 * with each tables build (they follow the samples' arcs, like the look positions) and re-snapshots
 * when paintKey moves, so a walk's gold lands the frame the declaration changes.
 */
export interface GfPaintSpan { chain: number; c0: number; c1: number; p0?: number; p1?: number }
export interface GfPaintCap { chain: number; ctrl: number; radius: number; p?: number }
export interface GfPaintSource extends GfLookSource {
  paintSpans: readonly GfPaintSpan[];
  paintCaps: readonly GfPaintCap[];
  // K1414: the arms of routed junctions ("chain:slot", paint_state's routedArms):
  // their caps are dropped, as writePaintItems drops them (the band decides).
  routedArms?: ReadonlySet<string>;
}

// paint_math's goldUOf and ringDist, mirrored (ordering only, as there).
function paintGoldU(p: number): number {
  return p >= 1 ? 121 / 256 : p <= 0 ? 115 / 256 : (115 + 6 * p) / 256;
}
function paintRingDist(a: number, b: number, total: number, closed: boolean): number {
  let d = Math.abs(a - b);
  if (closed) d = Math.min(d, total - d);
  return d;
}

/** A hash of the paint declaration the table bakes (spans, then caps, in declaration order). */
export function paintKey(r: { paintSpans: readonly GfPaintSpan[]; paintCaps: readonly GfPaintCap[]; routedArms?: ReadonlySet<string> }): number {
  let h = 2166136261;
  const mix = (v: number): void => { keyF[0] = v; h = Math.imul(h ^ keyU[0], 16777619); };
  mix(r.paintSpans.length); mix(r.paintCaps.length);
  for (const s of r.paintSpans) { mix(s.chain); mix(s.c0); mix(s.c1); mix(s.p0 ?? 1); mix(s.p1 ?? 1); }
  for (const c of r.paintCaps) { mix(c.chain); mix(c.ctrl); mix(c.radius); mix(c.p ?? 1); }
  if (r.routedArms) { mix(r.routedArms.size); for (const a of r.routedArms) { const i = a.indexOf(":"); mix(Number(a.slice(0, i))); mix(Number(a.slice(i + 1))); } }
  return h >>> 0;
}

/** Chain c's baked gold at segment k and fraction u (the GLSL lkPaint's twin; paintPAt in tests). */
export function paintPAt(V: ArrayLike<number>, b: number, n: number, closed: boolean, k: number, u: number): number {
  const last = closed ? n : n - 1;
  if (k < 0) { k = 0; u = 0; }
  if (k >= last) { k = last; u = 0; }
  const A = V[b + k];
  const B = V[b + Math.min(k + 1, last)];
  return A + (B - A) * u;
}

/** A walk ctrl's particle slot on its chain (paint_state routeArmSlot): wrapped on closed chains, clamped on open ones. */
export function paintSlot(c: { nCtrl: number; closed: boolean }, ctrl: number): number {
  const len = c.nCtrl;
  if (!(len > 0)) return -1;
  const s = Math.round(ctrl);
  return c.closed ? ((s % len) + len) % len : Math.max(0, Math.min(len - 1, s));
}

export class GfPaintTable {
  /** The baked entries (samples, plus one a closed chain), in positions()' layout. */
  nPos = 0;
  ms = 0;
  private tmp = new Float32Array(0);

  /** Each kept sample's gold amount from the declaration, in GfLookTable.positions' layout. */
  values(r: GfPaintSource, out?: Float32Array): Float32Array {
    const t0 = performance.now();
    const D = r.kd;
    const G = D.geom;
    const nC = r.chainSamples.length;
    const spans: GfPaintSpan[][] = Array.from({ length: nC }, () => []);
    const caps: GfPaintCap[][] = Array.from({ length: nC }, () => []);
    for (const s of r.paintSpans) if (s.chain >= 0 && s.chain < nC) spans[s.chain].push(s);
    for (const c of r.paintCaps) if (c.chain >= 0 && c.chain < nC) caps[c.chain].push(c);
    let nPos = 0;
    for (let ch = 0; ch < nC; ch++) if (lookValid(r, ch)) nPos += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    const len = Math.max(1, Math.ceil(nPos / GF_TW)) * GF_TW;
    const V = out && out.length >= len ? out : new Float32Array(len);
    V.fill(0, 0, len);
    let pb = 0;
    for (let ch = 0; ch < nC; ch++) {
      if (!lookValid(r, ch)) continue;
      const c = r.kcv[ch];
      const count = r.chainSamples[ch]!.count;
      const total = G[c.geom * 4];
      const arcPer = G[c.geom * 4 + 1];
      if (this.tmp.length < count) this.tmp = new Float32Array(count);
      const tmp = this.tmp;
      const ss = spans[ch];
      const cc = caps[ch];
      const routed = r.routedArms;
      for (let k = 0; k < count; k++) {
        const arc = k * arcPer;
        let p = 0;
        for (const s of ss) {
          const a0 = kArcOfCtrl(D, c, s.c0);
          const a1 = kArcOfCtrl(D, c, s.c1);
          const wraps = c.closed && a1 <= a0 && s.c1 > s.c0;
          const inside = wraps ? arc >= a0 || arc <= a1 : arc >= a0 && arc <= a1;
          if (!inside) continue;
          const p0 = s.p0 ?? 1;
          const p1 = s.p1 ?? 1;
          if (p0 < 1 || p1 < 1) {
            const spanLen = Math.max(wraps ? total - a0 + a1 : a1 - a0, 1e-9);
            const da = wraps && arc < a0 ? total - a0 + arc : arc - a0;
            const t = Math.min(1, Math.max(0, da / spanLen));
            p = p0 + (p1 - p0) * t;
          } else p = 1;
        }
        for (const cap of cc) {
          // K1414: a routed junction's caps are dropped (writePaintItems); its band decides
          if (routed && routed.has(cap.chain + ":" + paintSlot(c, cap.ctrl))) continue;
          const pc = cap.p ?? 1;
          if (!(paintGoldU(pc) > paintGoldU(p))) continue;
          const d = paintRingDist(arc, kArcOfCtrl(D, c, cap.ctrl), total, c.closed);
          if (d <= cap.radius) p = pc;
        }
        tmp[k] = p;
      }
      // compact to the kept samples and pad the tail, exactly as positions() does
      const xy = r.chainSamples[ch]!.positions;
      let kv = 0;
      let l = -1;
      for (let k = 0; k < count; k++) {
        if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) continue;
        V[pb + kv++] = tmp[k];
        l = k;
      }
      if (c.closed && kv > 1 && xy[2 * l] === xy[0] && xy[2 * l + 1] === xy[1]) kv--;
      const end = count + (c.closed ? 1 : 0);
      const pad = c.closed ? V[pb] : V[pb + kv - 1];
      for (let k = kv; k < end; k++) V[pb + k] = pad;
      pb += end;
    }
    this.nPos = nPos;
    this.ms = performance.now() - t0;
    return V;
  }
}

/**
 * K1500 (26K): the marker discs' gap for gf - today's marker slots (ribbon/crossing_gaps.ts
 * renderMarkerGaps): a start/exit disc is an over pass whose polyline is its centre point, hiding its
 * thread inside (radius + margin) and fading it back over fadeLength radially (sin 1), inside a window
 * marched along the thread to where the centreline clears radius + margin + fade + both half-widths.
 * gf's look had no port of it, so the thread stayed crisp at every fadeLength. Two vec4s a disc ride as
 * uniforms (uMkA/uMkB, at most GF_MARKER_SLOTS): A = (centreX, centreY, radius, chain),
 * B = (centreArc, winNeg, winPos, total | 0 open); chain -1 = no disc.
 */
export interface GfMarkerSource extends GfLookSource {
  markers: readonly { chain: number; ctrl: number; radius: number }[];
  fillHalf: number; margin: number; fade: number;
  // today's fan flank reach (joinery.ts FILLET_REACH_PER_HALF and the cusp slider) and, per chain, its
  // junction arcs and under-crossing arcs, for the fan clip in gfMarkerUniforms
  cuspRadius: number;
  junctionArcs: readonly (readonly number[] | undefined)[];
  underArcs: readonly (readonly number[] | undefined)[];
}
export interface GfMarkerUniforms { a: Float32Array; b: Float32Array }
export const GF_MARKER_SLOTS = 4;

/** renderMarkerGaps' winOf (both directions): arc along the thread until it clears exitD from the centre. */
export function markerWindow(S: GapSamples, center: number, cx: number, cy: number, exitD: number): [number, number] {
  const pt = { x: 0, y: 0 };
  const winOf = (dir: number): number => {
    const cap = S.closed ? S.total / 4 : dir > 0 ? S.total - center : center;
    for (let s = 0; ; s += GAP_MARCH_STEP) {
      const sc = Math.min(s, cap);
      gapPointAt(S, center + dir * sc, pt);
      if (Math.hypot(pt.x - cx, pt.y - cy) >= exitD) return Math.min(cap, sc + GAP_MARCH_STEP);
      if (sc >= cap) return cap;
    }
  };
  return [winOf(-1), winOf(1)];
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Today's marker cut (gap_mask.ts gapKeepAt, the n <= 1 branch): at radial distance d from the centre, arc offset off in the window. */
export function markerCutAt(d: number, radius: number, off: number, winNeg: number, winPos: number, margin: number, fade: number, pxW: number): number {
  const m = Math.min(off + winNeg, winPos - off);
  if (m <= -pxW) return 0;
  const inWin = clamp01(m / pxW + 0.5);
  const e = d - radius - margin;
  let k = clamp01((e + 0.5 * pxW) / Math.max(fade, pxW));
  k = k * k * (3 - 2 * k);
  let fs = clamp01(m / Math.max(0.5 * fade, pxW));
  fs = 1 + (fs * fs * (3 - 2 * fs) - 1) * clamp01(e / pxW);
  return (1 - k) * inWin * fs;
}

/**
 * Today's fan flank reach along an arm (joinery.ts armReach): the full reach L, capped by the arm's
 * domain, and stopped a fillHalf short of the arm's nearest under-gap (never below 0.3 L).
 */
export function markerArmReach(L: number, domain: number, near: number, fillHalf: number): number {
  const dom = Math.min(L, Math.max(L * 0.3, domain));
  return Math.min(dom, Math.max(L * 0.3, near - fillHalf));
}

/** The discs' look uniforms from the renderer's occluders, in the installed samples' frame. */
export function gfMarkerUniforms(r: GfMarkerSource): GfMarkerUniforms {
  const a = new Float32Array(GF_MARKER_SLOTS * 4);
  const b = new Float32Array(GF_MARKER_SLOTS * 4);
  for (let i = 0; i < GF_MARKER_SLOTS; i++) a[i * 4 + 3] = -1;
  const D = r.kd;
  const G = D.geom;
  const pt = { x: 0, y: 0 };
  let n = 0;
  for (const mk of r.markers) {
    if (n >= GF_MARKER_SLOTS) break;
    const ch = mk.chain;
    if (ch < 0 || ch >= r.chainSamples.length || !lookValid(r, ch)) continue;
    const c = r.kcv[ch];
    const sm = r.chainSamples[ch]!;
    const S: GapSamples = { positions: sm.positions, count: sm.count, closed: c.closed, total: G[c.geom * 4], arcPer: G[c.geom * 4 + 1] };
    const center = kArcOfCtrl(D, c, mk.ctrl);
    gapPointAt(S, center, pt);
    const exitD = mk.radius + r.margin + r.fade + r.fillHalf * 2 + GAP_EXIT_PAD;
    let [winNeg, winPos] = markerWindow(S, center, pt.x, pt.y, exitD);
    // Fan clip: today's fan material (silhouette gap only) replaces the ribbon inside a junction fan's
    // flank reach, so the marker fade never shows there - clip the window at each fan's near edge.
    const L = r.fillHalf * 1.25 * r.cuspRadius;
    if (L > 0) {
      const jns = [...(r.junctionArcs[ch] ?? [])].sort((x, y) => x - y);
      const unds = r.underArcs[ch] ?? [];
      for (const J of jns) {
        // the arm from J toward the disc: its domain runs to the next junction or the chain's end
        const discDir = center >= J ? 1 : -1;
        let domain = discDir > 0 ? S.total - J : J;
        for (const J2 of jns) {
          if (J2 === J) continue;
          const d2 = (J2 - J) * discDir;
          if (d2 > 0 && d2 < domain) domain = d2;
        }
        let near = Infinity;
        for (const U of unds) {
          const dU = (U - J) * discDir;
          if (dU > 0 && dU <= domain && dU < near) near = dU;
        }
        const reach = markerArmReach(L, domain, near, r.fillHalf);
        const side = Math.max(0, Math.abs(J - center) - reach);
        if (J >= center) winPos = Math.min(winPos, side);
        else winNeg = Math.min(winNeg, side);
      }
    }
    a.set([pt.x, pt.y, mk.radius, ch], n * 4);
    b.set([center, winNeg, winPos, c.closed ? S.total : 0], n * 4);
    n++;
  }
  return { a, b };
}

/**
 * K1414 part 2 (24C): the pulses and the telegraph under the look. Their geometry is baked per kept
 * sample in the look positions' layout (three RGBA texels a sample, GfDynTable); the animated clocks
 * (paint_glsl kPulseCrest's uniforms, the telegraph's strength and riding spot) stay uniforms, so the
 * gf shader evaluates the trains per pixel exactly as paint_math kPaintAt does at the label's foot.
 * Texel 0 (pulse): (gA, gB, flags, endWin) - gA = dist0 + d along the arm, gB a two-ended arm's far
 * field, flags 1 inward / 2 hovered / 4 two / 8 inwardB / 16 present, endWin the far-end window.
 * Texels 1-2 (telegraph): (u, u0, u1, alpha), (gap0, gap1, fade0, fade1) in unwrapped arc; a negative
 * fade marks the end that rides uTeleAtU (gf_app reduces the spot's ctrl to this frame's arc).
 * Texel 3 (K1447): (fanD, born, psi, pf) - fanD the sample's arc distance from the junction end its
 * crest comes from (d, or span - d for a two-ended arm's far end); the border fan gate reads it.
 * K1139 light-on: born the row's fade start on the fade clock (0 = none), psi a one-ended row's
 * ghost (or OUT) raw offset, pf its PULSE_FLAG bits (XF, GHOST, GHOST_IN, OUT, WALK), as today's
 * KPAINT row (paint_state matchPulseRows).
 * K1139 flip gap: a row with a ghost map (gc, ga: its old distance is gc + ga gA) sets pf's MAP
 * (and MAP_NEG for ga -1) and carries gc above pf's bit 11: pf + 4096 round((gc - GF_MAP_LO) 8).
 */
export interface GfPulseArm { chain: number; cJunction: number; cFar: number; inward: boolean; hovered: boolean; dist0?: number; cont?: boolean; two?: boolean; dB?: number; inwardB?: boolean; born?: number; fx?: number; psi?: number; walk?: boolean; gc?: number; ga?: number }
// K1139 flip gap: gc's packing in the pulse texel's pf (12 bits above PULSE_MAP.UNIT, 1/8 world,
// so pf stays under 2^24 and int(pf + 0.5) is exact).
const GF_MAP_LO = -256;
const GF_MAP_RES = 8;
const GF_MAP_MAX = 4095;
export interface GfTelePiece { chain: number; c0: number; c1: number; alpha: number; j0: boolean; j1: boolean; ride?: 0 | 1 }
export interface GfDynSource extends GfPaintSource {
  paintPulses: readonly GfPulseArm[];
  paintTele: readonly GfTelePiece[] | null;
  /** paint_state rimGap(): the junction web's reach a telegraph junction end skips. */
  teleGap: number;
}
// paint_state.ts's telegraph end fades (world arc); a junction end's fade past the web's reach.
const TELE_JUNCTION_FADE = 0.2;
const TELE_MID_FADE = 0.3;

const dynSmooth = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** A hash of the pulse/telegraph declaration the dyn table bakes (declaration order). */
export function dynKey(r: { paintPulses: readonly GfPulseArm[]; paintTele: readonly GfTelePiece[] | null; teleGap: number }): number {
  let h = 2166136261;
  const mix = (v: number): void => { keyF[0] = v; h = Math.imul(h ^ keyU[0], 16777619); };
  mix(r.paintPulses.length); mix(r.paintTele?.length ?? -1); mix(r.teleGap);
  for (const p of r.paintPulses) { mix(p.chain); mix(p.cJunction); mix(p.cFar); mix(p.dist0 ?? 0); mix(p.dB ?? 0); mix((p.inward ? 1 : 0) | (p.hovered ? 2 : 0) | (p.cont ? 4 : 0) | (p.two ? 8 : 0) | (p.inwardB ? 16 : 0)); mix(p.born ?? 0); mix(p.psi ?? 0); mix((p.fx ?? 0) | (p.walk ? PULSE_FLAG.WALK : 0)); if (p.gc !== undefined) { mix(p.gc); mix(p.ga ?? 1); } }
  for (const t of r.paintTele ?? []) { mix(t.chain); mix(t.c0); mix(t.c1); mix(t.alpha); mix((t.j0 ? 1 : 0) | (t.j1 ? 2 : 0) | ((t.ride ?? -1) + 1) * 4); }
  return h >>> 0;
}

/** The pulse clocks reduced to numbers (paint_model knotUniformValues: uKPulse, uKReach, uKPaint.w, uKHead). */
export interface DynUniforms { travelIn: number; travelOut: number; spacing: number; fadeIn: number; reach: number; reachFade: number; hoverBreath: number; head: number; fadeClock?: number; dot?: number }

/** K1139 light-on: a distance from the head as one from a move's dot (paint_math kDotDist). */
function dynDotDist(x: number, pf: number, U: DynUniforms): number {
  const dot = U.dot ?? 0;
  return (pf & PULSE_FLAG.WALK) !== 0 ? Math.abs(x - dot) : (pf & PULSE_FLAG.OUT) !== 0 ? x : x + dot;
}

/** One crest train's bump at raw phase raw (paint_math kCrestBump; the shader's lkBump). */
function dynCrestBump(raw: number, dG: number, pf: number, U: DynUniforms): number {
  const C = PAINT_CONST;
  const s = U.spacing;
  const ph = raw - s * Math.floor(raw / s);
  const dist = Math.min(ph, s - ph);
  const dC = dynDotDist(Math.max(0, dG - (ph <= s - ph ? ph : ph - s)), pf, U);
  return Math.max(0, 1 - dist / C.CREST_WIDTH) * (U.head > 0.5 ? 1 : Math.min(1, dC / C.CREST_RAMP));
}

/** CPU twin of the look shader's lkXF crest form (lkCrest until K1456 S17; paint_math kPulseCrest, the non-prototype look). K1139
 * light-on: pf, born and psi are the row's fade across a move (texel 3's .w, .y, .z). */
export function dynPulseCrest(dG: number, inward: boolean, hovered: boolean, endWin: number, bumpK: number, U: DynUniforms, pf = 0, born = 0, psi = 0): number {
  const C = PAINT_CONST;
  const dF = dynDotDist(dG, pf, U);
  const rf = Math.max(U.reachFade, 1e-4);
  const reachWin = 1 - dynSmooth((dF - (U.reach - rf)) / rf);
  const f = born > 0.5 ? dynSmooth(((U.fadeClock ?? 0) - born) / C.PULSE_FADE_IN) : 1;
  const isXf = (pf & PULSE_FLAG.XF) !== 0;
  const isOut = (pf & PULSE_FLAG.OUT) !== 0;
  const whole = isXf ? 1 : isOut ? 1 - f : f;
  if (hovered) return endWin * U.hoverBreath * reachWin * whole;
  let bump = dynCrestBump((inward ? dG + U.travelIn : dG - U.travelOut) + (isOut ? psi : 0), dG, pf, U) * bumpK;
  if (isXf) {
    const g = (pf & PULSE_FLAG.GHOST) !== 0 ? dynCrestBump(dG + ((pf & PULSE_FLAG.GHOST_IN) !== 0 ? U.travelIn : -U.travelOut) + psi, dG, pf, U) : 0;
    bump = g + (bump - g) * f;
  }
  const fl = (C.PULSE_FLOOR + C.PULSE_CORE_BOOST * Math.max(0, 1 - dF / C.PULSE_CORE_RADIUS)) * Math.max(0, 1 - dF / C.PULSE_FLOOR_REACH);
  return Math.min(1, (fl + bump * 0.9) * endWin) * U.fadeIn * reachWin * whole;
}

const dynReach = (x: number, U: DynUniforms): number => { const rf = Math.max(U.reachFade, 1e-4); return 1 - dynSmooth((x - (U.reach - rf)) / rf); };
const dynFloor = (x: number): number => { const C = PAINT_CONST; return (C.PULSE_FLOOR + C.PULSE_CORE_BOOST * Math.max(0, 1 - x / C.PULSE_CORE_RADIUS)) * Math.max(0, 1 - x / C.PULSE_FLOOR_REACH); };

/** K1139 flip gap: CPU twin of the look shader's lkXF (paint_math kPulseXF). A MAPPED XF row
 * crossfades the old light at its old distance xO with the new one windowed at dG, its floor
 * following the dot; any other row is dynPulseCrest's. */
export function dynPulseXF(dG: number, inward: boolean, hovered: boolean, endWin: number, bumpK: number, U: DynUniforms, pf: number, born: number, psi: number, xO: number): number {
  if ((pf & PULSE_FLAG.MAP) === 0 || (pf & PULSE_FLAG.XF) === 0) return dynPulseCrest(dG, inward, hovered, endWin, bumpK, U, pf, born, psi);
  const f = born > 0.5 ? dynSmooth(((U.fadeClock ?? 0) - born) / PAINT_CONST.PULSE_FADE_IN) : 1;
  const dF = dynDotDist(dG, pf, U);
  const wO = dynReach(xO, U);
  const wN = dynReach(dG, U);
  if (hovered) return endWin * U.hoverBreath * (wO + (wN - wO) * f);
  const g = (pf & PULSE_FLAG.GHOST) !== 0 ? dynCrestBump(dG + ((pf & PULSE_FLAG.GHOST_IN) !== 0 ? U.travelIn : -U.travelOut) + psi, xO, PULSE_FLAG.OUT, U) : 0;
  const n = dynCrestBump(inward ? dG + U.travelIn : dG - U.travelOut, dG, pf, U) * bumpK;
  const tO = Math.min(1, (dynFloor(xO) + g * 0.9) * endWin) * wO;
  const tN = Math.min(1, (dynFloor(dF) + n * 0.9) * endWin) * wN;
  return (tO + (tN - tO) * f) * U.fadeIn;
}

/** CPU twin of the look shader's lkPulse over one baked pulse texel (gA, gB, flags, endWin) and
 * texel 3's light-on fields (born, psi, pf; pf as baked, gc above its bit 11). */
export function dynPulseV(gA: number, gB: number, flags: number, endWin: number, U: DynUniforms, born = 0, psi = 0, pfRaw = 0): number {
  if (!(flags & 16)) return 0;
  const inward = (flags & 1) !== 0;
  const hovered = (flags & 2) !== 0;
  const pq = Math.round(pfRaw);
  const pf = pq & (PULSE_MAP.UNIT - 1);
  const gc = Math.floor(pq / PULSE_MAP.UNIT) / GF_MAP_RES + GF_MAP_LO;
  const xO = (pf & PULSE_FLAG.MAP_NEG) !== 0 ? gc - gA : gc + gA;
  let v: number;
  if (flags & 4) {
    const bK = Math.min(1, Math.abs(gA - gB) * (0.5 / PULSE_RIDGE_FADE));
    // Light-on stage 2: an XF row's ghost runs along gA (paint_math kPulseV2).
    const xf = (pf & PULSE_FLAG.XF) !== 0;
    v = gA <= gB ? dynPulseXF(gA, inward, hovered, 1, bK, U, pf, born, xf ? psi : 0, xO) : dynPulseXF(gB, (flags & 8) !== 0, hovered, 1, bK, U, pf, born, xf ? psi + gA - gB : 0, xO);
  } else v = dynPulseXF(gA, inward, hovered, endWin, 1, U, pf, born, psi, xO);
  return v > PAINT_CONST.PULSE_MIN_V ? v : 0;
}

/**
 * CPU twin of the look shader's border indication (lkHiC / lkHiA, K1425): today's
 * border hi over an empty base (ribbon_shader: kComposePaintAcross over black,
 * then the telegraph and rim overs) and its coverage (the strongest of the gold
 * amount, the pulse, the scaled telegraph and the rim). teleT is the telegraph
 * field already scaled by its strength (lkTele x uTeleU.w, no across shaping:
 * today's hi branch composes the telegraph unshaped).
 */
export function lookHi(gold: ArrayLike<number>, gp: number, pulseCol: ArrayLike<number>, pulseV: number, teleCol: ArrayLike<number>, teleT: number, hov: ArrayLike<number>, rimV: number): [number, number, number, number] {
  const kb = PAINT_CONST.K_BAND;
  let r = gold[0] * gp, g = gold[1] * gp, b = gold[2] * gp;
  if (pulseV > 0) {
    const w = kb * Math.min(1, Math.max(0, pulseV));
    r += (pulseCol[0] - r) * w; g += (pulseCol[1] - g) * w; b += (pulseCol[2] - b) * w;
  }
  if (teleT > 0) {
    const k = Math.min(1, Math.max(0, teleT));
    r += (teleCol[0] - r) * k; g += (teleCol[1] - g) * k; b += (teleCol[2] - b) * k;
  }
  if (rimV > 0) {
    const w = kb * Math.min(1, Math.max(0, rimV));
    r += (hov[0] - r) * w; g += (hov[1] - g) * w; b += (hov[2] - b) * w;
  }
  return [r, g, b, Math.min(1, Math.max(0, Math.max(gp, pulseV, rimV, teleT)))];
}

/** CPU twin of the look shader's lkTele over the baked telegraph texels; atU = the riding end's arc. */
export function dynTeleG(u: number, u0: number, u1: number, alpha: number, gap0: number, gap1: number, fade0: number, fade1: number, atU: number): number {
  const e0 = fade0 < 0 ? atU : u0;
  const e1 = fade1 < 0 ? atU : u1;
  if (!(alpha > 0) || u < e0 || u > e1) return 0;
  const hl = 0.5 * (e1 - e0);
  const f0 = Math.min(Math.max(PAINT_CONST.RIM_END_SHARE * (hl - gap0), 1e-4), Math.max(Math.abs(fade0), 1e-4));
  const f1 = Math.min(Math.max(PAINT_CONST.RIM_END_SHARE * (hl - gap1), 1e-4), Math.max(Math.abs(fade1), 1e-4));
  return alpha * Math.min(dynSmooth((u - e0 - gap0) / f0), dynSmooth((e1 - u - gap1) / f1));
}

export class GfDynTable {
  /** The baked entries (samples, plus one a closed chain), in positions()' layout. */
  nPos = 0;
  ms = 0;
  /** The riding telegraph piece's chain and frame (gf_app turns its spot ctrl into an arc); -1 = none. */
  rideChain = -1;
  rideA0 = 0;
  rideTotal = 0;
  rideClosed = false;
  private tmp = new Float32Array(0);

  /** Each kept sample's pulse + telegraph geometry (3 RGBA texels a sample), in GfLookTable.positions' layout. */
  values(r: GfDynSource, out?: Float32Array): Float32Array {
    const t0 = performance.now();
    const D = r.kd;
    const G = D.geom;
    const nC = r.chainSamples.length;
    const pulses: GfPulseArm[][] = Array.from({ length: nC }, () => []);
    const tele: GfTelePiece[][] = Array.from({ length: nC }, () => []);
    for (const p of r.paintPulses) if (p.chain >= 0 && p.chain < nC) pulses[p.chain].push(p);
    for (const t of r.paintTele ?? []) if (t.chain >= 0 && t.chain < nC) tele[t.chain].push(t);
    this.rideChain = -1;
    for (const t of r.paintTele ?? []) {
      if (t.ride === undefined || t.chain < 0 || t.chain >= nC || !lookValid(r, t.chain)) continue;
      const c = r.kcv[t.chain];
      this.rideChain = t.chain;
      this.rideA0 = kArcU(D, c, t.c0);
      this.rideTotal = G[c.geom * 4];
      this.rideClosed = c.closed;
      break;
    }
    let nPos = 0;
    for (let ch = 0; ch < nC; ch++) if (lookValid(r, ch)) nPos += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    const rows = Math.max(1, Math.ceil((nPos * 4) / GF_TW));
    const len = rows * GF_TW * 4;
    const V = out && out.length >= len ? out : new Float32Array(len);
    V.fill(0, 0, len);
    let pb = 0;
    for (let ch = 0; ch < nC; ch++) {
      if (!lookValid(r, ch)) continue;
      const c = r.kcv[ch];
      const count = r.chainSamples[ch]!.count;
      const total = G[c.geom * 4];
      const arcPer = G[c.geom * 4 + 1];
      if (this.tmp.length < count * 16) this.tmp = new Float32Array(count * 16);
      const tmp = this.tmp;
      tmp.fill(0, 0, count * 16);
      const pp = pulses[ch];
      const tt = tele[ch];
      const gap = r.teleGap;
      for (let k = 0; k < count; k++) {
        const arc = k * arcPer;
        const o = k * 16;
        // pulses: the last covering arm wins, as kPaintAt overwrites the band (paint_math PULSE)
        for (const p of pp) {
          const aJ = kArcOfCtrl(D, c, p.cJunction);
          const aF = kArcOfCtrl(D, c, p.cFar);
          let span: number;
          let d: number;
          if (c.closed) {
            const dirPos = p.cFar > p.cJunction;
            const uJ = kArcU(D, c, p.cJunction);
            const uF = kArcU(D, c, p.cFar);
            span = dirPos ? uF - uJ : uJ - uF;
            if (span <= 1e-6) continue;
            d = kWrap(dirPos ? arc - aJ : aJ - arc, total);
          } else {
            const dirPos = aF >= aJ;
            span = Math.abs(aF - aJ);
            if (span <= 1e-6) continue;
            d = dirPos ? arc - aJ : aJ - arc;
          }
          if (d < 0 || d > span) continue;
          const gA = (p.dist0 ?? 0) + d;
          tmp[o] = gA;
          tmp[o + 1] = p.two ? (p.dB ?? 0) + span - d : gA;
          tmp[o + 2] = (p.inward ? 1 : 0) | (p.hovered ? 2 : 0) | (p.two ? 4 : 0) | (p.two && p.inwardB ? 8 : 0) | 16;
          tmp[o + 3] = p.cont ? 1 : Math.min(1, Math.max(0, (span - d) / PAINT_CONST.PULSE_END_WINDOW));
          tmp[o + 12] = p.two ? (gA <= (p.dB ?? 0) + span - d ? d : span - d) : d;
          tmp[o + 13] = p.born ?? 0;
          tmp[o + 14] = p.psi ?? 0;
          tmp[o + 15] = (p.fx ?? 0) | (p.walk ? PULSE_FLAG.WALK : 0);
          // K1139 flip gap: the ghost map (old distance gc + ga gA) rides pf's MAP bits and gc above bit 11
          if (p.gc !== undefined) {
            const gq = Math.min(GF_MAP_MAX, Math.max(0, Math.round((p.gc - GF_MAP_LO) * GF_MAP_RES)));
            tmp[o + 15] += PULSE_FLAG.MAP + ((p.ga ?? 1) < 0 ? PULSE_FLAG.MAP_NEG : 0) + PULSE_MAP.UNIT * gq;
          }
        }
        // telegraph: the strongest piece at the sample wins, as kPaintAt takes the max (paint_math TELE)
        let bestG = -1;
        for (const t of tt) {
          if (!(t.c1 > t.c0)) continue;
          const a0 = kArcU(D, c, t.c0);
          const a1 = kArcU(D, c, t.c1);
          let u = arc;
          if (c.closed) u = a0 + kWrap(arc - a0, total);
          if (u < a0 || u > a1) continue;
          const gap0 = t.j0 ? gap : 0;
          const gap1 = t.j1 ? gap : 0;
          const f0s = t.ride === 0 ? -TELE_MID_FADE : t.j0 ? TELE_JUNCTION_FADE : TELE_MID_FADE;
          const f1s = t.ride === 1 ? -TELE_MID_FADE : t.j1 ? TELE_JUNCTION_FADE : TELE_MID_FADE;
          const g = dynTeleG(u, a0, a1, t.alpha, gap0, gap1, f0s, f1s, t.ride === 0 ? a0 : a1);
          if (g <= bestG) continue;
          bestG = g;
          tmp[o + 4] = u; tmp[o + 5] = a0; tmp[o + 6] = a1; tmp[o + 7] = t.alpha;
          tmp[o + 8] = gap0; tmp[o + 9] = gap1; tmp[o + 10] = f0s; tmp[o + 11] = f1s;
        }
      }
      // compact to the kept samples and pad the tail, exactly as positions() does
      const xy = r.chainSamples[ch]!.positions;
      let kv = 0;
      let l = -1;
      for (let k = 0; k < count; k++) {
        if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) continue;
        const so = (pb + kv) * 16;
        const ko = k * 16;
        for (let j = 0; j < 16; j++) V[so + j] = tmp[ko + j];
        kv++;
        l = k;
      }
      if (c.closed && kv > 1 && xy[2 * l] === xy[0] && xy[2 * l + 1] === xy[1]) kv--;
      const end = count + (c.closed ? 1 : 0);
      const po = (pb + (c.closed ? 0 : kv - 1)) * 16;
      for (let k = kv; k < end; k++) {
        const eo = (pb + k) * 16;
        for (let j = 0; j < 16; j++) V[eo + j] = V[po + j];
      }
      pb += end;
    }
    this.nPos = nPos;
    this.ms = performance.now() - t0;
    return V;
  }
}

/**
 * K1395 (24D): the appearance reveal's colours under the look. GfFxTable bakes, per kept sample in
 * GfLookTable.positions' layout (two RGBA texels a sample), what paint_math's kFxColor / kGlow give
 * today's shader at that sample this frame: texel 0 = (rainbow progress, materialize alpha, burn age,
 * interior solidity), texel 1 = (sample index, frontier glow, right cut margin, left cut margin; left = the
 * (-t.y, t.x) edge as in samp_table, so .z is the side lkJCut reads where its sd < 0). The burn age rides to the shader,
 * which runs kBurn's envelope over the label's section colour with the live flicker phases (uFxPh);
 * the rainbow's stripes and white wash run there too (their across coordinate is the pixel's own).
 * Interior solidity (kComposePaint's hiA over an empty base: the stronger of the glow and, while the
 * chain's FX live, the materialize alpha) rides o0.z to the composite, which in the border look fills
 * the interior with the FX colour while the reveal runs (today's border branch does the same).
 * gf_app re-bakes it every revealing frame (the FX clocks move), beside the reveal table.
 */
export class GfFxTable {
  /** The baked entries (samples, plus one a closed chain), in positions()' layout. */
  nPos = 0;
  ms = 0;
  private tmp = new Float32Array(0);
  private ign: KIgn = { hit: false, tA: 0, cFrom: 0, dir: 1, t0: 0, rate: 1, tEnd: 0, span: 0 };
  private rgb = [0, 0, 0];
  private pOut = { pRain: 0, alpha: 1 };
  private sScr = new Float64Array(0);

  /** Each kept sample's FX fields from the renderer's reveal state, in GfLookTable.positions' layout.
   * `jn` (K1459) adds today's junction cuts: L = the junction-cut reach (paint_state's formula),
   * caps = the renderer's g3Caps (+4 at a fused end), entries = its junctionCutEntries. */
  values(r: GfLookSource, out?: Float32Array, jn?: { L: number; caps: ArrayLike<number> | null; entries: ReadonlyArray<{ chain: number; center: number; lo: number; hi: number; left: boolean; right: boolean }> | null } | null): Float32Array {
    const t0 = performance.now();
    const U = knotUniformValues();
    const D = r.kd;
    const nC = r.chainSamples.length;
    const st = Math.round(U.uKFx[0]);
    let nPos = 0;
    for (let ch = 0; ch < nC; ch++) if (lookValid(r, ch)) nPos += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    const rows = Math.max(1, Math.ceil((nPos * 2) / GF_TW));
    const len = rows * GF_TW * 4;
    const V = out && out.length >= len ? out : new Float32Array(len);
    V.fill(0, 0, len);
    let pb = 0;
    for (let ch = 0; ch < nC; ch++) {
      if (!lookValid(r, ch)) continue;
      const c = r.kcv[ch];
      const count = r.chainSamples[ch]!.count;
      const n = c.nCtrl;
      if (this.tmp.length < count * 8) this.tmp = new Float32Array(count * 8);
      const tmp = this.tmp;
      tmp.fill(0, 0, count * 8);
      const fxHere = U.uKFx[3] > 0.5 && st > 0 && U.uKFx[2] < c.fxDone;
      // K1459: this chain's drawn arcs, and each sample's junction cut margins (max of the
      // fused-end margin and the covering side entries' margins, per side; -1e9 = no cut)
      const xyJ = r.chainSamples[ch]!.positions;
      if (this.sScr.length < count + 1) this.sScr = new Float64Array((count + 1) * 2);
      const SJ = this.sScr;
      SJ[0] = 0;
      for (let k = 1; k < count; k++) { const dx = xyJ[2 * k] - xyJ[2 * k - 2]; const dy = xyJ[2 * k + 1] - xyJ[2 * k - 1]; SJ[k] = SJ[k - 1] + Math.hypot(dx, dy); }
      let jRing = 0;
      if (c.closed && count > 1) jRing = SJ[count - 1] + Math.hypot(xyJ[0] - xyJ[2 * count - 2], xyJ[1] - xyJ[2 * count - 1]);
      const jEntries = jn && jn.L > 0 && jn.entries ? jn.entries.filter((e) => e.chain === ch) : [];
      const fusedS = !!(jn && jn.L > 0 && jn.caps && jn.caps[2 * ch] >= 4);
      const fusedE = !!(jn && jn.L > 0 && jn.caps && jn.caps[2 * ch + 1] >= 4);
      const jMargin = (k: number, left: boolean): number => {
        if (!jn || !(jn.L > 0)) return -1e9;
        let m = -1e9;
        const a = SJ[k];
        if (fusedS) m = Math.max(m, jn.L - a);
        if (fusedE) m = Math.max(m, jn.L - (SJ[count - 1] - a));
        for (const e of jEntries) {
          if (left ? !e.left : !e.right) continue;
          let rel = a - e.center;
          if (jRing > 0) rel -= jRing * Math.floor(rel / jRing + 0.5);
          if (rel < e.lo || rel > e.hi) continue;
          m = Math.max(m, Math.max(Math.abs(e.lo), Math.abs(e.hi)) - Math.abs(rel));
        }
        return m;
      };
      let slot = 0;
      for (let k = 0; k < count; k++) {
        const a = kSampleArc(c, k);
        while (slot < n - 1 && kCA(D, c, slot + 1) <= a) slot++;
        const a0 = kCA(D, c, slot);
        const a1 = slot < n - 1 ? kCA(D, c, slot + 1) : c.total;
        const ctrl = slot + (a1 > a0 ? Math.min(1, (a - a0) / (a1 - a0)) : 0);
        const o = k * 8;
        this.rgb[0] = 0; this.rgb[1] = 0; this.rgb[2] = 0;
        this.pOut.pRain = 0; this.pOut.alpha = 1;
        kFxColor(D, U, c, ctrl, k, this.rgb, this.pOut);
        // the burn age, under kFxColor's own skips (identity there bakes the recovered age 9)
        let burnAge = 9;
        if ((st === 4 || st === 5) && fxHere) {
          let settled = false;
          if (U.uKInk[1] < 0.5) {
            const sl = Math.max(0, Math.min(n - 1, Math.floor(ctrl)));
            if (U.uKFx[2] >= kWall(U, D.stat[(c.idx + sl) * 4 + 3]) + kFxTail(st)) settled = true;
          }
          if (!settled) {
            const g = kIgnition(D, U, c, ctrl, this.ign);
            if (g.hit && U.uKFx[1] >= g.tA) burnAge = kBurnAge(D, U, c, g, ctrl);
          }
        }
        const glow = kGlow(D, U, c, ctrl);
        tmp[o] = this.pOut.pRain;
        tmp[o + 1] = this.pOut.alpha;
        tmp[o + 2] = burnAge;
        tmp[o + 3] = Math.max(glow, fxHere ? this.pOut.alpha : 0);
        tmp[o + 4] = k;
        tmp[o + 5] = glow;
        // K1395 s2: lkJCut reads .z where sd = dot(p - foot, (-t.y, t.x)) < 0, the (t.y, -t.x) edge:
        // the chain's RIGHT (samp_table: left = the (-t.y, t.x) edge, the strip's aUV.y = 0 side, whose
        // kJunctionSideCut side < 0 tests RANGE_CUT_LEFT). K1459 baked left into .z: every side cut landed
        // on the opposite edge.
        tmp[o + 6] = jMargin(k, false);
        tmp[o + 7] = jMargin(k, true);
      }
      // compact to the kept samples and pad the tail, exactly as positions() does
      const xy = r.chainSamples[ch]!.positions;
      let kv = 0;
      let l = -1;
      for (let k = 0; k < count; k++) {
        if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) continue;
        const so = (pb + kv) * 8;
        const ko = k * 8;
        for (let j = 0; j < 8; j++) V[so + j] = tmp[ko + j];
        kv++;
        l = k;
      }
      if (c.closed && kv > 1 && xy[2 * l] === xy[0] && xy[2 * l + 1] === xy[1]) kv--;
      const end = count + (c.closed ? 1 : 0);
      const po = (pb + (c.closed ? 0 : kv - 1)) * 8;
      for (let k = kv; k < end; k++) {
        const eo = (pb + k) * 8;
        for (let j = 0; j < 8; j++) V[eo + j] = V[po + j];
      }
      pb += end;
    }
    this.nPos = nPos;
    this.ms = performance.now() - t0;
    return V;
  }
}

/** CPU twin of the look shader's lkFx over one baked sample (segment k, fraction u): (pRain, alpha, burnAge, hiA, kSample, glow, cutMarginL, cutMarginR). */
export function fxAt(V: ArrayLike<number>, b: number, n: number, closed: boolean, k: number, u: number): number[] {
  const last = closed ? n : n - 1;
  if (k < 0) { k = 0; u = 0; }
  if (k >= last) { k = last; u = 0; }
  const out: number[] = [];
  for (let j = 0; j < 8; j++) {
    const A = V[(b + k) * 8 + j];
    const B = V[(b + Math.min(k + 1, last)) * 8 + j];
    out.push(A + (B - A) * u);
  }
  return out;
}
const smooth01 = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/**
 * K1414: the hover rim's along-thread strength (paint_math kPaintAt's RIM, the lkRim GLSL's twin):
 * strength at the hover point, falling to 0 at `len` from it, and fading in from each end's gap
 * over the end fade (clamped to RIM_END_SHARE of the stretch from the gap to the run's middle).
 * All distances in world arc; span = the run's arc length.
 */
export function rimAlong(strength: number, d: number, dEnd: number, gap: number, len: number, fade: number, span: number): number {
  const f = Math.min(Math.max(fade, 1e-4), Math.max(1e-4, PAINT_CONST.RIM_END_SHARE * (0.5 * span - gap)));
  return strength * (1 - smooth01(d / Math.max(len, 1e-4))) * smooth01((dEnd - gap) / f);
}

/** The rim across the ribbon (paint_math kRimAcross): e = |2 side - 1| (0 centre, 1 edge), scale = kRimScale(width). */
export function rimAcross(e: number, scale: number): number {
  return 1 - smooth01(((1 - e) / PAINT_CONST.RIM_EDGE) * scale);
}

export interface GfRimSource extends GfLookSource {
  paintRim: { chain: number; c0: number; c1: number; at: number } | null;
  rimAt: number;
  rimGap: number;
  hoverGlow: number;
  hoverGlowLength: number;
  hoverGlowFade: number;
  hoverGlowWidth: number;
}

/** The lkRim uniforms: A = (chain, run start, run end, hover point) in sample floats; B = (gap, strength, length, fade) in world arc; C = (rim scale, K_BAND, arc per sample, closed). */
export interface GfRimUniforms { a: [number, number, number, number]; b: [number, number, number, number]; c: [number, number, number, number]; hov: [number, number, number] }

export function rimUniforms(r: GfRimSource): GfRimUniforms {
  const H = knotUniformValues().uKHlHover;
  const hov: [number, number, number] = H ? [H[0], H[1], H[2]] : [1, 1, 1];
  const off: GfRimUniforms = { a: [-1, 0, 0, 0], b: [0, 0, 1, 0], c: [1, PAINT_CONST.K_BAND, 1, 0], hov };
  const rim = r.paintRim;
  if (!rim || rim.chain < 0 || rim.chain >= r.kcv.length || !r.kcv[rim.chain]) return off;
  const c = r.kcv[rim.chain];
  const D = r.kd;
  const arcPer = Math.max(1e-9, D.geom[c.geom * 4 + 1]);
  return {
    a: [rim.chain, kArcU(D, c, rim.c0) / arcPer, kArcU(D, c, rim.c1) / arcPer, kArcU(D, c, r.rimAt) / arcPer],
    b: [r.rimGap, Math.max(0, r.hoverGlow), Math.max(1e-4, r.hoverGlowLength), r.hoverGlowFade],
    c: [kRimScale(r.hoverGlowWidth), PAINT_CONST.K_BAND, arcPer, c.closed ? 1 : 0],
    hov,
  };
}

/** A hash of the rim declaration and its uniforms' sources (gf_app's redraw key). */
export function rimKey(r: GfRimSource): number {
  let h = 2166136261;
  const mix = (v: number): void => { keyF[0] = v; h = Math.imul(h ^ keyU[0], 16777619); };
  const rim = r.paintRim;
  mix(rim ? rim.chain : -1); mix(rim ? rim.c0 : 0); mix(rim ? rim.c1 : 0); mix(r.rimAt);
  mix(r.rimGap); mix(r.hoverGlow); mix(r.hoverGlowLength); mix(r.hoverGlowFade); mix(r.hoverGlowWidth);
  return h >>> 0;
}

export interface GfRouteArmRef { chain: number; slot: number; dir: 1 | -1 }

export interface GfRouteSource extends GfLookSource {
  style: { threadWidth: number; casingWidth: number };
  cuspRadius: number;
  junctionArms: ReadonlyArray<{ arms: ReadonlyArray<GfRouteArmRef> }>;
  routesByJn: ReadonlyMap<number, ReadonlyArray<{ a: GfRouteArmRef; b: GfRouteArmRef | null }>>;
  // K1414 (24F): the fan's own resolved bands per junction (joinery's records via the
  // renderer's fieldProbe: arm refs plus the turn's d/m, turn-fit bisection included).
  // When present, bands and discs are built ONLY for these junctions and routes -
  // the fan draws nothing at a junction it has no record for, and its d is the shrunk one.
  // K1424 (26C): no fan-record source: under gf the joinery's records freeze at
  // attach (gf_app nulls filletLayer), so bands build from routesByJn alone and
  // the fan's d comes from routeCorner plus the turn-fit bisection below.
  fullJn: ReadonlySet<number>;
  armNextJointCtrl: (jn: number, a: GfRouteArmRef) => number | null;
}

export interface GfRouteBandInfo {
  chainA: number; chainB: number; nv: number; tau0: number; tau1: number;
  /** The suppression disc (routed-junction ordinal) this band belongs to. */
  disc: number;
  verts: [number, number, number][];
}

/** A hash of the route declaration and the band geometry's params (gf_app's rebuild key). */
export function routeDeclKey(r: GfRouteSource): number {
  let h = 2166136261;
  const mix = (v: number): void => { keyF[0] = v; h = Math.imul(h ^ keyU[0], 16777619); };
  mix(r.cuspRadius); mix(r.style.threadWidth); mix(r.style.casingWidth); mix(r.junctionArms.length); mix(r.routesByJn.size); mix(r.fullJn.size);
  for (const [ji, list] of r.routesByJn) {
    mix(ji); mix(list.length);
    for (const rt of list) {
      mix(rt.a.chain); mix(rt.a.slot); mix(rt.a.dir);
      mix(rt.b ? rt.b.chain : -1); mix(rt.b ? rt.b.slot : 0); mix(rt.b ? rt.b.dir : 0);
    }
  }
  for (const ji of r.fullJn) mix(ji + 1000003);
  // (26C: the fan records' d/m no longer ride the key: bands build from routesByJn.)
  for (let ch = 0; ch < r.chainSamples.length; ch++) mix(r.chainSamples[ch]?.count ?? -1);
  return h >>> 0;
}

interface GfArmLite {
  chain: number; slot: number; dir: number; ok: boolean;
  arc0: number; total: number; closed: boolean; dx: number; dy: number;
  domain: number; toEnd: number; sample0: number; step: number;
  /** K1424 s2: sample0 counted in KEPT samples (the look tables' layout), which the band's lkMat reads take */
  kept0: number;
}

/**
 * K1424 s2: a raw sample position (arc / arcPer) in the look tables' kept samples: positions()'s compaction drops
 * a repeat of the last kept sample (open chains carry runs of them at their ends, 5 to 12 on A_4), so a raw index
 * past one reads a later kept sample (A_4 72:6, 5 samples past its slot: past the span's end, no gold).
 */
function keptAt(S: SplineSamples, raw: number): number {
  const n = S.count; const xy = S.positions;
  const k0 = Math.max(0, Math.min(n - 1, Math.floor(raw)));
  const f = Math.max(0, Math.min(1, raw - k0));
  let kv = 0; let l = -1; let at = 0; let moves = false;
  for (let k = 0; k <= Math.min(n - 1, k0 + 1); k++) {
    const dup = l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1];
    if (!dup) { kv++; l = k; }
    if (k === k0) at = kv - 1;
    else if (k === k0 + 1) moves = !dup;
  }
  return at + (moves ? f : 0);
}

/**
 * K1414: the K81 route bands for the look form, packed beside the look tables (the K1362 digest
 * never sees them). The centreline of each resolved route (paint_state's routesByJn against the
 * renderer's junctionArms) is built as joinery builds it (its `along` + routeCubic turn, d from
 * routeCorner; the under-gap cap and the turn-fit bisection are the two omissions: under gf's lean
 * the under windows are empty, so the gap cap is infinite, and a turn that leaves the web only
 * recolours field pixels the web already covers). Layout, texels of a GF_TW-wide RGBA32F texture:
 * texel 0 = (band count, disc count, disc base, fan base); per band 6 header texels (the sixth
 * carries its disc ordinal) then, after the discs (4 texels each), every band's vertices
 * (x, y, tau), then the fan bake. K1424 (26C): the fan bake is one float per kept sample in
 * the look positions' layout (its disc ordinal + 1, 0 = no routed fan), the sample's arc
 * along any arm of a routed junction within the fan reach of its root; lkFan reads the
 * label's nearest sample, so suppression and bands act on fan pixels exactly as today's
 * fan does, instead of approximating the fan from labels and arcs.
 * discs (3 texels each: centre/radius/full, chain count + chains), every band's vertices (x, y, tau).
 * A disc per routed junction suppresses the gold in its web outside the bands (today's untraveled
 * base); a fully traveled junction's disc is flagged and suppresses nothing.
 */
export class GfRouteTable {
  nBands = 0;
  nDiscs = 0;
  rows = 0;
  ms = 0;
  bands: GfRouteBandInfo[] = [];
  /** K1424: the fan bake (per kept sample, look positions' layout): disc ordinal + 1, or 0. */
  fan = new Float32Array(0);
  /** The fan bake's first texel in the packed texture. */
  fanBase = 0;
  private scratch = new Float32Array(8);

  /** Build the packed table from the renderer's current samples and route declaration. */
  snapshot(r: GfRouteSource, out?: Float32Array): { data: Float32Array; rows: number } {
    const t0 = performance.now();
    const fh = r.style.threadWidth / 2;
    const casingGap = Math.max(0, (r.style.casingWidth - r.style.threadWidth) / 2);
    const L = fh * 1.25 * r.cuspRadius; // joinery FILLET_REACH_PER_HALF
    const drawWedges = r.cuspRadius > 0.05 && L > r.style.threadWidth * 0.3;
    const fieldReach = Math.max(L, fh * 2) + 0.25;
    const webR = fieldReach;
    const bandEndBase = Math.max(L, fh * 2) + fh;
    const S = this.scratch;
    const armAt = (arm: GfArmLite, s: number, o: number): void => {
      const smp = r.chainSamples[arm.chain] as unknown as SplineSamples;
      sampleAtSafe(smp, normArc(arm.arc0 + arm.dir * s, arm.total, arm.closed), arm.closed, S, 0);
      let tx = S[2] * arm.dir;
      let ty = S[3] * arm.dir;
      const tl = Math.hypot(tx, ty);
      if (tl > 1e-6) { tx /= tl; ty /= tl; } else { tx = arm.dx; ty = arm.dy; }
      S[o] = S[0]; S[o + 1] = S[1]; S[o + 2] = tx; S[o + 3] = ty;
      // (o is always 0 here: S then holds the point and the outward tangent)
    };
    const heads: number[] = [];
    const turnD: number[] = []; // K1424 s3: the turn's arc d (0 without one), H5.y
    const discs: { x: number; y: number; r: number; full: number; arms: { chain: number; sample: number; step: number }[] }[] = [];
    const vertsAll: number[] = [];
    const bands: GfRouteBandInfo[] = [];
    const fanArms: { chain: number; sample0: number; step: number; disc: number; closed: boolean; count: number; arcPer: number }[] = [];
    for (const [ji, list] of r.routesByJn) {
      if (!list || list.length === 0) continue;
      const jn = r.junctionArms[ji];
      if (!jn) continue;
      // the junction centre: the mean of the arms' joint points (joinery's flank centre)
      let jx = 0; let jy = 0; let nP = 0;
      const lites: GfArmLite[] = [];
      for (const a of jn.arms) {
        const smp = r.chainSamples[a.chain] as unknown as SplineSamples | null;
        const kc = r.kcv[a.chain];
        if (!smp || !kc) { lites.push({ chain: a.chain, slot: a.slot, dir: a.dir, ok: false, arc0: 0, total: 0, closed: false, dx: 1, dy: 0, domain: 0, toEnd: 0, sample0: 0, step: 0, kept0: 0 }); continue; }
        const closed = kc.closed;
        const total = smp.totalLength;
        const arc0 = paintArcAt(smp, a.slot, closed);
        sampleAtSafe(smp, normArc(arc0, total, closed), closed, S, 0);
        jx += S[0]; jy += S[1]; nP++;
        lites.push({ chain: a.chain, slot: a.slot, dir: a.dir, ok: true, arc0, total, closed, dx: 1, dy: 0, domain: 0, toEnd: 0, sample0: 0, step: 0, kept0: 0 });
      }
      if (nP === 0) continue;
      jx /= nP; jy /= nP;
      for (let i = 0; i < jn.arms.length; i++) {
        const arm = lites[i];
        if (!arm.ok) continue;
        const a = jn.arms[i];
        const smp = r.chainSamples[a.chain] as unknown as SplineSamples;
        sampleAtSafe(smp, paintArcAt(smp, a.slot + a.dir * 0.8, arm.closed), arm.closed, S, 0);
        let dx = S[0] - jx;
        let dy = S[1] - jy;
        const len = Math.hypot(dx, dy);
        if (len < 0.15) { arm.ok = false; continue; }
        dx /= len; dy /= len;
        arm.dx = dx; arm.dy = dy;
        const nextCtrl = r.armNextJointCtrl(ji, a);
        let nextJ = Infinity;
        if (nextCtrl !== null) {
          nextJ = (paintArcAt(smp, nextCtrl, arm.closed) - arm.arc0) * a.dir;
          if (arm.closed && arm.total > 0) { nextJ = ((nextJ % arm.total) + arm.total) % arm.total; }
          if (nextJ <= 1e-3) nextJ = Infinity;
        }
        arm.toEnd = arm.closed ? Infinity : a.dir > 0 ? arm.total - arm.arc0 : arm.arc0;
        arm.domain = Math.min(nextJ / 2, arm.toEnd);
        const arcPer = Math.max(1e-9, r.kd.geom[r.kcv[a.chain].geom * 4 + 1]);
        arm.sample0 = arm.arc0 / arcPer;
        arm.step = a.dir / arcPer;
        arm.kept0 = keptAt(smp, arm.sample0);
      }
      const discArms: { chain: number; sample: number; step: number }[] = [];
      for (let i = 0; i < jn.arms.length; i++) if (lites[i].ok) discArms.push({ chain: jn.arms[i].chain, sample: lites[i].kept0, step: Math.abs(lites[i].step) });
      discs.push({ x: jx, y: jy, r: webR, full: r.fullJn.has(ji) ? 1 : 0, arms: discArms });
      // K1424: every arm of this routed junction marks its samples as fan of this disc
      for (let i = 0; i < jn.arms.length; i++) {
        const arm = lites[i];
        if (!arm.ok) continue;
        const a = jn.arms[i];
        const arcPer = Math.max(1e-9, r.kd.geom[r.kcv[a.chain].geom * 4 + 1]);
        fanArms.push({ chain: a.chain, sample0: arm.sample0, step: arm.step, disc: discs.length - 1, closed: arm.closed, count: (r.chainSamples[a.chain] as unknown as SplineSamples).count, arcPer });
      }
      const armReach = (arm: GfArmLite): number => Math.min(L, Math.max(0.3 * L, arm.domain));
      const coverCap = (arm: GfArmLite): number => Math.min(arm.domain, Math.max(fh + casingGap + 2 * CUT_BIAS, drawWedges ? L : 0));
      const bandEnd = (arm: GfArmLite): number => Math.min(arm.toEnd, bandEndBase);
      const along = (arm: GfArmLite, s0: number, s1: number, sign: number, cap: number, incStart: boolean, incEnd: boolean, out: [number, number, number][]): void => {
        const len = Math.abs(s1 - s0);
        const segs = len < 1e-4 ? 0 : Math.min(cap, Math.max(1, Math.ceil(len / 0.08)));
        const k0 = incStart ? 0 : 1;
        const k1 = incEnd ? segs : segs - 1;
        for (let k = k0; k <= k1; k++) {
          const s = segs > 0 ? s0 + ((s1 - s0) * k) / segs : s1;
          armAt(arm, s, 0);
          out.push([S[0], S[1], sign * s]);
        }
      };
      const find = (x: GfRouteArmRef): number => lites.findIndex((_arm, i) => jn.arms[i].chain === x.chain && jn.arms[i].slot === x.slot && jn.arms[i].dir === x.dir);
      for (const rt of list) {
        const ia = find(rt.a);
        const ib = rt.b ? find(rt.b) : -1;
        if (ia < 0 || (rt.b && ib < 0)) continue;
        const A = lites[ia];
        const B = ib >= 0 ? lites[ib] : null;
        if (!A.ok || (B && !B.ok)) continue;
        let d = 0;
        let m = 0.5 * fh;
        const verts: [number, number, number][] = [];
        if (!B) {
          along(A, bandEnd(A), 0, -1, 40, true, true, verts);
        } else {
          const alpha = Math.acos(Math.max(-1, Math.min(1, A.dx * B.dx + A.dy * B.dy)));
          const reach = drawWedges ? Math.min(armReach(A), armReach(B)) : fh;
          d = routeCorner(alpha, reach, fh, coverCap(A), coverCap(B)).d;
          m = Math.max(d, 0.5 * fh);
          // K1424 (26C): joinery's turn-fit bisection, rim-less form (the fan gate
          // in lkRoute keeps a turn that leaves the web from painting outside it):
          // the cubic's inner edge must stay inside either arm's ribbon or the
          // seal disc (0.92 fh), with joinery's 0.04 fh slack past them.
          const turnFits = (dt: number): boolean => {
            if (dt <= 1e-6) return true;
            armAt(A, dt, 0);
            const ax2 = S[0]; const ay2 = S[1]; const atx2 = S[2]; const aty2 = S[3];
            armAt(B, dt, 0);
            const cub: number[] = [];
            routeCubic(ax2, ay2, atx2, aty2, S[0], S[1], S[2], S[3], dt, 14, cub);
            const np = cub.length / 3;
            for (let i = 1; i + 1 < np; i++) {
              let tx = cub[(i + 1) * 3] - cub[(i - 1) * 3];
              let ty = cub[(i + 1) * 3 + 1] - cub[(i - 1) * 3 + 1];
              const tl = Math.hypot(tx, ty);
              if (tl < 1e-9) continue;
              tx /= tl; ty /= tl;
              let px = -ty; let py = tx;
              const cx = jx - cub[i * 3]; const cy = jy - cub[i * 3 + 1];
              if (px * cx + py * cy < 0) { px = -px; py = -py; }
              const ex = cub[i * 3] + px * fh - jx;
              const ey = cub[i * 3 + 1] + py * fh - jy;
              let e = Math.hypot(ex, ey) - 0.92 * fh;
              for (const X of [A, B]) {
                if (ex * X.dx + ey * X.dy < 0) continue;
                const lat = Math.abs(ex * X.dy - ey * X.dx) - fh;
                if (lat < e) e = lat;
              }
              if (e > 0.04 * fh) return false;
            }
            return true;
          };
          if (!turnFits(d)) {
            let lo = 0; let hi = d;
            for (let it = 0; it < 6; it++) { const mid = (lo + hi) / 2; if (turnFits(mid)) lo = mid; else hi = mid; }
            d = lo;
            m = Math.max(d, 0.5 * fh);
          }
          // (fan-record d/m override removed in 26C: see turnFits above)
          along(A, Math.max(bandEnd(A), d), d, -1, 24, true, false, verts);
          // the turn: arm frames at arc d, then routeCubic's points
          armAt(A, d, 0);
          const ax = S[0]; const ay = S[1]; const atx = S[2]; const aty = S[3];
          armAt(B, d, 0);
          const cubic: number[] = [];
          routeCubic(ax, ay, atx, aty, S[0], S[1], S[2], S[3], d, d > 1e-6 ? 14 : 1, cubic);
          for (let k = 0; k + 2 < cubic.length; k += 3) verts.push([cubic[k], cubic[k + 1], cubic[k + 2]]);
          along(B, d, Math.max(bandEnd(B), d), 1, 24, false, true, verts);
        }
        if (verts.length < 2) continue;
        if (verts.length > 64) verts.length = 64;
        // the turn's mid direction and wedge adjacency (the fan's inside-turn fill)
        let mid: [number, number, number] = verts[0];
        for (const v of verts) if (Math.abs(v[2]) < Math.abs(mid[2])) mid = v;
        let mdx = mid[0] - jx;
        let mdy = mid[1] - jy;
        const ml = Math.hypot(mdx, mdy);
        if (ml > 1e-9) { mdx /= ml; mdy /= ml; } else { mdx = A.dx; mdy = A.dy; }
        let inT = 0;
        if (B) {
          const order = lites.map((arm, i) => ({ i, ang: Math.atan2(arm.dy, arm.dx) })).sort((p, q) => p.ang - q.ang);
          const pa = order.findIndex((e) => e.i === ia);
          const pb = order.findIndex((e) => e.i === ib);
          const adjacent = pa >= 0 && pb >= 0 && ((pa + 1) % order.length === pb || (pb + 1) % order.length === pa);
          const cosA = Math.max(-1, Math.min(1, A.dx * B.dx + A.dy * B.dy));
          const between = A.dx * mdx + A.dy * mdy + (B.dx * mdx + B.dy * mdy) > 0;
          if (adjacent && Math.acos(cosA) < Math.PI - 1e-3 && between) inT = 1;
        }
        let boundR = webR;
        for (const v of verts) boundR = Math.max(boundR, Math.hypot(v[0] - jx, v[1] - jy) + fh);
        heads.push(verts.length, A.chain, B ? B.chain : -1, m, A.kept0, B ? B.kept0 : 0, A.step, B ? B.step : 0, jx, jy, webR, boundR, A.dx, A.dy, B ? B.dx : 0, B ? B.dy : 0, mdx, mdy, inT);
        bands.push({ chainA: A.chain, chainB: B ? B.chain : -1, nv: verts.length, tau0: verts[0][2], tau1: verts[verts.length - 1][2], disc: discs.length - 1, verts });
        for (const v of verts) vertsAll.push(v[0], v[1], v[2], 0);
        turnD.push(B ? d : 0);
      }
    }
    this.bands = bands;
    this.nBands = bands.length;
    this.nDiscs = discs.length;
    // K1424: the fan bake, in the look positions' layout (as GfPaintTable bakes)
    const fanByChain = new Map<number, typeof fanArms>();
    for (const fa of fanArms) { let l = fanByChain.get(fa.chain); if (!l) fanByChain.set(fa.chain, (l = [])); l.push(fa); }
    let nFan = 0;
    for (let ch = 0; ch < r.chainSamples.length; ch++) if (lookValid(r, ch)) nFan += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    const fan = new Float32Array(nFan);
    {
      let pb = 0;
      for (let ch = 0; ch < r.chainSamples.length; ch++) {
        if (!lookValid(r, ch)) continue;
        const c = r.kcv[ch];
        const count = r.chainSamples[ch]!.count;
        const rawC = new Float32Array(count);
        const fas = fanByChain.get(ch) ?? [];
        for (let k = 0; k < count; k++) {
          let best = -1; let bestAlong = Infinity;
          for (const fa of fas) {
            let dSf = k - fa.sample0;
            if (fa.closed && fa.count > 0) { dSf = ((dSf % fa.count) + fa.count) % fa.count; if (dSf > fa.count / 2) dSf -= fa.count; }
            const along = dSf * Math.sign(fa.step) * fa.arcPer;
            if (along < -1e-9 || along > webR) continue;
            if (along < bestAlong) { bestAlong = along; best = fa.disc; }
          }
          rawC[k] = best + 1;
        }
        const xy = r.chainSamples[ch]!.positions;
        let kv = 0; let l = -1;
        for (let k = 0; k < count; k++) {
          if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) continue;
          fan[pb + kv++] = rawC[k]; l = k;
        }
        if (c.closed && kv > 1 && xy[2 * l] === xy[0] && xy[2 * l + 1] === xy[1]) kv--;
        const end = count + (c.closed ? 1 : 0);
        const pad = c.closed ? fan[pb] : fan[pb + kv - 1];
        for (let k = kv; k < end; k++) fan[pb + k] = pad;
        pb += end;
      }
    }
    this.fan = fan;
    const fanBase = 1 + 6 * bands.length + 4 * discs.length + vertsAll.length / 4;
    this.fanBase = fanBase;
    const nTex = fanBase + nFan;
    const rows = Math.max(1, Math.ceil(nTex / GF_TW));
    const len = rows * GF_TW * 4;
    const data = out && out.length >= len ? out : new Float32Array(len);
    data.fill(0, 0, len);
    data[0] = bands.length; data[1] = discs.length; data[2] = 1 + 6 * bands.length; data[3] = fanBase;
    let vo = 1 + 6 * bands.length + 4 * discs.length;
    for (let bi = 0; bi < bands.length; bi++) {
      const h = heads.slice(bi * 19, bi * 19 + 19);
      const o = (1 + 6 * bi) * 4;
      data[o] = vo; data[o + 1] = h[0]; data[o + 2] = h[1]; data[o + 3] = h[2];
      data[o + 4] = h[3]; data[o + 5] = h[4]; data[o + 6] = h[5]; data[o + 7] = h[6];
      // H2 = (jx, jy, webR, boundR)
      // H2 = (jx, jy, webR, boundR): heads[8..11]
      data[o + 8] = h[8]; data[o + 9] = h[9]; data[o + 10] = h[10]; data[o + 11] = h[11];
      data[o + 12] = h[12]; data[o + 13] = h[13]; data[o + 14] = h[14]; data[o + 15] = h[15];
      // H4 = (stepB, mid dir x, mid dir y, inside-turn flag)
      data[o + 16] = h[7]; data[o + 17] = h[16]; data[o + 18] = h[17]; data[o + 19] = h[18];
      // H5 = (disc ordinal, turn arc d, 0, 0)
      data[o + 20] = bands[bi].disc; data[o + 21] = turnD[bi]; data[o + 22] = 0; data[o + 23] = 0;
      vo += bands[bi].nv;
    }
    for (let di = 0; di < discs.length; di++) {
      const o = (1 + 6 * bands.length + 4 * di) * 4;
      const D = discs[di];
      data[o] = D.x; data[o + 1] = D.y; data[o + 2] = D.r; data[o + 3] = D.full;
      for (let ai = 0; ai < 4; ai++) {
        const A = D.arms[ai];
        data[o + 4 + ai * 2] = A ? A.chain : -1; data[o + 5 + ai * 2] = A ? A.sample : 0;
        data[o + 12 + ai] = A ? A.step : 0;
      }
    }
    const vBase = (1 + 6 * bands.length + 4 * discs.length) * 4;
    for (let i = 0; i < vertsAll.length; i++) data[vBase + i] = vertsAll[i];
    for (let i = 0; i < nFan; i++) data[(fanBase + i) * 4] = fan[i];
    this.rows = rows;
    this.ms = performance.now() - t0;
    return { data, rows };
  }
}

/**
 * K1424: the shader lkFan's twin: chain c's fan disc ordinal at segment k and
 * fraction u in a baked fan array (positions layout: base b, n samples), or -1.
 * The nearest kept sample decides, as the shader's texel fetch does.
 */
export function fanAt(F: ArrayLike<number>, b: number, n: number, closed: boolean, k: number, u: number): number {
  const last = closed ? n : n - 1;
  let kk = u < 0.5 ? k : k + 1;
  if (kk < 0) kk = 0;
  if (kk > last) kk = last;
  return Math.round(F[b + kk]) - 1;
}

/** Today's crossing gap beyond the over thread's edge (world units): the casing's margin plus crossing_gaps' CUT_BIAS. */
export function lookGap(r: { style: { casingWidth: number; threadWidth: number } }): number {
  return Math.max(0, (r.style.casingWidth - r.style.threadWidth) / 2) + CUT_BIAS;
}

/** K1398: today's under-thread fade length at a crossing (world units): the renderer's fadeLength, gap_mask.ts's fade. */
export function lookFade(r: { fadeLength: number }): number {
  return Math.max(0, r.fadeLength);
}

/**
 * CPU twin of the look form's lkColour: chain c's colour at sample k (counted from the chain's first sample, its
 * extension vertex already taken off) and fraction u, or null (no label).
 */
export function lookColour(T: Pick<GfLookTable, "data">, P: ArrayLike<number>, c: number, k: number, u: number): number[] | null {
  const d = T.data; const h = 4 * c;
  const n = d[h + 2];
  if (n < 1) return null;
  const last = d[h + 3] > 0.5 ? n : n - 1;
  if (k < 0) { k = 0; u = 0; }
  if (k >= last) { k = last; u = 0; }
  const O = d[h]; const b = d[h + 1];
  const at = (p: number): number[] => {
    const f = Math.floor(p); const i = 4 * (O + f); const t = p - f;
    return [0, 1, 2].map((j) => d[i + j] + (d[i + 4 + j] - d[i + j]) * t);
  };
  const A = at(P[b + k]); const B = at(P[b + Math.min(k + 1, last)]);
  return [0, 1, 2].map((j) => A[j] + (B[j] - A[j]) * u);
}

/**
 * K1627 s2: CPU twin of lkCornerMix's weight. A corner pixel p's share of arm B's colour: its distances to the two
 * arms' outline lines (through the tangent points TA, TB, perpendicular to eA, eB, the unit vectors from the corner
 * circle's centre to them; corner pixels lie on the lines' inner sides) as dA / (dA + dB). 0 on A's outline, 1 on
 * B's, 0.5 on the bisector, and continuous between, so the corner meets each thread in its own colour with no edge.
 */
export function cornerMixW(p: readonly number[], TA: readonly number[], eA: readonly number[], TB: readonly number[], eB: readonly number[]): number {
  const dA = Math.max(0, -((p[0] - TA[0]) * eA[0] + (p[1] - TA[1]) * eA[1]));
  const dB = Math.max(0, -((p[0] - TB[0]) * eB[0] + (p[1] - TB[1]) * eB[1]));
  return dA + dB > 0 ? dA / (dA + dB) : 0.5;
}

/**
 * K1627 s2: CPU twin of lkArmS. The s on an arm where p projects onto the arm's segment A -> B (vertices x, y, s)
 * that holds the tangent point T at s: s plus p's run from T along the segment, in s per length.
 */
export function cornerArmS(s: number, A: readonly number[], B: readonly number[], p: readonly number[], T: readonly number[]): number {
  const dx = B[0] - A[0]; const dy = B[1] - A[1]; const l2 = dx * dx + dy * dy;
  return l2 > 0 ? s + ((p[0] - T[0]) * dx + (p[1] - T[1]) * dy) * (B[2] - A[2]) / l2 : s;
}

// the look's globals (after layers()' own; MAXS is defined by then)
const G_ANCHOR = "int labC; float labS; int cWk; int cWa; int cWb; float cCov;\n";
const G_LOOK = `// K1389 s1: the label's piece (-1: a corner, whose s rides lkS) and key, as each site sets labC; the best
// configuration's copies; the output colour (K1389 s2)
int lkJ; float lkS; float lkK; int lkJb; float lkSb; float lkKb; vec4 lkCo = vec4(0.0); float lkHi = 0.0; vec3 lkHiC = vec3(0.0); float lkHiA = 0.0; float lkE = 1.0;
int lkj[MAXS]; float lks[MAXS];
// K1584 s6: the ball's scale on the gap's margin and fade (lkBall), 1 everywhere else
float lkBs = 1.0;
float lkTw = 0.0;
// K1627: the best configuration's corner chain (its label's chain when that label is a corner, else -1): lkGap's
// corner self skip
int lkCs = -1;
// K1657 s2: the corner label's gap is read on a flagged arm (lkCornerArm); lkGap's inherited windows then cut it as
// they cut the strip's own pixels
bool lkCF = false;
// K1627 s2: the label's corner (lkKi, per surface lkki; -1 for a piece) and the best configuration's (lkKib; -1 unless
// its label is a corner): the corner colour's blend reads its two arms
int lkKi = -1; int lkKib = -1; int lkki[MAXS];
// K1456 S1b: the corner's two arm reads (lkCornerMix writes them, lkCornerArm reuses them: one read per pixel)
vec2 lkQa = vec2(0.0); vec2 lkQb = vec2(0.0);
// K1688: the shadow gap, written to the packed target's w lane (all 0 unless uGapSh > 0). lkSh: how dark the pixel's
// own paint goes; lkShB: how dark what lies beneath the paint goes (the border look's clear interior); lkShE: 1 within
// an aa of an over thread's edge above a gap (lkOverEdge, lkFringeCut), where the composite takes lkShB from the pixels
// beside it (s2: the over's stroke leaves part of such a pixel, which took the gap's shadow eased by the over's
// coverage, or none, and showed the background: the dotted light line along the over thread's edge)
float lkSh = 0.0; float lkShB = 0.0; float lkShE = 0.0;
`;
const M_ANCHOR = "\nvoid main() {\n";
function lkF(v: number): string { const s = String(v); return /[.eE]/.test(s) ? s : s + ".0"; }
const M_LOOK = `
uniform highp sampler2D uLk; uniform highp sampler2D uLkP; uniform float uLkG; uniform float uLkF;
// K1688: the crossing gap's treatment: the shadow's strength (0: the cut to the background); the under thread's fill
// and borders stay drawn in the gap and the shadow falls across both (Levi's pick, look c of stage 1)
uniform float uGapSh;
uniform highp sampler2D uPt; uniform vec3 uGold;
uniform highp sampler2D uGw; uniform float uGwLive; uniform int uGi;
uniform vec4 uMkA[4]; uniform vec4 uMkB[4];
uniform highp sampler2D uRt;
uniform vec4 uRimA; uniform vec4 uRimB; uniform vec4 uRimC; uniform vec3 uHov;
vec4 LKT(int i) { return texelFetch(uLk, ivec2(i & TWM, i >> LOG), 0); }
float LKP(int i) { return texelFetch(uLkP, ivec2(i & TWM, i >> LOG), 0).x; }
#ifdef PLH
#define LKLO(j) PLO(j)
#define LKHI(j) PHI(j)
#else
#define LKLO(j) plo[j]
#define LKHI(j) phi[j]
#endif
// K1389 s2: the label piece's nearest segment at p (the scan's arithmetic over the piece's segments): its first
// vertex counted from the chain's, and the foot's fraction
vec2 lookQ(int j, vec2 p) {
  int c = PC(j); vec4 C0 = F(uOCh + 3 * c); int cV0 = int(C0.x); int nseg = int(C0.y) - 1; bool closed = C0.z > 0.5;
  int lo = LKLO(j); int hi = LKHI(j);
  float bd = BIG; vec2 bq = vec2(0.0);
  for (int q = lo; q <= hi; q++) {
    int qq = closed ? pmod(q, nseg) : q;
    int v = cV0 + qq;
    vec4 A = F(uOV + v); vec4 B = F(uOV + v + 1);
    float dx = B.x - A.x; float dy = B.y - A.y; float l2 = dx * dx + dy * dy;
    float u = l2 > 0.0 ? clamp(((p.x - A.x) * dx + (p.y - A.y) * dy) / l2, 0.0, 1.0) : 0.0;
    float ex = p.x - A.x - dx * u; float ey = p.y - A.y - dy * u; float d2 = ex * ex + ey * ey;
    if (d2 < bd) { bd = d2; bq = vec2(float(qq), u); }
  }
  return bq;
}
// K1389 s2: a corner's s on chain c: its segment by a search over the chain's vertex s, and the fraction
vec2 lookQs(int c, float s) {
  vec4 C0 = F(uOCh + 3 * c); int cV0 = int(C0.x); int lo = 0; int hi = int(C0.y) - 1;
  for (int it = 0; it < 24; it++) {
    if (hi - lo <= 1) break;
    int m = (lo + hi) / 2;
    if (F(uOV + cV0 + m).z <= s) lo = m; else hi = m;
  }
  float a = F(uOV + cV0 + lo).z; float b = F(uOV + cV0 + lo + 1).z;
  return vec2(float(lo), b > a ? clamp((s - a) / (b - a), 0.0, 1.0) : 0.0);
}
vec3 lkAt(int O, float P) { float f = floor(P); int i = O + int(f); return mix(LKT(i).rgb, LKT(i + 1).rgb, P - f); }
// K1456 S1b: chain c's walk at segment q, the one lkColour, lkPaint, lkDyn and lkFx shared (each repeated it, and
// FXC inlined every copy): (b + k, b + min(k + 1, last), u, 1), or 0 for a chain with no samples. main reads the
// label's once per pixel.
vec4 lkWalk(int c, vec2 q) {
  vec4 H = LKT(c);
  if (H.z < 1.0) return vec4(0.0);
  bool closed = H.w > 0.5;
  int k = int(q.x); float u = q.y;
  // an open chain's END arm may start at an extension vertex (tables.ts, s < 0) before its first sample
  if (!closed && F(uOV + int(F(uOCh + 3 * c).x)).z < 0.0) k -= 1;
  int last = closed ? int(H.z) : int(H.z) - 1;
  if (k < 0) { k = 0; u = 0.0; }
  if (k >= last) { k = last; u = 0.0; }
  int b = int(H.y);
  return vec4(float(b + k), float(b + min(k + 1, last)), u, 1.0);
}
// K1389 s2: chain c's colour at segment q (gf_look.ts lookColour): the two samples' colours, lerped
vec4 lkColourW(int c, vec4 w) {
  if (w.w < 0.5) return vec4(0.0);
  int O = int(LKT(c).x);
  vec3 A = lkAt(O, LKP(int(w.x))); vec3 B = lkAt(O, LKP(int(w.y)));
  return vec4(mix(A, B, w.z), 1.0);
}
vec4 lkColour(int c, vec2 q) { return lkColourW(c, lkWalk(c, q)); }
// K1456 S1b: the label's own colour (main's lkColourW), which lkRoute's dot read again
vec3 lkOwnC = vec3(0.0);
float PT(int i) { return texelFetch(uPt, ivec2(i & TWM, i >> LOG), 0).x; }
// K1405: chain c's gold amount at segment q (gf_look.ts paintPAt): the baked paint table, lerped
float lkPaintW(vec4 w) {
  if (w.w < 0.5) return 0.0;
  return mix(PT(int(w.x)), PT(int(w.y)), w.z);
}
float lkPaint(int c, vec2 q) { return lkPaintW(lkWalk(c, q)); }
vec4 GW4(int i) { return texelFetch(uGw, ivec2(i & TWM, i >> LOG), 0); }
float GW(int i) { return GW4(i).x; }
// K1604 s11: whether either gap texel lkWinM's walk read carries the inherited windows' flag (gf_inherit.ts: w + 1024)
bool lkGF = false;
// K1604 s13: the tier sends a flagged arc's pixel to the full program by a discard in lkGap's CALLERS (lkFringe and
// the output site), never inside lkGap: ANGLE drops the dead return after a discard, and D3DCompile can then reject
// the value-returning function (X3507, not all control paths return a value); stage 12's tier failed so at link and
// again at its first draw, on the GPU main thread, 3 x 10-15 s, until the GPU process exited
#ifdef TIER
bool lkDk = false;
#define LKDK if (lkDk) discard;
#else
#define LKDK
#endif
// K1423: chain c's gap-window winM at segment q (gf_look.ts GfGapTable's bake, lkPaint's walk)
float lkWinM(int c, vec2 q) {
  lkGF = false;
  vec4 H = LKT(c);
  if (H.z < 1.0) return -64.0;
  bool closed = H.w > 0.5;
  int k = int(q.x); float u = q.y;
  if (!closed && F(uOV + int(F(uOCh + 3 * c).x)).z < 0.0) k -= 1;
  int last = closed ? int(H.z) : int(H.z) - 1;
  if (k < 0) { k = 0; u = 0.0; }
  if (k >= last) { k = last; u = 0.0; }
  int b = int(H.y);
  vec4 A = GW4(b + k); vec4 B = GW4(b + min(k + 1, last));
  lkGF = max(A.w, B.w) >= ${lkF(INH_FLAG / 2)};
  return mix(A.x, B.x, u);
}
// K1458: the over pass whose window wins at segment q (the bake's y, z, w: over chain, its kept sample
// nearest the under sample, the scan half-range in samples), or x < 0 when none does
vec3 lkGwSlot(int c, vec2 q) {
  vec4 H = LKT(c);
  if (H.z < 1.0) return vec3(-1.0, 0.0, 0.0);
  bool closed = H.w > 0.5;
  int k = int(q.x); float u = q.y;
  if (!closed && F(uOV + int(F(uOCh + 3 * c).x)).z < 0.0) k -= 1;
  int last = closed ? int(H.z) : int(H.z) - 1;
  if (k < 0) { k = 0; u = 0.0; }
  if (k >= last) { k = last; u = 0.0; }
  int b = int(H.y);
  vec4 A = GW4(b + k); vec4 B = GW4(b + min(k + 1, last));
  // K1604 s11: the inherited windows' flag off (gf_inherit.ts)
  if (A.w >= ${lkF(INH_FLAG / 2)}) A.w -= ${lkF(INH_FLAG)}; if (B.w >= ${lkF(INH_FLAG / 2)}) B.w -= ${lkF(INH_FLAG)};
  // K1584 s4: the scan range is the wider slot's, its border code (w's fraction) the nearer slot's, as x's is
  if (A.y >= 0.0 && floor(B.y) == floor(A.y) && abs(B.z - A.z) < A.w + B.w) return vec3(u < 0.5 ? A.y : B.y, mix(A.z, B.z, u), max(floor(A.w), floor(B.w)) + fract(u < 0.5 ? A.w : B.w));
  vec4 P = (u < 0.5 && A.y >= 0.0) || B.y < 0.0 ? A : B;
  return P.yzw;
}
// K1456 S17: lkGap's lkWinM and lkGwSlot at one segment, on one read of its two window texels: wm and lkGF are
// lkWinM's, sl lkGwSlot's where lkGap read it (wm > -pxw), else (-1, 0, 0)
float lkWinSl(int c, vec2 q, float pxw, out vec3 sl) {
  lkGF = false; sl = vec3(-1.0, 0.0, 0.0);
  vec4 H = LKT(c);
  if (H.z < 1.0) return -64.0;
  bool closed = H.w > 0.5;
  int k = int(q.x); float u = q.y;
  if (!closed && F(uOV + int(F(uOCh + 3 * c).x)).z < 0.0) k -= 1;
  int last = closed ? int(H.z) : int(H.z) - 1;
  if (k < 0) { k = 0; u = 0.0; }
  if (k >= last) { k = last; u = 0.0; }
  int b = int(H.y);
  vec4 A = GW4(b + k); vec4 B = GW4(b + min(k + 1, last));
  lkGF = max(A.w, B.w) >= ${lkF(INH_FLAG / 2)};
  float wm = mix(A.x, B.x, u);
  if (wm > -pxw) {
    if (A.w >= ${lkF(INH_FLAG / 2)}) A.w -= ${lkF(INH_FLAG)}; if (B.w >= ${lkF(INH_FLAG / 2)}) B.w -= ${lkF(INH_FLAG)};
    if (A.y >= 0.0 && floor(B.y) == floor(A.y) && abs(B.z - A.z) < A.w + B.w) sl = vec3(u < 0.5 ? A.y : B.y, mix(A.z, B.z, u), max(floor(A.w), floor(B.w)) + fract(u < 0.5 ? A.w : B.w));
    else sl = ((u < 0.5 && A.y >= 0.0) || B.y < 0.0 ? A : B).yzw;
  }
  return wm;
}
// K1458: the nearest point to p on chain c within w samples of kept sample s: (distance, segment, fraction)
vec3 lkNearOn(int c, float s, float w, vec2 p, float aU, float sx) {
  vec4 C0 = F(uOCh + 3 * c); int cV0 = int(C0.x); int nseg = int(C0.y) - 1; bool closed = C0.z > 0.5;
  int k0 = int(s + 0.5);
  if (!closed && F(uOV + cV0).z < 0.0) k0 += 1;
  int n = min(int(w) + 1, 40);
  float per = closed ? F(uOV + cV0 + nseg).z : 0.0;
  float bd = BIG; vec2 bq = vec2(-1.0, 0.0);
  // K1456 S17: the trips run -n..n (n <= 40) as the loop's own bounds, which FXC cannot unroll (the -40..40 loop
  // with its continue / break ran the same trips)
  int i0 = -n;
  for (int i = i0; i <= n; i++) {
    int q = k0 + i;
    if (closed) q = pmod(q, nseg); else if (q < 0 || q >= nseg) continue;
    vec4 A = F(uOV + cV0 + q); vec4 B = F(uOV + cV0 + q + 1);
    vec2 d = B.xy - A.xy; float l2 = dot(d, d);
    float t = l2 > 0.0 ? clamp(dot(p - A.xy, d) / l2, 0.0, 1.0) : 0.0;
    // K1460 s4: a self crossing (aU >= 0: the under pixel's own arc on this chain) skips a segment whose nearest
    // point lies within sx of that arc, as today's gapSegFull does (selfEx); the segment-count midpoint switch it
    // replaces cut the kink loop at its midpoint (a radial edge at long fades)
    if (aU >= 0.0) { float da = mix(A.z, B.z, t) - aU; if (per > 0.0) da -= per * floor(da / per + 0.5); if (abs(da) < sx) continue; }
    vec2 e = p - A.xy - d * t; float d2 = dot(e, e);
    if (d2 < bd) { bd = d2; bq = vec2(float(q), t); }
  }
  return vec3(sqrt(bd), bq);
}
uniform highp sampler2D uDyn; uniform vec4 uKPulseU; uniform vec4 uKReachU; uniform vec2 uKPulse2U; uniform vec3 uPulseCol; uniform vec4 uTeleU; uniform float uTeleAtU; uniform float uTeleScale; uniform float uPulseW;
vec4 DT(int i) { return texelFetch(uDyn, ivec2(i & TWM, i >> LOG), 0); }
float lkSmooth(float x) { return ss(0.0, 1.0, x); }
float lkReachWin(float d) { float f = max(uKReachU.y, 1e-4); return 1.0 - lkSmooth((d - (uKReachU.x - f)) / f); }
// K1139 light-on (paint_glsl kDotDist): a distance from the head as one from a move's dot (uKPulse2U.y); pf's WALK ${PULSE_FLAG.WALK}, OUT ${PULSE_FLAG.OUT}
float lkDot(float x, int pf) { return (pf & ${PULSE_FLAG.WALK}) != 0 ? abs(x - uKPulse2U.y) : (pf & ${PULSE_FLAG.OUT}) != 0 ? x : x + uKPulse2U.y; }
// paint_glsl kCrestBump: one crest train's bump at raw phase raw
float lkBump(float raw, float dG, int pf) {
  float s = uKPulseU.z;
  float ph = raw - s * floor(raw / s); float dist = min(ph, s - ph);
  float dC = lkDot(max(0.0, dG - (ph <= s - ph ? ph : ph - s)), pf);
  return max(0.0, 1.0 - dist / ${lkF(PAINT_CONST.CREST_WIDTH)}) * (uKReachU.w > 0.5 ? 1.0 : min(1.0, dC / ${lkF(PAINT_CONST.CREST_RAMP)}));
}
// K1139 flip gap (paint_glsl kPulseXF): a MAPPED XF row (MAP ${PULSE_FLAG.MAP}) crossfades the old light at its
// old distance xO with the new one windowed at dG, its floor following the dot
float lkFl(float x) { return (${lkF(PAINT_CONST.PULSE_FLOOR)} + ${lkF(PAINT_CONST.PULSE_CORE_BOOST)} * max(0.0, 1.0 - x / ${lkF(PAINT_CONST.PULSE_CORE_RADIUS)})) * max(0.0, 1.0 - x / ${lkF(PAINT_CONST.PULSE_FLOOR_REACH)}); }
// Any other row (mp false) is paint_glsl kPulseCrestF (the non-prototype look), over the clocks gf_pass reduces to
// uniforms; pf, born and psi are the row's fade across a move (texel 3; paint_const PULSE_FLAG: XF ${PULSE_FLAG.XF},
// GHOST ${PULSE_FLAG.GHOST}, GHOST_IN ${PULSE_FLAG.GHOST_IN}). K1456 S17: that was lkCrest, a function of its own; its
// body is in here now, so the row's crest bump, ghost bump, floor and new reach window have one call site each for
// both forms (FXC inlines every site). Each form's values, and the order of its products, are its old function's.
float lkXF(float dG, bool inward, bool hovered, float endWin, float bumpK, int pf, float born, float psi, float xO) {
  bool mp = (pf & ${PULSE_FLAG.MAP}) != 0 && (pf & ${PULSE_FLAG.XF}) != 0;
  float dF = lkDot(dG, pf);
  float f = born > 0.5 ? lkSmooth((uKPulse2U.x - born) / ${lkF(PAINT_CONST.PULSE_FADE_IN)}) : 1.0;
  bool isXf = (pf & ${PULSE_FLAG.XF}) != 0; bool isOut = (pf & ${PULSE_FLAG.OUT}) != 0;
  float whole = isXf ? 1.0 : isOut ? 1.0 - f : f;
  float wO = mp ? lkReachWin(xO) : 0.0; float wN = lkReachWin(mp ? dG : dF);
  if (hovered) return mp ? endWin * uKReachU.z * (wO + (wN - wO) * f) : endWin * uKReachU.z * wN * whole;
  float g = isXf && (pf & ${PULSE_FLAG.GHOST}) != 0 ? lkBump(dG + ((pf & ${PULSE_FLAG.GHOST_IN}) != 0 ? uKPulseU.x : -uKPulseU.y) + psi, mp ? xO : dG, mp ? ${PULSE_FLAG.OUT} : pf) : 0.0;
  float n = lkBump((inward ? dG + uKPulseU.x : dG - uKPulseU.y) + (!mp && isOut ? psi : 0.0), dG, pf) * bumpK;
  if (!mp && isXf) n = g + (n - g) * f;
  float tN = min(1.0, (lkFl(dF) + n * 0.9) * endWin);
  if (mp) { float tO = min(1.0, (lkFl(xO) + g * 0.9) * endWin) * wO; tN *= wN; return (tO + (tN - tO) * f) * uKPulseU.w; }
  return tN * uKPulseU.w * wN * whole;
}
// gf_look.ts GfDynTable at segment q (lkPaint's walk over the 3-texel groups)
// K1456 S1b: lkWalk's row pair (lkDyn and lkFx read the label's walk; each copy of the walk was inlined at every call site)
vec4 lkDyn(vec4 w, int sub) {
  if (w.w < 0.5) return vec4(0.0);
  return mix(DT(int(w.x) * 4 + sub), DT(int(w.y) * 4 + sub), w.z);
}
float lkPulse(vec4 w) {
  vec4 A = lkDyn(w, 0); int fl = int(A.z + 0.5);
  if (fl < 16) return 0.0;
  bool inw = (fl & 1) != 0; bool hov = (fl & 2) != 0; float v;
  // texel 3's light-on fields from the nearer sample: bits must not blend across a row's end (step(0.5, u) is the
  // walk at (q.x, step(0.5, q.y)): a clamped end has u = 0 either way)
  vec4 B = lkDyn(vec4(w.xy, step(0.5, w.z), w.w), 3); int pf = int(B.w + 0.5);
  // K1139 flip gap: the ghost map's gc above pf's bit 11; the old distance is gc +- gA
  float xO = float(pf >> ${Math.log2(PULSE_MAP.UNIT)}) * ${lkF(1 / GF_MAP_RES)} + ${lkF(GF_MAP_LO)}; pf &= ${PULSE_MAP.UNIT - 1}; xO += (pf & ${PULSE_FLAG.MAP_NEG}) != 0 ? -A.x : A.x;
  // K1456 S17: one lkXF call site (FXC inlines every site, and lkXF holds the crest): the three calls' arguments are
  // chosen first, the same values each passed (a ridge row's nearer end, or the plain row)
  float xD = A.x; bool xIn = inw; float xE = A.w; float xK = 1.0; float xP = B.z;
  if ((fl & 4) != 0) { float bK = min(1.0, abs(A.x - A.y) * ${lkF(0.5 / PULSE_RIDGE_FADE)}); float gP = (pf & ${PULSE_FLAG.XF}) != 0 ? B.z : 0.0; xE = 1.0; xK = bK; xP = gP; if (!(A.x <= A.y)) { xD = A.y; xIn = (fl & 8) != 0; xP = gP + ((pf & ${PULSE_FLAG.XF}) != 0 ? A.x - A.y : 0.0); } }
  v = lkXF(xD, xIn, hov, xE, xK, pf, B.y, xP, xO);
  return v > ${lkF(PAINT_CONST.PULSE_MIN_V)} ? v : 0.0;
}
float lkTele(vec4 w) {
  vec4 T1 = lkDyn(w, 1); vec4 T2 = lkDyn(w, 2);
  if (!(T1.w > 0.0)) return 0.0;
  float u0 = T2.z < 0.0 ? uTeleAtU : T1.y; float u1 = T2.w < 0.0 ? uTeleAtU : T1.z; float u = T1.x;
  if (u < u0 || u > u1) return 0.0;
  float hl = 0.5 * (u1 - u0);
  float f0 = min(max(${lkF(PAINT_CONST.RIM_END_SHARE)} * (hl - T2.x), 1e-4), max(abs(T2.z), 1e-4));
  float f1 = min(max(${lkF(PAINT_CONST.RIM_END_SHARE)} * (hl - T2.y), 1e-4), max(abs(T2.w), 1e-4));
  return T1.w * min(lkSmooth((u - u0 - T2.x) / f0), lkSmooth((u1 - u - T2.y) / f1));
}
vec2 lkFoot(int c, vec2 q) { vec4 C0 = F(uOCh + 3 * c); int v = int(C0.x) + int(q.x); vec4 A = F(uOV + v); vec4 B = F(uOV + v + 1); return mix(A.xy, B.xy, q.y); }
// K1396: chain c's arc at segment q (the vertex arcs the scan's s interpolates)
float lkArc(int c, vec2 q) { vec4 C0 = F(uOCh + 3 * c); int v = int(C0.x) + int(q.x); vec4 A = F(uOV + v); vec4 B = F(uOV + v + 1); return mix(A.z, B.z, q.y); }
// K1456 S1b: lkFoot, lkArc and lkTan of the label's read in one (main reads them once per pixel; each was inlined at
// up to four call sites)
void lkRd(int c, vec2 q, out vec2 ft, out float ar, out vec2 tn) {
  vec4 C0 = F(uOCh + 3 * c); int v = int(C0.x) + int(q.x);
  vec4 A = F(uOV + v); vec4 B = F(uOV + v + 1);
  ft = mix(A.xy, B.xy, q.y); ar = mix(A.z, B.z, q.y);
  vec2 t = B.xy - A.xy; float l = length(t); tn = l > 0.0 ? t / l : vec2(1.0, 0.0);
}
float lkTeleAcross(float e) { return 1.0 - lkSmooth((1.0 - e) / ${lkF(PAINT_CONST.RIM_EDGE)} * uTeleScale); }
// K1447: today's border fan fills its interior with the dark stroke and draws
// no pulse indication there; the field labels the fan's pixels by the arm
// piece whose crest runs to the junction, so the pulse hi would paint the
// fan (a white X at the head). The bake carries each sample's arc distance
// from its crest's junction (dyn texel 3); suppress the hi within the fan's
// reach of the junction, ramping back over half a halfwidth so the arm's
// pulse starts at the fan's rim, as today's ribbon pulse does.
float lkFanWin(vec4 w) { return ss(${lkF(2.5)} * uH, ${lkF(3.0)} * uH, lkDyn(w, 3).x); }
uniform highp sampler2D uFx; uniform float uFxStyle; uniform vec4 uFxPh; uniform float uFxLive;
vec4 FT(int i) { return texelFetch(uFx, ivec2(i & TWM, i >> LOG), 0); }
// K1395: chain c's baked FX at segment q (gf_look.ts GfFxTable / fxAt, lkDyn's walk over the 2-texel groups)
vec4 lkFx(vec4 w, int sub) {
  if (w.w < 0.5) return sub == 0 ? vec4(0.0, 1.0, 9.0, 0.0) : vec4(0.0, 0.0, -1e9, -1e9);
  return mix(FT(int(w.x) * 2 + sub), FT(int(w.y) * 2 + sub), w.z);
}
// paint_glsl kBurn over the baked age (flicker phases live in uFxPh, as advanceClocks reduces them)
vec3 lkBurn(vec3 rgb, float t, float k, bool roots) {
  if (t >= ${lkF(PAINT_CONST.BURN_RECOVER_END)}) return rgb;
  if (roots) {
    float brown = 1.0 - lkSmooth((t - ${lkF(PAINT_CONST.ROOTS_START)}) / ${lkF(PAINT_CONST.ROOTS_FADE)});
    if (brown > 0.004) rgb += (vec3(0.35, 0.25, 0.18) - rgb) * brown;
    return rgb;
  }
  float heatW = 1.0 - lkSmooth((t - 0.015) / 0.05);
  float heatY = lkSmooth(t / 0.02) * (1.0 - lkSmooth((t - 0.1) / 0.12));
  float ember = lkSmooth(t / 0.08) * (1.0 - lkSmooth((t - ${lkF(PAINT_CONST.BURN_EMBER_END)}) / 0.25));
  float chr = lkSmooth((t - ${lkF(PAINT_CONST.BURN_EMBER_END)} * 0.55) / 0.25) * (1.0 - lkSmooth((t - ${lkF(PAINT_CONST.BURN_CHAR_END)}) / (${lkF(PAINT_CONST.BURN_RECOVER_END)} - ${lkF(PAINT_CONST.BURN_CHAR_END)})));
  rgb += (vec3(0.14, 0.11, 0.1) - rgb) * (chr * 0.92);
  if (ember > 0.01) {
    float spatial = 1.0 - chr;
    float fl = 0.5 + spatial * (0.3 * sin(uFxPh.x + k * 0.31) + 0.2 * sin(uFxPh.y + k * 0.83)) + (1.0 - spatial) * uFxPh.w;
    float e = ember * 0.85 * (1.0 - heatW * 0.7);
    rgb += (vec3(1.0 - 0.3 * fl, 0.54 - 0.35 * fl, 0.16 - 0.08 * fl) - rgb) * e;
  }
  if (heatY > 0.001) rgb += (vec3(1.0, 0.84, 0.3) - rgb) * heatY;
  if (heatW > 0.001) rgb += (vec3(1.0, 0.97, 0.88) - rgb) * heatW;
  return rgb;
}
// paint_glsl kRainbowBlend: the 6 stripes across the thread (side 0..1), then the white wash (the bulb).
// K1395 s1: side runs like today's vUV.y: 0 on the left normal (-t.y, t.x), where ribbon_mesh puts uv.y 0.
vec3 lkRainbow(vec3 base, float pIn, float side) {
  float p = min(pIn, 1.0);
  int bi = int(min(side, 0.99999) * 6.0);
  vec3 stripe = bi == 0 ? vec3(0.92, 0.15, 0.18) : bi == 1 ? vec3(1.0, 0.55, 0.08) : bi == 2 ? vec3(1.0, 0.88, 0.12) : bi == 3 ? vec3(0.12, 0.78, 0.3) : bi == 4 ? vec3(0.15, 0.42, 1.0) : vec3(0.58, 0.25, 0.95);
  float rb = smoothstep(0.30, 0.52, p);
  float wh = smoothstep(0.06, 0.26, p) * (1.0 - smoothstep(0.38, 0.60, p));
  base = mix(base, stripe, rb);
  return mix(base, vec3(0.93, 0.93, 0.95), wh * 0.6);
}
// K1389 s1: today's crossing gap: a piece above the label (key past zt) within h + gap of p, outside its own edge.
// K1398: the cut ramps over today's fade (uLkF = fadeLength, world units) instead of one pixel, so the
// under thread shades softly. K1415: the width is today's fadeP at p (gap_mask.ts's keep): fade scaled by
// max(sin, 0.2) between the under tangent at its foot (qU on chain cU) and the over piece's tangent at its
// foot, floored at one pixel (2 * uAA); the per-side junction-clearance scales (fadeScaleNeg/Pos) have no tables counterpart and stay 1. K1417: no casing band (the gap clears to the background in every look).
// K1396: explore_glsl.ts kExDotsSd (the dots/beacon end shape; lkExDot = the nearest shape is a dot)
float lkExDot;
float lkExDotsSd(float s, float la, float lf) {
  float tw = uExTw;
  float g = clamp(lf / (${lkF(EXPLORE_DOTS_SPAN)} * tw), 1e-3, 1.0);
  float ca = 0.5 * tw * g;
  float cb = 0.5 * tw;
  float k0 = length(vec2(s / ca, la / cb));
  float k1 = length(vec2(s / (ca * ca), la / (cb * cb)));
  float dCap = k1 > 1e-6 ? k0 * (k0 - 1.0) / k1 : -ca;
  float dDot = min(length(vec2(s - ${lkF(EXPLORE_DOT_AT[0])} * lf, la)) - ${lkF(EXPLORE_DOT_R[0])} * tw * g, length(vec2(s - ${lkF(EXPLORE_DOT_AT[1])} * lf, la)) - ${lkF(EXPLORE_DOT_R[1])} * tw * g);
  lkExDot = dDot < dCap ? 1.0 : 0.0;
  return min(dCap, dDot);
}
// K1396: explore_glsl.ts kExploreLook (la = the point's signed world distance from the centreline)
float lkExploreLook(int look, float v, float u, float s, float lf, float la, float sideFw, float pxW) {
  lkExDot = 0.0;
  if (u < 0.0 || look < 2) return v;
  if (look == 2) return 1.0 - lkSmooth((u - 0.4) / 0.6);
  if (look == 4) {
    float fl = la / max(uH, 1e-6);
    float cov = 0.0;
    for (int i = -1; i <= 1; i++) {
      float fi = float(i);
      float cf = fi * (0.5 + 0.3 * u) + 0.12 * u * sin(s * 7.0 + fi * 2.1);
      float wf = mix(0.34, 0.1, u);
      cov = max(cov, clamp((wf - abs(fl - cf)) / max(4.0 * sideFw, 1e-4) + 0.5, 0.0, 1.0));
    }
    cov = mix(1.0, cov, lkSmooth(u / 0.12));
    return cov * (1.0 - lkSmooth((u - 0.5) / 0.5));
  }
  float dd = lkExDotsSd(s, la, lf);
  return clamp(-dd / pxW + 0.5, 0.0, 1.0) * (uExOn > 1.5 ? 1.0 : 1.0 - 0.55 * u * u);
}
vec4 RT(int i) { return texelFetch(uRt, ivec2(i & TWM, i >> LOG), 0); }
// K1414: a band arm's material at sample sf (a segment+fraction position): its section colour mixed to gold
// (K1424 s2: and in .a that gold, which the border look's interior paints). sf counts KEPT samples
// (GfRouteTable.keptAt), the look tables' own index, so it reads them directly: lkColour and lkPaint count the
// chain's vertices and take a leading extension off with two dependent fetches each (K1424 s3: the pass time).
vec4 lkMat(int c, float sf) {
  vec4 H = LKT(c);
  if (H.z < 1.0) return vec4(0.0);
  bool closed = H.w > 0.5;
  float s = closed ? mod(sf, H.z) : clamp(sf, 0.0, max(H.z - 1.0, 0.0));
  int k = int(floor(s)); float u = fract(s);
  int last = closed ? int(H.z) : int(H.z) - 1;
  if (k >= last) { k = last; u = 0.0; }
  int k1 = min(k + 1, last); int O = int(H.x); int b = int(H.y);
  vec3 col = mix(lkAt(O, LKP(b + k)), lkAt(O, LKP(b + k1)), u);
  float g = mix(PT(b + k), PT(b + k1), u);
  return vec4(mix(col, uGold, g), g);
}
// K1627 s2: arm c's s where the pixel p projects onto the arm's segment at s (its tangent point T's s): s plus p's run
// along that segment from T, in the segment's s per length (cornerArmS's twin)
float lkArmS(int c, float s, vec2 p, vec2 T) {
  vec2 q = lookQs(c, s); int v = int(F(uOCh + 3 * c).x) + int(q.x);
  vec4 A = F(uOV + v); vec4 B = F(uOV + v + 1);
  vec2 d = B.xy - A.xy; float l2 = dot(d, d);
  return l2 > 0.0 ? s + dot(p - T, d) * (B.z - A.z) / l2 : s;
}
// K1627 s2: a corner's colour and gold at p. Each arm's colour (gold mixed in) at p's projection onto it, blended by
// p's distances to the two arms' outline lines (cornerMixW): arm A's alone on A's outline, B's alone on B's, so the
// corner runs from one thread's colour to the other's with no edge and meets each thread in its own colour. The
// label's flat tangent-point colour drew each half of the corner in one colour, a hard edge where the halves met.
// K1456 S17: the label's own read is the loop's first trip (lab at lq0, or at lkSb when the label is no piece), the
// corner's two arms (k >= 0 only) the next two, so lookQs, lkWalk, lkColourW and lkPaintW have one call site each
// for all three. Trip 0 writes the label's colour (lkCo, lkOwnC), its walk W and gold gp, as main did; a corner then
// takes its blend of the arms' over them, as main's old lkCornerMix call did. Returns the label's lq.
vec2 lkCornerMix(int lab, int k, vec2 p, vec2 lq0, inout vec4 W, inout float gp) {
  vec4 K2 = vec4(0.0); vec4 K3 = vec4(0.0); vec4 K4 = vec4(0.0); vec4 K5 = vec4(0.0);
  if (k >= 0) { K2 = F(uOK + 6 * k + 2); K3 = F(uOK + 6 * k + 3); K4 = F(uOK + 6 * k + 4); K5 = F(uOK + 6 * k + 5); }
  vec2 lq = lq0;
  // K1456 S1b: the two arms in one loop (one inlined copy of each arm read; FXC keeps a two-pass loop rolled)
  vec3 a = vec3(0.0); vec3 b = vec3(0.0); float ga = 0.0; float gb = 0.0;
  for (int i = 0; i < 3; i++) {
    if (i > 0 && k < 0) break;
    int c = i == 0 ? lab : int(i == 1 ? K3.x : K3.y);
    vec2 q = lq0;
    if (i > 0 || lkJb < 0) { float sq = lkSb; if (i > 0) sq = lkArmS(c, i == 1 ? K3.z : K3.w, p, i == 1 ? K4.zw : K5.xy); q = lookQs(c, sq); }
    vec4 wq = lkWalk(c, q); vec4 cw = lkColourW(c, wq); float g = lkPaintW(wq); vec3 col = mix(cw.rgb, uGold, g);
    if (i == 0) { lq = q; W = wq; lkCo = vec4(col, cw.a); lkOwnC = cw.rgb; gp = g; }
    else if (i == 1) { lkQa = q; a = col; ga = g; } else { lkQb = q; b = col; gb = g; }
  }
  if (k >= 0) {
    float dA = max(0.0, -dot(p - K4.zw, K2.xy)); float dB = max(0.0, -dot(p - K5.xy, K2.zw));
    float w = dA + dB > 0.0 ? dA / (dA + dB) : 0.5;
    lkCo.rgb = mix(a, b, w); gp = mix(ga, gb, w);
  }
  return lq;
}
// K1414: the label foot's sample float and the pixel's distance from the foot point (the rim's across)
vec2 lkFoot(int c, vec2 q, vec2 p) {
  vec4 C0 = F(uOCh + 3 * c); int v = int(C0.x) + int(q.x);
  vec4 A = F(uOV + v); vec4 B = F(uOV + v + 1);
  float sf = q.x + q.y;
  if (!(C0.z > 0.5) && F(uOV + int(C0.x)).z < 0.0) sf -= 1.0;
  return vec2(sf, length(p - mix(A.xy, B.xy, q.y)));
}
// K1424 (26C): the label's fan disc ordinal from the baked fan table (gf_look.ts fanAt's
// twin): the nearest kept sample's disc + 1, 0 = no routed fan. Fan pixels are exactly
// the samples on a routed junction's arms within the fan reach of their roots, so a
// turn-centre pixel won by a third arm still reads its junction here.
int lkFan(int c, vec2 q) {
  vec4 H = LKT(c);
  if (H.z < 1.0) return -1;
  bool closed = H.w > 0.5;
  int k = int(q.x); float u = q.y;
  if (!closed && F(uOV + int(F(uOCh + 3 * c).x)).z < 0.0) k -= 1;
  int last = closed ? int(H.z) : int(H.z) - 1;
  int kk = u < 0.5 ? k : k + 1;
  if (kk < 0) kk = 0;
  if (kk > last) kk = last;
  return int(RT(int(RT(0).w + 0.5) + int(H.y + 0.5) + kk).x + 0.5) - 1;
}
// K1414: the K81 route bands over the label's colour (junction_field's junctionField, band part):
// a routed junction's web outside its bands reads the untraveled material (its disc), inside a band
// the two arms' composed material blended over tau in [-m, m], oldest band first. ROUTE_BAND_RAMP
// 2.5 px centred on the thread half-width (uH); inside the turn the whole wedge takes the band.
// K1424 s2: gp is the label's gold, which the border look paints (o2, not o1): it takes the
// band's gold and the web's suppression with the colour, or that look's junction kept neither.
// K1424 s3: the band is a thread, so it carries its own border round the turn: lkRI is form B's stroke
// (band2) at the band's tube edge, lkRE the border look's edge fade measured from the band, lkRT its
// weight (the tube's coverage). The label site takes the stroke into ink and the fade into lkE.
float lkRI = 0.0; float lkRT = 0.0; float lkRE = 0.0;
// K1424 s5: whether label lab at sample ls lies on a routed arm of disc d (an arm one of d's bands draws)
bool lkFanArm(int lab, float ls, int d, int nB) {
  int nB2 = min(nB, 256); // K1456 S17: the bound FXC cannot unroll (the same trips)
  for (int bj = 0; bj < nB2; bj++) {
    if (int(RT(6 + 6 * bj).x + 0.5) != d) continue;
    vec4 J0 = RT(1 + 6 * bj); vec4 J1 = RT(2 + 6 * bj); vec4 J4 = RT(5 + 6 * bj);
    int jA = int(J0.z + 0.5); int jB = int(J0.w + 0.5);
    if (lab == jA && J1.w != 0.0 && (ls - J1.y) / J1.w > -0.25) return true;
    if (jB >= 0 && lab == jB && J4.x != 0.0 && (ls - J1.z) / J4.x > -0.25) return true;
  }
  return false;
}
vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp) {
  lkRI = 0.0; lkRT = 0.0; lkRE = 0.0;
  vec4 hd = RT(0);
  int nB = int(hd.x + 0.5); int nD = int(hd.y + 0.5); int dBase = int(hd.z + 0.5);
  if (nB <= 0 && nD <= 0) return col;
  vec3 outc = col;
  float ls = lq.x + lq.y;
  // K1424: suppression by fan membership: a fan pixel of a routed junction reads the
  // untraveled material (its section colour, no gold) outside the bands, whatever
  // arm or corner won the pixel - today's fan base, exactly.
  int fanD = lkFan(lab, lq);
  if (fanD >= 0 && fanD < nD) {
    vec4 D0 = RT(dBase + 4 * fanD);
    if (length(p - D0.xy) < D0.z && !(D0.w > 0.5)) { outc = lkOwnC; gp = 0.0; }
  }
  // (26C: the former arc-based disc loop is the fanD test above)
  float rw = 1.25 * 2.0 * uAA;
  int nB3 = min(nB, 256); // K1456 S17: the bound FXC cannot unroll (the same trips)
  for (int bi = 0; bi < nB3; bi++) {
    vec4 H0 = RT(1 + 6 * bi); vec4 H1 = RT(2 + 6 * bi); vec4 H2 = RT(3 + 6 * bi); vec4 H3 = RT(4 + 6 * bi); vec4 H4 = RT(5 + 6 * bi); vec4 H5 = RT(6 + 6 * bi);
    int bDisc = int(H5.x + 0.5); bool inFan = fanD == bDisc;
    vec2 vH = p - H2.xy; float lvH = length(vH);
    if (lvH > H2.w) continue;
    int nv = int(H0.y + 0.5); int cA = int(H0.z + 0.5); int cB = int(H0.w + 0.5); int vo = int(H0.x + 0.5);
    // K1456 S17: the turn's sector test (the pixel between the arms through the mid direction), read once: inT is it
    // inside the disc on a fan pixel, the band's border below is it on its own (the same products, the same tests)
    bool sec = false;
    if (H4.w > 0.5 && cB >= 0 && lvH > 1e-6) {
      vec2 vn = vH / lvH; vec2 md = H4.yz;
      sec = (H3.x * md.y - H3.y * md.x) * (H3.x * vn.y - H3.y * vn.x) >= -1e-4 && (md.x * H3.w - md.y * H3.z) * (vn.x * H3.w - vn.y * H3.z) >= -1e-4;
    }
    vec2 bA = vec2(1e20, 0.0); vec2 bB = vec2(1e20, 0.0);
    vec4 q0 = RT(vo); vec4 q0s = q0;
    int nk1 = min(nv - 1, 63); // K1456 S17: the bound FXC cannot unroll (the same trips)
    for (int k = 0; k < nk1; k++) {
      vec4 q1 = RT(vo + 1 + k);
      vec2 d = q1.xy - q0.xy;
      vec2 w = p - q0.xy;
      float l2 = dot(d, d);
      float u = l2 > 1e-12 ? clamp(dot(w, d) / l2, 0.0, 1.0) : 0.0;
      float dz = q1.z - q0.z;
      float uz = dz > 1e-9 ? clamp(-q0.z / dz, 0.0, 1.0) : step(q0.z, 0.0);
      if (q0.z <= 0.0) {
        float ua = min(u, uz);
        vec2 oa = w - d * ua;
        float da = dot(oa, oa);
        if (da < bA.x) bA = vec2(da, mix(q0.z, q1.z, ua));
      }
      if (q1.z >= 0.0) {
        float ub = max(u, uz);
        vec2 ob = w - d * ub;
        float db = dot(ob, ob);
        if (db < bB.x) bB = vec2(db, mix(q0.z, q1.z, ub));
      }
      q0 = q1;
    }
    bool nearA = bA.x <= bB.x;
    float bd = sqrt(nearA ? bA.x : bB.x);
    // K1424 s3 (b): the nearest point is the polyline's end vertex (its round cap), where the band's tube
    // ends inside the arm's gold, not on the thread's edge: no band stroke there (A_4 ji108).
    bool atEnd = nv > 1 && abs((nearA ? bA.y : bB.y) - (nearA ? q0s.z : q0.z)) < 1e-4;
    float cov = 1.0 - ss(uH - rw, uH + rw, bd);
    bool inT = inFan && sec && lvH < H2.z;
    if (inT) cov = 1.0;
    // the label's own arm of this band (chain alone cannot tell a junction's two
    // same-chain arms apart: the third arm's along is negative from the root)
    float alongA = H1.w != 0.0 ? (ls - H1.y) / H1.w : -1.0;
    float alongB = H4.x != 0.0 ? (ls - H1.z) / H4.x : -1.0;
    bool armPixel = (lab == cA && alongA > -0.25) || (cB >= 0 && lab == cB && alongB > -0.25);
    // K1424 s3 (a): within the turn (an arm's own pixel nearer the junction than the turn's arc d, H5.y)
    // the band is its tube, so an arm pixel outside it loses the arm's gold, as a fan pixel does inside
    // the disc: a disc smaller than d left that gold outside the tube, a step ending at the disc's rim
    // with paper beyond (ji109's notch). The gold only: the fill look's colour is untouched.
    if (cB >= 0 && !inT && ((lab == cA && alongA > -0.25 && alongA < H5.y) || (lab == cB && alongB > -0.25 && alongB < H5.y))) gp *= 1.0 - ss(uH - uAA, uH + uAA, bd);
    // K1424 s3 (b): past the fan disc the tube can still cover a junction arm's mouth (the third arm, or
    // an arm's far side); such a pixel joins the band as a fan pixel does, so the gold runs to the tube's
    // edge, where the band's border runs, instead of stopping on the label seam with no stroke (A_4 ji109).
    if (web && cB >= 0 && cov > 0.0 && !armPixel && !inFan && bDisc >= 0 && bDisc < nD) {
      int dq = dBase + 4 * bDisc; vec4 Da = RT(dq + 1); vec4 Db = RT(dq + 2); vec4 Ds = RT(dq + 3);
      for (int ai = 0; ai < 4; ai++) {
        float ch = ai == 0 ? Da.x : ai == 1 ? Da.z : ai == 2 ? Db.x : Db.z;
        float s0 = ai == 0 ? Da.y : ai == 1 ? Da.w : ai == 2 ? Db.y : Db.w;
        float st = ai == 0 ? Ds.x : ai == 1 ? Ds.y : ai == 2 ? Ds.z : Ds.w;
        if (ch >= 0.0 && int(ch + 0.5) == lab && st > 0.0 && abs(ls - s0) / st < H1.x) inFan = true;
      }
    }
    // K1424 s4: the tube can run over a NEIGHBOURING routed junction's fan (A_4 ji109: the turn's outer
    // side); under the band's own width that pixel joins the band too, so the gold and the band's border
    // run whole round the turn instead of stopping on the fans' seam. Not on the line's end cap (the tube
    // ends inside the arm's gold there), so a band never spills into the next junction past its own end.
    // K1424 s5: only where the label is a ROUTED arm of that fan's junction (an arm one of its bands
    // draws), and not where the label crosses over the band's own thread (the label's gap window covers
    // the band's thread at the tube's nearest point). A_4 ji15's gold block was ji16's band running under
    // an off-route thread that crosses over it, inside ji132's fan; ji109's pixels are ji109's routed arm.
    // K1424 s7: and only where the band's thread there passes UNDER another pass (its gap window names an
    // over chain, not the label). Read in the shader at every pixel c5 changed: A_4 ji109's 151 px have the
    // band's chain 39 under chain 39's own over pass (109 px) or chain 38 (42 px), label 65 uncrossed; seed
    // 7's dents (ji151 8 px, ji152's band on chain 63; ji153 6 px, ji159's band on 66) have the band's
    // thread uncrossed, over a fan pixel its own junction's band had already painted gold.
    if (web && cB >= 0 && cov > 0.0 && !armPixel && !inFan && !atEnd && fanD >= 0 && fanD < nD && lkFanArm(lab, ls, fanD, nB)) {
      float zz = nearA ? bA.y : bB.y;
      float bs = zz <= 0.0 ? H1.y - zz * H1.w : H1.z + zz * H4.x;
      vec3 gw = lkGwSlot(zz <= 0.0 ? cA : cB, vec2(floor(bs), fract(bs)));
      if (gw.x >= 0.0 && int(gw.x + 0.5) != lab) inFan = true;
    }
    // K1424 s1: a web pixel in this band's fan draws whatever arm labels it (today's
    // band covers every field pixel within cov; a third arm's flank was a hard seam)
    if (cov > 0.0 && ((web && (armPixel || inFan)) || (!web && inFan && inT))) {
      float wB = nearA ? 0.0 : 1.0;
      if (inT) { float da = sqrt(bA.x); float db = sqrt(bB.x); float s = max(0.5 * min(da, db), 1e-6); wB = ss(-s, s, da - db); }
      vec4 bm = vec4(0.0); float wsum = 0.0;
      for (int sd = 0; sd < 2; sd++) {
        float ws = sd == 0 ? 1.0 - wB : wB;
        if (ws <= 0.0) continue;
        float tau = sd == 0 ? bA.y : bB.y;
        float sArm = sd == 0 ? H1.y + H1.w * max(-tau, 0.0) : H1.z + H4.x * max(tau, 0.0);
        float stp = abs(sd == 0 ? H1.w : H4.x);
        vec4 AH = LKT(sd == 0 ? cA : cB);
        float ad = abs(ls - sArm);
        if (AH.w > 0.5 && AH.z > 1.0) ad = min(ad, abs(AH.z - ad));
        // K1424: a fan pixel takes the band's material by tau alone (its label may
        // be a third arm, whose sample float cannot be compared to the band's)
        if (!inFan && (!(stp > 0.0) || ad / stp > 1.25)) continue;
        // K1424 s1: an arm's read never lerps across its joint (the sample interval holding
        // sA/sB): the span ends at the slot, so the joint's far sample put an ungilded stripe
        // across the band at tau 0. Today floors its band read at strip texel 1 likewise.
        float mA = H1.y + H1.w * max(-tau, 0.0);
        mA = H1.w < 0.0 ? min(mA, floor(H1.y)) : max(mA, ceil(H1.y));
        float mB = H1.z + H4.x * max(tau, 0.0);
        mB = H4.x < 0.0 ? min(mB, floor(H1.z)) : max(mB, ceil(H1.z));
        // K1456 S1b: both arms' reads in one loop (one inlined lkMat)
        vec4 sm = vec4(0.0); vec4 smB = vec4(0.0);
        for (int e = 0; e < 2; e++) {
          if (e == 1 && cB < 0) break;
          vec4 m = lkMat(e == 0 ? cA : cB, e == 0 ? mA : mB);
          if (e == 0) sm = m; else smB = m;
        }
        if (cB >= 0) sm = mix(sm, smB, ss(-H1.x, H1.x, tau));
        bm += ws * sm; wsum += ws;
      }
      if (wsum > 0.0) {
        outc = mix(outc, bm.rgb / wsum, cov); gp = mix(gp, bm.a / wsum, cov);
        // K1424 s3: along the arms the tube's edge is the thread's own (the stroke and the fade are the
        // field's); at the turn, across a third arm's mouth or the junction's bulge the field draws no
        // outline, so the band's own runs on. Not on the turn's inner side (the sector between the arms
        // through the mid direction), where the inner wedge fills the band to the outline: there the tube's
        // edge lies inside gold (A_4 ji16).
        if (!inT && !sec && !atEnd) {
          float x = uH - bd;
          lkRI = max(lkRI, (1.0 - ss(uW - uAA, uW + uAA, x)) * ss(-uAA, uAA, x));
          float t = 1.0 - ss(uH - uAA, uH + uAA, bd);
          if (t > lkRT) { lkRT = t; lkRE = 0.7 * ss(0.62, 0.85, clamp(bd / uH, 0.0, 1.0)); }
        }
      }
    }
  }
  return outc;
}
// K1414: the hover rim over the label's colour (paint_math kPaintAt's RIM along the run, shaped
// across by kRimAcross from the foot distance; kRimOver's whitening). uRimA = (chain, run start,
// run end, hover point) in sample floats, uRimB = (end gap, strength, length, end fade) in world
// arc, uRimC = (rim scale, K_BAND, arc per sample, closed). Not on webs: the end gap keeps the
// junction reach dark, as today's arm strips carry no across coordinate.
float lkRimF(int lab, vec2 lq, vec2 p) {
  int rc = int(uRimA.x + 0.5);
  // (the run's range check follows)
  if (rc < 0 || rc != lab || !(uRimB.y > 0.0)) return 0.0;
  vec2 ft = lkFoot(lab, lq, p);
  float s0 = uRimA.y; float s1 = uRimA.z;
  float s = ft.x;
  if (uRimC.w > 0.5) s = s0 + mod(s - s0, max(LKT(lab).z, 1.0));
  if (s < s0 || s > s1) return 0.0;
  float arcPer = uRimC.z;
  float d = abs(s - uRimA.w) * arcPer;
  float dEnd = min(s - s0, s1 - s) * arcPer;
  float span = (s1 - s0) * arcPer;
  float fade = min(max(uRimB.w, 1e-4), max(1e-4, 0.6 * (0.5 * span - uRimB.x)));
  float g = uRimB.y * (1.0 - ss(0.0, 1.0, d / max(uRimB.z, 1e-4))) * ss(0.0, 1.0, (dEnd - uRimB.x) / fade);
  if (!(g > 0.0)) return 0.0;
  float e = clamp(ft.y / uH, 0.0, 1.0);
  float rim = g * (1.0 - ss(0.0, 1.0, ((1.0 - e) / 0.85) * uRimC.x));
  return rim > 0.0 ? rim : 0.0;
}
vec2 lkTan(int c, float q) {
  vec4 C0 = F(uOCh + 3 * c); int v = int(C0.x) + int(q);
  vec4 A = F(uOV + v); vec4 B = F(uOV + v + 1);
  vec2 t = B.xy - A.xy; float l = length(t);
  return l > 0.0 ? t / l : vec2(1.0, 0.0);
}
// K1460: chain c's tangent at segment q.x, fraction q.y: central-difference tangents at the segment's ends blended
// by q.y (today's gap shader: its under tangent is the ribbon's per-vertex tangent, interpolated; its over tangent
// is blended so). lkTan's per-segment direction steps at every vertex, and the fade's width (fade * sin) with it:
// wedge-shaped bands and a stepped edge on a long fade along a curved thread.
vec2 lkTanS(int c, vec2 q) {
  vec4 C0 = F(uOCh + 3 * c); int v0 = int(C0.x); int nv = int(C0.y); bool closed = C0.z > 0.5;
  int k = int(q.x); int n = closed ? nv - 1 : nv;
  int im = closed ? pmod(k - 1, n) : max(k - 1, 0); int i0 = closed ? pmod(k, n) : k;
  int i1 = closed ? pmod(k + 1, n) : min(k + 1, nv - 1); int i2 = closed ? pmod(k + 2, n) : min(k + 2, nv - 1);
  vec2 ta = F(uOV + v0 + i1).xy - F(uOV + v0 + im).xy; vec2 tb = F(uOV + v0 + i2).xy - F(uOV + v0 + i0).xy;
  ta /= max(length(ta), 1e-6); tb /= max(length(tb), 1e-6);
  vec2 t = mix(ta, tb, q.y); float l = length(t);
  return l > 1e-6 ? t / l : lkTan(c, q.x);
}
// K1459: today's junction cuts over the baked per-side margins (fabric_sdf kJunctionCut /
// kJunctionSideCut): 1 outside, 0 deep inside the fan's share, a one-pixel ramp at the edge.
// The pixel's side is the sign of its lateral offset from the label's centreline: sd < 0 is the
// (t.y, -t.x) edge, the entry's RIGHT in samp_table's terms (the bake puts the right margin in .z).
// K1456 S1b: tn and ft are the label's tangent and foot point (main's lkRd, one read per pixel).
float lkJCut(vec2 tn, vec2 ft, vec2 p, vec4 f1) {
  float sd = dot(p - ft, vec2(-tn.y, tn.x));
  float mg = sd < 0.0 ? f1.z : f1.w;
  if (mg < -1e8) return 1.0;
  return 1.0 - clamp(mg / max(2.0 * uAA, 1e-5) + 0.5, 0.0, 1.0);
}
// the cut at distance d from an over centreline (gap_mask.ts gapKeepAt's ramp), inside today's window
// (K1423: the cut lives only inside the window marched along the under thread, and its fade part
// dissolves over the window's last half fade of arc)
// K1458: sc = the side's (margin, fade) clearance scales near a fused joint (today's marginScale / fadeScale)
// K1584 s6: lkBs (1 but at a ball, lkBall) scales an open border's margin and fade; a closed one (sc.x < 0) keeps its own
float lkCut(float d, float sinT, float exg, float wm, float pxw, vec2 sc) {
  float inner = ss(uH - uAA, uH + uAA, d);
  float bs = sc.x > 0.0 ? lkBs : 1.0;
  float fw = max(uLkF * sc.y * bs * max(sinT, 0.2), 2.0 * uAA);
  float e = d - uH - uLkG * sc.x * bs;
  float kk = clamp((e + 0.5 * pxw) / max(fw, pxw), 0.0, 1.0);
  float cut = (1.0 - kk * kk * (3.0 - 2.0 * kk)) * inner * exg;
  if (uGwLive > 0.5) {
    float fs = clamp(wm / max(0.5 * uLkF, pxw), 0.0, 1.0);
    fs = mix(1.0, fs * fs * (3.0 - 2.0 * fs), clamp(e / pxw, 0.0, 1.0));
    cut *= clamp(wm / pxw + 0.5, 0.0, 1.0) * fs;
  }
  return cut;
}
// K1584 s6 (Levi, 2026-11-24: "taper the gap--it should be widen out from the ball center, so it shows as a wedge cut
// out from the center; the fade should then also taper here"): a tight turn's ball (K1572 s41, the corner's texel 5 .w)
// on the label's own chain, within ${lkF(GAP_BALL_ARC)} of arc of the corner's tangent point there, scales the gap's
// margin and fade by the pixel's distance from the ball's centre over the ball's radius (fillet radius + W): no gap at
// the centre, the ordinary gap where the ball ends. The pixel's corner list (kk, nk) holds every corner in reach.
// K1584 s10: every tight turn scales its gap so (.x, as stage 8 did). A turn opening under GAP_WEDGE_THETA (.w = 1 +
// angle) also opens its wedge (.y): out to ${lkF(GAP_OPEN_FULL)} ball radii its own chain's gap takes the ordinary border
// code, tapering back to the slot's own code by ${lkF(GAP_OPEN_END)} radii, so the wedge leaves the ball at the ordinary
// gap's width. CPU twins: ballScaleAt, ballOpenAt.
vec2 lkBall(vec2 p, int c, float arc) {
  float s = 1.0; float tw = 0.0;
  for (int i = 0; i < nk; i++) {
    int k = kk[i] & 32767;
    vec4 K5 = F(uOK + 6 * k + 5);
    if (K5.w < 0.5) continue;
    vec4 K3 = F(uOK + 6 * k + 3);
    if (!((int(K3.x) == c && abs(arc - K3.z) < ${lkF(GAP_BALL_ARC)}) || (int(K3.y) == c && abs(arc - K3.w) < ${lkF(GAP_BALL_ARC)}))) continue;
    vec4 K0 = F(uOK + 6 * k);
    float r = length(p - K0.xy) / max(K0.z + uW, 1e-6);
    s = min(s, r);
    if (K5.w < ${lkF(Math.fround(1 + GAP_WEDGE_THETA))}) tw = max(tw, 1.0 - smoothstep(${lkF(GAP_OPEN_FULL)}, ${lkF(GAP_OPEN_END)}, r));
  }
  return vec2(clamp(s, 0.0, 1.0), tw);
}
// K1604 s11: the inherited windows at segment q of chain c on p's border (gf_inherit.ts; stage 10's inhAt): per named
// over, its window lerped between the segment's two vertices (a vertex without that over reads -64) and the nearer
// vertex's entry (over sample, scan, codes, the crossing's sinX). At most four overs: two slots per vertex and border.
// K1604 s16: iTp = the entry's taper flag (B.w; gf_inherit.ts gfInheritRows' mc)
int iN = 0; int iO[4]; float iW[4]; float iNk[4]; float iScn[4]; vec2 iSc[4]; float iSx[4]; float iTp[4];
void lkInhPut(int e, float wm) {
  if (iN >= 4) return;
  vec4 A = GW4(e); vec4 B = GW4(e + 1);
  iO[iN] = int(A.x + 0.5); iW[iN] = wm; iNk[iN] = A.z; iScn[iN] = A.w; iSc[iN] = B.xy; iSx[iN] = B.z; iTp[iN] = B.w; iN++;
}
void lkInhAt(int c, vec2 q, vec2 p, vec2 tu) {
  iN = 0;
  if (uGi <= 0) return;
  vec4 Hd = GW4(uGi + c);
  if (Hd.x < 0.0) return;
  int k = int(q.x); float u = q.y; int kLo = int(Hd.y); int kHi = int(Hd.z);
  bool hA = k >= kLo && k <= kHi; bool hB = k + 1 >= kLo && k + 1 <= kHi;
  if (!hA && !hB) return;
  vec2 fU = lkFoot(c, q);
  int eA = int(Hd.x) + 8 * (k - kLo) + ((tu.x * (p.y - fU.y) - tu.y * (p.x - fU.x)) < 0.0 ? 0 : 4); int eB = eA + 8;
  float a0 = hA ? GW4(eA).x : -1.0; float a1 = hA ? GW4(eA + 2).x : -1.0;
  vec2 b0 = hB ? GW4(eB).xy : vec2(-1.0); vec2 b1 = hB ? GW4(eB + 2).xy : vec2(-1.0);
  // K1456 S17: the A vertex's two slots, then the B vertex's own, as one loop (t < 2: A's slot t, else B's slot
  // t - 2), so lkInhPut has one call site; each trip puts what its old loop's trip put, in the same order
  for (int t = 0; t < 4; t++) {
    int s = t & 1; int e = eB + 2 * s; float wm = 0.0;
    if (t < 2) {
      float o = s == 0 ? a0 : a1;
      if (o < 0.0) continue;
      int eS = eA + 2 * s; float wa = GW4(eS).y;
      int f = b0.x == o ? eB : b1.x == o ? eB + 2 : -1; float wb = f == eB ? b0.y : f >= 0 ? b1.y : -64.0;
      e = u < 0.5 || f < 0 ? eS : f; wm = mix(wa, wb, u);
    } else {
      vec2 b = s == 0 ? b0 : b1;
      if (b.x < 0.0 || b.x == a0 || b.x == a1) continue;
      wm = mix(-64.0, b.y, u);
    }
    lkInhPut(e, wm);
  }
}
// K1604 s14: the inherited far term's depth gate, tapered past its edge (GAP_INH_TAPER_*). e = O's depth at its near
// point sN less (key + zt). Above (e > 0): 1, as before. Below by EZ or more: 0, as before. Between: the arc to the
// nearest point of O within LZ either way that rises above the key (a linear crossing between NS steps), as
// 1 - ss(0, LZ, that arc), times 1 - ss(EZ / 2, EZ, -e). Restores mz (depth() writes it). K1633: every program (the tier handles a flagged arc itself; it no longer routes it to the full program).
// K1656 s1 (on = true, lkInhRzOn's): a named inherited over's cut past its depth gate (e = pkey - key - zt > 0) eases
// in along the length: ss(0, GAP_INH_NAMED_EASE, the arc along O from sN to where O falls back to the key), linear
// between steps. K1456 S16: one body for both, called from one site in lkGap; each mode's constants and tests are its
// old function's.
float lkInhRzT(int o, float sN, float e, float key, bool on) {
  if (!on) { if (e > 0.0) return 1.0; if (-e >= ${lkF(GAP_INH_TAPER_DEPTH)}) return 0.0; }
  float mz0 = mz; float st = on ? ${lkF(GAP_INH_NAMED_EASE / GAP_INH_TAPER_STEPS)} : ${lkF(GAP_INH_TAPER_ARC / GAP_INH_TAPER_STEPS)};
  float L = on ? ${lkF(GAP_INH_NAMED_EASE)} : ${lkF(GAP_INH_TAPER_ARC)}; float best = L;
  // K1456 S17: the two directions' steps in one loop (trip t: direction t / steps, step t % steps + 1); a crossing
  // ends its direction's run (dn), as the inner loop's break did
  float dir = -1.0; float pe = e; bool dn = false;
  for (int t = 0; t < ${2 * GAP_INH_TAPER_STEPS}; t++) {
    int k = t < ${GAP_INH_TAPER_STEPS} ? t + 1 : t - ${GAP_INH_TAPER_STEPS - 1};
    if (k == 1) { dir = t == 0 ? -1.0 : 1.0; pe = e; dn = false; }
    if (dn) continue;
    float s = sN + dir * float(k) * st;
    float ek = depth(o, s, keyBin(o, s)) - key - uZt;
    if ((ek > 0.0) != on) { best = min(best, (float(k - 1) + pe / (pe - ek)) * st); dn = true; continue; }
    pe = ek;
  }
  mz = mz0;
  float r = ss(0.0, L, best);
  return on ? r : (1.0 - r) * (1.0 - ss(${lkF(0.5 * GAP_INH_TAPER_DEPTH)}, ${lkF(GAP_INH_TAPER_DEPTH)}, -e));
}// K1657 s2: the arm a corner label's gap is read on. A corner label read its gap at its nearer arm's fixed tangent
// point with the corner's key (that arm's z there less zt), so a corner on a fading strip (an arm's flagged arc,
// where the inherited windows name the over passes) took no cut while the strip's own pixels beside it did: a black
// block across the fade's end (A_7 (1764,693): the strip's arm is the corner's OTHER arm) or a black notch on its
// edge (A_d (892,1594): the nearer arm's tangent point sits higher than the strip, above the over pass). The gap is
// read on the label arm at the pixel's projection onto it (lkArmS, as lkCornerMix) when that arm is flagged there,
// else on the other arm at its projection when that one is, with that arm's z there less zt as the key; the arm read
// takes the label's chain, s and self-skip (lkSb, lkCs) in lkGap, and lkCF lifts K1627 s3's other-arm test from the
// inherited windows there (at A_d the over pass they name is the corner's other arm; the strip's own pixels have no
// such test). A corner with neither arm flagged keeps its tangent point, key and every test, pixel for pixel. Corner
// labels only: two lkWinM walks, and depth() at the arm read.
int lkCornerArm(int c, vec2 p, inout vec2 q, inout float key) {
  vec4 K3 = F(uOK + 6 * lkKib + 3);
  bool isA = c == int(K3.x) && lkSb == K3.z;
  // K1456 S1b: the label is one of the corner's arms (lkKib >= 0: c, lkSb = K3.x, K3.z or K3.y, K3.w), so its read
  // and the other arm's are lkCornerMix's, same pixel: arm A's when isA, else arm B's
  // One loop, one inlined lkWinM: i = 0 the label's own arm, i = 1 (unflagged) the other
  int oc = isA ? int(K3.y) : int(K3.x); float os = isA ? K3.w : K3.z;
  int cG = -1; vec2 qG = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    int ci = i == 0 ? c : oc; vec2 qi = (i == 0) == isA ? lkQa : lkQb;
    lkWinM(ci, qi);
    if (lkGF) { cG = ci; qG = qi; if (i == 1) { lkSb = os; lkCs = oc; } break; }
  }
  if (cG < 0) return c;
  float mz0 = mz; float a = lkArc(cG, qG); key = depth(cG, a, keyBin(cG, a)) - uZt; mz = mz0;
  q = qG; lkCF = true;
  return cG;
}
vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {
  float g = 0.0; float gA = 0.0;
  vec2 tu = lkTanS(cU, qU);
  lkGF = false;
  float pxw = 2.0 * uAA;
  vec3 sl = vec3(-1.0, 0.0, 0.0);
  float wm = 1e3;
  if (uGwLive > 0.5) wm = lkWinSl(cU, qU, pxw, sl);
  // K1604 s11: on a flagged arc (an end chain's stretch beside a crossing it continues the under thread of), the
  // inherited windows name more over passes, and no piece cuts outside a window (stage 10's noWide)
  bool iF = lkGF;
  iN = 0;
  if (iF) lkInhAt(cU, qU, p, tu);
  // K1584 s4: the slot's border codes (GfGapTable: the left border's in z's fraction, the right border's in x's at quarter
  // scale, s7; (fade * 32 + margin) of 31): the pixel takes its own border's (its side of the under tangent at its foot).
  // Code 0 closes that border's outline cut as the joint flag did (margin -1 px, 0.3 of the fade): the slot lies past
  // that border's joint room, on the joint's own outline, or nothing fits before its joint corner. The coverage (scA)
  // never reads the closure: it keeps the old clearance floors there.
  // K1584 s7 corner rule: the right code's 1024 bit (GAP_FAR_OFF) turns the outline's far term off (fo).
  vec2 sc = vec2(1.0); vec2 scA = sc; bool jf = false; bool fo = false;
  if (sl.x >= 0.0) {
    int pk = int(fract(sl.z) * 1024.0 + 0.5); int pkR = int(fract(sl.x) * 4096.0 + 0.5);
    fo = pkR >= 1024; pkR -= fo ? 1024 : 0;
    int pkL = pk;
    if (pkR != pk) { vec2 fU = lkFoot(cU, qU); if ((tu.x * (p.y - fU.y) - tu.y * (p.x - fU.x)) < 0.0) pk = pkR; }
    if (lkTw >= 1.0) fo = false;
    jf = pk == 0;
    // K1482 s16: a closed border's margin is -1 px (lkCut's e = d - uH - uLkG * sc.x, so sc.x = -pxw / uLkG): with no
    // margin the short fade began at the over's outline, and the first pixel past it kept 0.13-0.53 of the cut, a 1 px
    // light line between the over's outline and the under's at the joint (link A j60, j36, j143, t16e, j146, j157, t70s)
    sc = jf ? vec2(uLkG > 0.0 ? -pxw / uLkG : 0.0, 0.3) : vec2(float(pk - (pk / 32) * 32), float(pk / 32)) / 31.0;
    scA = jf ? vec2(0.5, 0.45) : sc;
    // K1733 (Levi, 2026-12-08: "The 'gap' shadow is half wide, half skinny on both threads"): the shadow gap draws
    // the coverage cut alone, so a slot whose two borders carry different codes (one s12 clean, margin and no fade;
    // the other the full cut) stepped the shadow at the under thread's centre. The shadow takes one code per slot,
    // the wider of the two borders' coverage scales; the outline cut (sc) and the background look keep their own.
    if (uGapSh > 0.0 && pkR != pkL) {
      vec2 aL = pkL == 0 ? vec2(0.5, 0.45) : vec2(float(pkL - (pkL / 32) * 32), float(pkL / 32)) / 31.0;
      vec2 aR = pkR == 0 ? vec2(0.5, 0.45) : vec2(float(pkR - (pkR / 32) * 32), float(pkR / 32)) / 31.0;
      scA = max(aL, aR);
    }
    // K1584 s10: a tight wedge's open form (lkBall .y): the ordinary code, the closure and the far-off flag lifted
    if (lkTw > 0.0) { sc = mix(sc, vec2(1.0), lkTw); scA = mix(scA, vec2(1.0), lkTw); if (lkTw >= 1.0) jf = false; }
  }
  // K1460 s4: the pixel's own arc and today's selfEx (both half-widths + margin + fade + the exit pad), for lkNearOn's
  // self crossing: its own thread is no over pass within sx of that arc (today's gapSegFull skip).
  float aU = lkArc(cU, qU);
  float sx = 2.0 * uH + uLkG + uLkF + ${lkF(GAP_EXIT_PAD)};
  // K1482 s8: inside a window the bake names, only that crossing's over thread cuts the OUTLINE (x: ink and the
  // border's flag lane; today's slot cuts by its own over pass alone). Any higher piece used to cut there too: a
  // tucked tail's host, which is a fused joint and no crossing (crossing_gaps.ts isJointPair), cut the tail's
  // outline in a neighbour crossing's window and left a dot or dash of it beside the host's outline (link A t1s,
  // t24s, t46e, t39s). K1561 (27Q): y (the coverage) takes the named over chain only inside a window too:
  // taking every higher piece there let a fused joint's host cut the coverage of a thread that had just come
  // out from under the named over thread and at once ended on the host (g41_user_tw64 j71), leaving a nub of
  // ground in the fill look beside the host. Outside a window (cS < 0) every higher piece still cuts both.
  int cS = sl.x >= 0.0 ? int(sl.x + 0.5) : -1;
  // K1482 s16: g0 is the outline cut without the closure (g where jf is false), which alone gates the coverage's
  // far-reach term below. Gated by the closed g (never above g0), a closed border could take that term where g0
  // had already passed 0.999, so the closure reached the coverage and with it the fill look; gated by g0 the
  // coverage (y) never reads the closure
  float g0 = 0.0;
  // K1627: a corner's own arm is no over pass of the corner. The corner's key is its nearer arm's z at the tangent
  // point less uZt, so outside a window every piece above that z cut it, the arm itself included where a crossing's
  // depth tent beside the junction lifts the arm toward the junction: a wedge of paper cut into the rounded corner
  // (Levi's link, 18 places on it). The arm skips itself within sx of the corner's arc, as lkNearOn's self crossing
  // does; any other thread's pass above it still cuts.
  bool cSelf = lkCs >= 0 && lkCs == cU;
  float cPer = 0.0;
  if (cSelf) { vec4 cC0 = F(uOCh + 3 * cU); if (cC0.z > 0.5) cPer = F(uOV + int(cC0.x) + int(cC0.y) - 1).z; }
  // K1627 s3: nor is the corner's OTHER arm, below its own height there. The corner's key is the nearer arm's z, and
  // the other arm's piece key (its z less pd zK) clears it out to pd = h (zB - zA) / uZt: where the other arm sits a
  // little above the nearer one at the junction (0.01-0.07 of depth on Levi's link), that reaches just past its own
  // outline into the rounded corner and cut a paper speck there (8 at 7 places on the link, the tip at a corner point
  // among them). The other arm cuts a corner only above its own z at its tangent point (the corner table's kZa / kZb),
  // in this loop and as the window's named over pass below (its key read at lkNearOn's point); every other thread
  // keeps the corner's key. Corner labels only (lkKib >= 0, lkJb < 0): two table reads, and depth() at the near point.
  int oC = -1; float oKey = key;
  if (lkKib >= 0 && lkJb < 0) {
    vec4 oK3 = F(uOK + 6 * lkKib + 3); vec4 oK4 = F(uOK + 6 * lkKib + 4);
    bool oIsA = cU == int(oK3.x) && lkSb == oK3.z;
    oC = oIsA ? int(oK3.y) : int(oK3.x);
    oKey = max(key, (oIsA ? oK4.y : oK4.x) - uZt);
  }
  // K1456 S16: lkGap's three loops in one, in their old order: trips a < np are the pieces (j = a), trip np the
  // window slot's own over (run on the slot's old gate), trips past it the named inherited overs (i = a - np - 1,
  // stopping once g >= 0.999 as before). lkTanS, lkArc, exAt, the two lkCut reads and the depth taper have one call
  // site each for all three (the compiler inlines every site). Each trip is its old statements on the same values:
  // the taper (lkInhRzT, lkInhRzOn's and lkInhRz's one body; it restores mz, so where it runs is no matter) runs
  // where the old loops ran theirs; depth runs where it did (every inherited trip, the slot only on the corner's
  // other arm oC); exAt and lkCut are pure, so a trip may read them before a test the old loop read them after.
  // K1458: the over thread past the candidate list's reach. A piece enters the list only within
  // rc = h + W + 2aa of the pixel, so the piece trips see the over thread only about W past its edge:
  // the ramp stopped there, a hard edge whatever the fade. Inside a window, the bake names the over
  // pass and its arc near this sample; the pass's true nearest point gives today's distance.
  // K1604 s11: each named inherited over's far term, as the slot's own, where that over lies above the pixel
  // K1604 s14: and tapering where it lies a little below (lkInhRz; above, rz is 1 and the cut is stage 11's)
  // K1604 s16: the taper only on a window the gate cuts somewhere (iTp); elsewhere the gate alone, as before s14
  for (int a = 0; a < np + 1 + iN; a++) {
    bool isP = a < np; bool w0 = a == np; bool inh = a > np;
    int j = isP ? a : 0; int ii = max(a - np - 1, 0);
    int o = -1; vec2 Q = vec2(0.0); float d = 0.0; float s = 0.0; float zN = 0.0;
    if (isP) {
      if (!(pkey[j] > key + uZt)) continue;
      Q = lookQ(j, p); o = PC(j); d = pd[j]; s = lkArc(o, Q);
      if (cSelf && o == cU) { float da = s - aU; if (cPer > 0.0) da -= cPer * floor(da / cPer + 0.5); if (abs(da) < sx) continue; }
      if (o == oC && !(pkey[j] > oKey + uZt)) continue;
    } else {
      if (w0 && !(uGwLive > 0.5 && wm > -pxw && g < 0.999 && sl.x >= 0.0)) continue;
      if (inh && g >= 0.999) break;
      o = w0 ? int(sl.x + 0.5) : iO[ii];
      if (inh && (iW[ii] <= -pxw || o == cS)) continue;
      vec3 N = lkNearOn(o, w0 ? sl.y : iNk[ii], w0 ? sl.z : iScn[ii], p, o == cU ? aU : -1.0, sx);
      if (N.y < 0.0) continue;
      Q = N.yz; d = N.x; s = lkArc(o, Q);
      if (inh || o == oC) zN = depth(o, s, keyBin(o, s));
      if (o == oC && (w0 || !lkCF) && !(zN - N.x * uZt / uH > oKey + uZt)) continue;
    }
    // the piece's branch: 1 outside a window, 2 the window's named over, 3 a named inherited over (window fI)
    int br = 0; int fI = -1;
    if (isP) {
      if (cS < 0 && !iF) br = 1;
      else if (o == cS) br = 2;
      else if (iN > 0) {
        // K1604 s11: a named inherited over cuts by its own window, fading at the crossing's angle (E's cut edge is U's)
        for (int i = 0; i < iN; i++) if (iO[i] == o) { fI = i; break; }
        if (fI < 0) continue;
        br = 3;
      } else continue;
    }
    int fJ = max(fI, 0);
    float sinT = iSx[ii];
    if (!inh) { vec2 to = lkTanS(o, Q); sinT = abs(tu.x * to.y - tu.y * to.x); }
    float exg = uExLive > 0.5 ? exAt(o, s).x : 1.0;
    float c1 = lkCut(d, sinT, exg, inh ? iW[ii] : wm, pxw, inh ? iSc[ii] : scA);
    bool c2i = br == 3; bool c2j = jf && (br == 2 || (w0 && !fo));
    float c2 = c1;
    if (c2i || c2j) c2 = lkCut(d, c2i ? iSx[fJ] : sinT, exg, c2i ? iW[fJ] : wm, pxw, c2i ? iSc[fJ] : sc);
    float rz = 1.0;
    if (inh && !(zN > key + uZt)) rz = 0.0;
    bool rzOn = c2i && c2 > 0.0 && iTp[fJ] < 0.5;
    if (rzOn || (inh && !(zN > key + uZt) && iTp[ii] > 0.5)) rz = lkInhRzT(o, s, rzOn ? pkey[j] - key - uZt : min(zN - key - uZt, 0.0), key, rzOn);
    if (br == 1) { gA = max(gA, c1); g = max(g, c1); } // K1561: inside a window (cS >= 0) the named piece adds its coverage cut with its outline cut
    else if (br == 2) { g = max(g, c2); g0 = max(g0, c1); gA = max(gA, c1); }
    else if (br == 3) { c2 *= rz; g = max(g, c2); gA = max(gA, c2); }
    else if (w0) {
      if (!fo) g = max(g, c2);
      if (gA < 0.999 && g0 < 0.999) gA = max(gA, c1);
    } else {
      if (!(rz > 0.0)) continue;
      float cN = c1 * rz; g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);
    }
    // K1417: no casing term (the composite clears the gap to the background in every look).
  }
  return vec2(g, gA);
}
// K1500: today's marker-disc cut (gap_mask.ts gapKeepAt, the n <= 1 branch) at the label's foot: radial
// from the disc centre (sin 1), inside the marched window; the CPU twin is gf_look.ts markerCutAt.
// Piece labels only (the lkMarker site): today's fan material takes the silhouette only, so a stub a
// junction fan covers keeps no marker fade (the exit stub on link A, measured in .claude/probes/K1500).
float lkMarker(int c, float arc, vec2 p) {
  float cut = 0.0;
  float pxw = 2.0 * uAA;
  for (int i = 0; i < 4; i++) {
    if (int(uMkA[i].w + 0.5) != c) continue;
    float total = uMkB[i].w;
    float off = arc - uMkB[i].x;
    if (total > 0.0) off -= total * floor(off / total + 0.5);
    float m = min(off + uMkB[i].y, uMkB[i].z - off);
    if (m <= -pxw) continue;
    float inWin = clamp(m / pxw + 0.5, 0.0, 1.0);
    float d = length(p - uMkA[i].xy);
    float e = d - uMkA[i].z - uLkG;
    float k = clamp((e + 0.5 * pxw) / max(uLkF, pxw), 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    float fs = clamp(m / max(0.5 * uLkF, pxw), 0.0, 1.0);
    fs = mix(1.0, fs * fs * (3.0 - 2.0 * fs), clamp(e / pxw, 0.0, 1.0));
    float exg = uExLive > 0.5 ? exAt(c, uMkB[i].x).x : 1.0;
    cut = max(cut, (1.0 - k) * inWin * fs * exg);
  }
  return cut;
}
// K1460: an antialiased fringe pixel has coverage but no label (the label needs d < h), so the site above never
// cut it, and the composite paints it in a labelled neighbour's colour: along the edge where form B's burial ends
// the under thread beside an over pass, the uncut fringe drew a dotted line across the faded under thread. Cut the
// fringe by its lowest covering piece's gap, keeping whatever pieces above that one cover the pixel.
// K1673: split in two around ONE lkGap call site in main (the labelled pixel's): lkFringeSel picks the piece (its index,
// kU through the out), main cuts its gap there, lkFringeCut applies it. FXC inlines every call, and lkGap's second copy
// (lkFringe's own call) was about a quarter of the full program's cold link; the statements and their order are the same.
int lkFringeSel(vec2 p, out float kU) {
  int jU = -1; kU = BIG;
  for (int j = 0; j < np; j++) { if (pd[j] < uH + uAA && pkey[j] < kU) { kU = pkey[j]; jU = j; } }
  // K1604 s11: a fringe pixel on a flagged arc with no piece within h + aa (a fillet's or corner's) takes the lowest
  // piece within h + INH_FR there (stage 10's FR). K1657 s1: when that lowest piece's arc is not flagged, the lowest
  // FLAGGED piece within h + INH_FR cuts instead (the edge pixel of a faded stub beside a lower unflagged thread was
  // left uncut: a speck or a notch on the fade's edge, A_c (1680,492), A_b (919,385))
  if (jU < 0 && uGi > 0) {
    for (int j = 0; j < np; j++) { if (pd[j] < uH + ${lkF(INH_FR)} && pkey[j] < kU) { kU = pkey[j]; jU = j; } }
    // K1456 S1b: one window read in one loop: t = -1 reads jU itself (flagged: kept), then the others in turn
    if (jU >= 0) {
      int jF = -1; float kF = BIG; bool keep = false;
      for (int t = -1; t < np; t++) {
        int j = t < 0 ? jU : t;
        if (t >= 0 && !(j != jU && pd[j] < uH + ${lkF(INH_FR)} && pkey[j] < kF)) continue;
        lkWinM(PC(j), lookQ(j, p));
        if (t < 0) { if (lkGF) { keep = true; break; } }
        else if (lkGF) { kF = pkey[j]; jF = j; }
      }
      if (!keep) { jU = jF; kU = kF; }
    }
  }
  return jU;
}
// g: the gap main's lkGap site cut for the fringe's piece (key kU); mk: the marker's cut there (main's lkMk, at the
// piece's arc at lookQ(jU, p)). K1456 S1b: one marker read and one cover scan for both forms.
void lkFringeCut(float kU, float mk, vec2 g, inout float ink, inout float cov) {
  // K1688: the shadow gap: the crossing's coverage cut becomes lkSh, the composite's darkening of the pixel's paint,
  // over the part the pieces above leave; what lies beneath the paint takes the gap's full shadow (lkShB; s2: scaled
  // like lkSh, it left the over thread's edge pixels light where its stroke draws less than its coverage). The
  // outline stays; a marker's gap still cuts
  bool sh = uGapSh > 0.0;
  if (sh) { if (!(max(g.y, mk) > 0.0)) return; }
  else { g = max(g, vec2(mk)); if (!(g.y > 0.0)) return; }
  float aS = 0.0;
  for (int j = 0; j < np; j++) { if (pkey[j] > kU + uZt) aS = max(aS, ss(-uAA, uAA, uH - pd[j])); }
  if (sh) {
    lkSh = uGapSh * g.y * (1.0 - aS); lkShB = uGapSh * g.y; lkShE = aS > 0.0 ? 1.0 : 0.0;
    ink *= 1.0 - mk * (1.0 - aS); cov *= 1.0 - mk * (1.0 - aS);
  } else { ink *= 1.0 - g.x * (1.0 - aS); cov *= 1.0 - g.y * (1.0 - aS); }
}
// K1688 s2: lkShE on a labelled pixel (key kL; gp its gap's coverage cut). Gapped: 1 within an aa of a piece above,
// where lkCut's inner term has eased the cut, and with it lkShB, by the over's coverage. Not gapped: 1 where a lower
// piece covers and the label and the pieces above it do not fully cover, inset one aa (an over thread's outer edge
// above a lower thread). Either way the over's stroke leaves part of the pixel to what lies beneath, whose shadow is
// the gap's full one beside it, the composite's to take.
float lkOverEdge(float kL, float gp) {
  bool lo = false; float aO = 0.0;
  for (int j = 0; j < np; j++) {
    if (gp > 0.0) { if (pkey[j] > kL + uZt && pd[j] < uH + uAA) return 1.0; continue; }
    if (pkey[j] < kL - uZt) { if (pd[j] < uH + uAA) lo = true; } else aO = max(aO, ss(-uAA, uAA, uH - uAA - pd[j]));
  }
  return lo && aO < 1.0 ? 1.0 : 0.0;
}
`;
const SITES: [string | RegExp, string, number][] = [
  // the second target (K1389 s2): the colour
  ["#else\nout vec4 o0;\n#endif", "#else\nlayout(location = 0) out vec4 o0;\nlayout(location = 1) out vec4 o1;\nlayout(location = 2) out vec4 o2;\n#endif", 1],
  // the ink band takes today's stroke profile (ribbon_shader.ts, K797b: edge = smoothstep(1 - bw, 1 - bw + fwA, e),
  // fwA = max(3 fwidth(vUV.y), 0.02), e = 1 - D / h): full from the edge to W - r, gone at W, r = max(1.5 px, 0.02 h)
  // (uAA is half a pixel), so on a thin thread the rim never reaches full, as today's. It ends at W, inside form B's
  // reach (W + aa): the tables' bins stay exact. The outer ramp is form B's (the fill's edge).
  ["float band2(float D) { return (1.0 - ss(uW - uAA, uW + uAA, D)) * ss(-uAA, uAA, D); }",
    "float band2(float D) { return (1.0 - ss(uW - max(3.0 * uAA, 0.02 * uH), uW, D)) * ss(-uAA, uAA, D); }", 1],
  // K1407 23A: band (the tangent terms' ramp) widens with band2
  ["float band(float D) { return 1.0 - ss(uW - uAA, uW + uAA, D); }",
    "float band(float D) { return 1.0 - ss(uW - max(3.0 * uAA, 0.02 * uH), uW, D); }", 1],
  // K1646 s2: the vertex cap (vtx, K1407 c3) bounds the band at a re-entrant outline vertex and takes the same
  // profile; with form B's reach (W + aa) it stood up to a pixel past both side bands' inner edges (A_6's nick)
  ["float fV = 1.0 - ss(vW - va, vW + va, dV);", "float fV = 1.0 - ss(vW - max(3.0 * va, 0.02 * vh), vW, dV);", 1],
  // layers(), LABRUN: a piece label, then a corner's
  ["labE = e; labC = PC(j); }", "labE = e; labC = PC(j); lkJ = j; lkK = pkey[j]; }", 1],
  ["labC = nearerA ? int(K3.x) : int(K3.y); }", "labC = nearerA ? int(K3.x) : int(K3.y); lkJ = -1; lkS = nearerA ? K3.z : K3.w; lkK = key; lkKi = k; }", 1],
  // layers(), the full program: per surface, then the top's
  ["scch[e] = PC(j);", "scch[e] = PC(j); lkj[e] = j; lkki[e] = -1;", 1],
  ["scch[e] = nearerA ? int(K3.x) : int(K3.y);", "scch[e] = nearerA ? int(K3.x) : int(K3.y); lkj[e] = -1; lks[e] = nearerA ? K3.z : K3.w; lkki[e] = k;", 1],
  ["labC = top >= 0 ? scch[top] : -1;", "labC = top >= 0 ? scch[top] : -1; if (top >= 0) { lkJ = lkj[top]; lkS = lks[top]; lkK = sckey[top]; lkKi = lkki[top]; }", 1],
  // layers1()
  ["if (pd[0] < h) labC = PC(0);", "if (pd[0] < h) { labC = PC(0); lkJ = 0; lkK = pkey[0]; }", 1],
  // the configurations' best, the through corner's own label
  ["if (w > bestW) { bestW = w; lab = labC;", "if (w > bestW) { bestW = w; lab = labC; lkJb = lkJ; lkSb = lkS; lkKb = lkK; lkCs = labC >= 0 && lkJ < 0 ? labC : -1; lkKib = labC >= 0 && lkJ < 0 ? lkKi : -1;", 1],
  ["if (lab < 0 && ink > 0.0) { lab = own;", "if (lab < 0 && ink > 0.0) { lab = own; lkJb = -1; lkSb = K3.z; lkKb = BIG; lkKib = -1;", 1],
  // the output: the gap cut and the colour
  ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
    "    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n    vec2 lq = vec2(0.0); vec2 lkg2 = vec2(0.0); vec2 lkCq = vec2(0.0); float lkCk = 0.0; int lkCc = -1; int lkFj = -1; bool lkGo = false; vec2 lkFt = vec2(0.0); float lkAr = 0.0; vec2 lkTn = vec2(1.0, 0.0); vec4 lkF1 = vec4(0.0);\n    if (lab < 0 && (ink > 0.0 || cov > 0.0)) lkFj = lkFringeSel(p, lkCk);\n    int lkQj = lab >= 0 ? lkJb : lkFj; vec2 lkQ0 = vec2(0.0); if (lkQj >= 0) lkQ0 = lookQ(lkQj, p);\n    if (lab >= 0) { vec4 lkW = vec4(0.0); float lkgp = 0.0; lq = lkCornerMix(lab, lkKib, p, lkQ0, lkW, lkgp); lkCo.rgb = lkRoute(lkCo.rgb, lab, lq, p, lkJb >= 0, lkgp); float lkRimV = lkRimF(lab, lq, p); if (lkRimV > 0.0) lkCo.rgb += (uHov - lkCo.rgb) * (uRimC.y * clamp(lkRimV, 0.0, 1.0)); lkRd(lab, lq, lkFt, lkAr, lkTn); float lkD = length(p - lkFt); float lke = clamp(lkD / uH, 0.0, 1.0); lkE = 0.7 * ss(0.62, 0.85, lke); lkE = mix(lkE, lkRE, lkRT); ink = max(ink, lkRI); float lkv = lkPulse(lkW); if ((lkJb >= 0 && lkv > 0.0) || uFxLive > 0.5) lkF1 = lkFx(lkW, 1); if (lkv > 0.0) { if (uPulseW < 1.0) lkv *= clamp((uPulseW - lke) / max(3.0 * uAA / uH, 0.02) + 0.5, 0.0, 1.0); lkCo.rgb += (uPulseCol - lkCo.rgb) * (0.9315315315315316 * clamp(lkv, 0.0, 1.0)); } float lkt = lkTele(lkW); if (lkt > 0.0) lkCo.rgb += (uTeleU.rgb - lkCo.rgb) * clamp(lkt * lkTeleAcross(lke) * uTeleU.w, 0.0, 1.0); lkHiC = uGold * lkgp; float lkPulseHi = lkJb >= 0 && lkv > 0.0 ? lkv * lkFanWin(lkW) * lkJCut(lkTn, lkFt, p, lkF1) : 0.0; if (lkPulseHi > 0.0) lkHiC += (uPulseCol - lkHiC) * (0.9315315315315316 * clamp(lkPulseHi, 0.0, 1.0)); float lkTeleHi = lkt * uTeleU.w; if (lkTeleHi > 0.0) lkHiC += (uTeleU.rgb - lkHiC) * clamp(lkTeleHi, 0.0, 1.0); if (lkRimV > 0.0) lkHiC += (uHov - lkHiC) * (uRimC.y * clamp(lkRimV, 0.0, 1.0)); lkHiA = clamp(max(max(lkgp, lkPulseHi), max(lkRimV, lkTeleHi)), 0.0, 1.0); if (uFxLive > 0.5) { vec4 f0 = lkFx(lkW, 0); vec4 f1 = lkF1; if (uFxStyle > 3.5) lkCo.rgb = lkBurn(lkCo.rgb, f0.z, f1.x, uFxStyle > 4.5); else if (uFxStyle > 0.5 && uFxStyle < 1.5 && f0.x > 0.0) { vec2 tn = lkTn; float sd = clamp(dot(p - lkFt, vec2(-tn.y, tn.x)) / uH, -1.0, 1.0); lkCo.rgb = lkRainbow(lkCo.rgb, f0.x, 0.5 - 0.5 * sd); } if (f1.y > 0.0) lkCo.rgb += (vec3(1.0) - lkCo.rgb) * (0.9315315315315316 * clamp(f1.y, 0.0, 1.0)); ink *= f0.y; cov *= f0.y; lkHi = f0.w * lkJCut(lkTn, lkFt, p, f1); } if (lkKb < BIG) { lkCq = lq; lkCk = lkKb; lkCc = lab; if (lkKib >= 0 && lkJb < 0) lkCc = lkCornerArm(lab, p, lkCq, lkCk); lkGo = true; } } else if (lkFj >= 0) { lkCq = lkQ0; lkCc = PC(lkFj); lkAr = lkArc(lkCc, lkCq); lkGo = true; }\n    if (lkGo) { int lkgN = 1; for (int lkgI = 0; lkgI < lkgN; lkgI++) { lkg2 = lkGap(lkCk, p, lkCq, lkCc); if (lkgI > 0 || lab < 0) break; vec2 lkb2 = lkBall(p, lab, lkAr); if (lkb2.y > 0.0 || ((lkg2.x > 0.0 || lkg2.y > 0.0) && lkb2.x < 1.0)) { lkBs = lkb2.x; lkTw = lkb2.y; lkgN = 2; } } lkBs = 1.0; lkTw = 0.0; LKDK }\n    if (lab >= 0 && uGapSh > 0.0) { lkSh = uGapSh * lkg2.y; lkShB = lkSh; if (lkKb < BIG) lkShE = lkOverEdge(lkKb, lkg2.y); lkg2 = vec2(0.0); }\n    float lkMk = 0.0; if (lab >= 0 ? lkJb >= 0 : lkFj >= 0) lkMk = lkMarker(lab >= 0 ? lab : lkCc, lkAr, p);\n    if (lab >= 0) { float lkg = lkg2.x; if (lkJb >= 0) { float mk = lkMk; lkg = max(lkg, mk); lkg2.y = max(lkg2.y, mk); } ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y; lkHiA *= 1.0 - lkg2.y; if (lkCo.a > 0.0) lkCo.a = max(1.0 - lkg, 1.0 / 255.0); if (uExLive > 0.5) { vec4 exs = exAt(lab, lkAr); float evv = exs.x; if (exs.y >= 0.0 && uExLook > 1) { vec2 etn = lkTn; float elat = dot(p - lkFt, vec2(-etn.y, etn.x)); if (uExLook == 2) { float eg = lkSmooth(exs.y / 0.3) * (1.0 - lkSmooth((exs.y - 0.55) / 0.45)); lkCo.rgb = mix(lkCo.rgb, vec3(0.78, 0.94, 1.0), 0.85 * eg * uExBr); } evv = lkExploreLook(uExLook, exs.x, exs.y, exs.y * exs.z, exs.z, elat, (2.0 * uAA) / max(uExTw, 1e-6), 2.0 * uAA); if (uExOn > 1.5) lkCo.rgb = mix(lkCo.rgb, vec3(1.0), lkExDot); } vec3 exb = exBurnAt(lab, lkAr); if (exb.x > 0.0 || exb.y > 0.0 || exb.z > 0.0) { vec2 btn = lkTn; float blat = dot(p - lkFt, vec2(-btn.y, btn.x)); float bacr = abs(blat) / max(uExTw, 1e-6); float bsfw = max((2.0 * uAA) / max(uExTw, 1e-6), 1e-4); if (exb.x > 0.0) lkCo.rgb = lkCharLook(lkCo.rgb, exb.x, clamp((0.15000 - bacr) / bsfw + 0.5, 0.0, 1.0)); if (exb.y > 0.0) lkCo.rgb = lkEmberLook(lkCo.rgb, exb.y, clamp((0.22000 - bacr) / bsfw + 0.5, 0.0, 1.0)); if (exb.z > 0.0) lkCo.rgb = mix(lkCo.rgb, vec3(1.0, 0.23137, 0.12157), 0.9 * exb.z * clamp((0.22500 - bacr) / bsfw + 0.5, 0.0, 1.0)); } ink *= evv; cov *= evv; lkHiA *= evv; } } else if (lkFj >= 0) { lkFringeCut(lkCk, lkMk, lkg2, ink, cov); }\n    oInk = min(1.0, ink); oCov = min(1.0, cov);", 1],
  ["  o0 = vec4(oInk, oCov, 0.0, 1.0);\n#endif", "  o0 = vec4(oInk, oCov, lkHi, lkE); o1 = lkCo; o2 = vec4(lkHiC, lkHiA);\n#ifdef GF_PACKED\n  oSh = vec4(lkSh, lkShB, lkShE, 0.0); // K1688\n#endif\n#endif", 1],
];

// K1396: the explore table's fetch (gf_explore.ts's layout; the JS twin is its exAt)
const F_DEF = "vec4 F(int i) { return texelFetch(uD, ivec2(i & TWM, i >> LOG), 0); }\n";
const EX_FN = `
uniform highp sampler2D uEx; uniform int uOExK; uniform float uExLive; uniform int uExLook; uniform float uExTw; uniform float uExOn; uniform float uExBr;
vec4 EX(int i) { return texelFetch(uEx, ivec2(i & TWM, i >> LOG), 0); }
// K1396: the explore state (vis, tip, lf) at arc s of chain c (gf_explore.ts exAt)
vec4 exAt(int c, float s) {
  vec4 H = EX(c);
  if (H.x < 0.5) return vec4(0.0, -1.0, 0.0, 0.0);
  if (H.x < 1.5) return vec4(1.0, -1.0, 0.0, 0.0);
  int lo = int(H.y); int n = int(H.z);
  if (H.w > 0.0) s -= H.w * floor(s / H.w);
  vec4 P = EX(lo);
  if (s <= P.x) return vec4(P.y, P.z, P.w, 0.0);
  vec4 Q = EX(lo + 2 * (n - 1));
  if (s >= Q.x) return vec4(Q.y, Q.z, Q.w, 0.0);
  int a = 0; int b = n - 1;
  for (int it = 0; it < 24; it++) { if (b - a <= 1) break; int h = (a + b) >> 1; if (EX(lo + 2 * h).x <= s) a = h; else b = h; }
  P = EX(lo + 2 * a); Q = EX(lo + 2 * b);
  float t = Q.x > P.x ? (s - P.x) / (Q.x - P.x) : 0.0;
  return vec4(mix(P.y, Q.y, t), mix(P.z, Q.z, t), mix(P.w, Q.w, t), 0.0);
}
// K1434: the burn state (char, ember, smolder) at arc s of chain c (gf_explore.ts exBurnAt)
vec3 exBurnAt(int c, float s) {
  vec4 H = EX(c);
  if (H.x < 1.5) return vec3(0.0);
  int lo = int(H.y); int n = int(H.z);
  if (n <= 0) return vec3(0.0);
  if (H.w > 0.0) s -= H.w * floor(s / H.w);
  vec4 P = EX(lo);
  if (s <= P.x) return EX(lo + 1).rgb;
  vec4 Q = EX(lo + 2 * (n - 1));
  if (s >= Q.x) return EX(lo + 2 * (n - 1) + 1).rgb;
  int a = 0; int b = n - 1;
  for (int it = 0; it < 24; it++) { if (b - a <= 1) break; int h = (a + b) >> 1; if (EX(lo + 2 * h).x <= s) a = h; else b = h; }
  P = EX(lo + 2 * a); Q = EX(lo + 2 * b);
  float t = Q.x > P.x ? (s - P.x) / (Q.x - P.x) : 0.0;
  return mix(EX(lo + 2 * a + 1).rgb, EX(lo + 2 * b + 1).rgb, t);
}
// K1434: explore_glsl.ts kCharLook / kEmberLook over a composed thread colour
vec3 lkCharLook(vec3 rgb, float ch, float ash) {
  rgb = mix(rgb, vec3(${lkF(EXPLORE_CHAR_RGB[0])}, ${lkF(EXPLORE_CHAR_RGB[1])}, ${lkF(EXPLORE_CHAR_RGB[2])}), ${lkF(EXPLORE_CHAR_ALPHA)} * ch);
  return mix(rgb, vec3(${lkF(EXPLORE_ASH_RGB[0])}, ${lkF(EXPLORE_ASH_RGB[1])}, ${lkF(EXPLORE_ASH_RGB[2])}), ${lkF(EXPLORE_ASH_ALPHA)} * ash * ch);
}
vec3 lkEmberLook(vec3 rgb, float e, float core) {
  rgb = mix(rgb, vec3(${lkF(EXPLORE_EMBER_RGB[0])}, ${lkF(EXPLORE_EMBER_RGB[1])}, ${lkF(EXPLORE_EMBER_RGB[2])}), ${lkF(EXPLORE_EMBER_ALPHA)} * e);
  return mix(rgb, vec3(${lkF(EXPLORE_EMBER_CORE_RGB[0])}, ${lkF(EXPLORE_EMBER_CORE_RGB[1])}, ${lkF(EXPLORE_EMBER_CORE_RGB[2])}), e * e * e * core);
}
`;
const SEG_PLAIN = "float d = sqrt(d2); float s = A.z + u * (B.z - A.z); int k = v - cV0;";
const SEG_REVEAL = "float d = sqrt(d2); float s = A.z + u * (B.z - A.z); float rvm = rvM(c, s); if (rvm <= 0.0) continue; d /= rvm; if (d >= uRc) continue; int k = v - cV0;";
const EX_DROP = "float exv = uExLive > 0.5 ? exAt(c, s).x : 1.0; if (exv <= 0.0) continue; ";
const CORNER_RE = /int k = int\(L4\(uOKL, q\)\);/g;

/** A gf program's look form (see the header); throws when an anchor is missing or repeats. */
export function lookForm(src: string): string {
  const count = (a: string): number => src.split(a).length - 1;
  if (count(G_ANCHOR) !== 1 || count(M_ANCHOR) !== 1) throw new Error(`gf look: anchors G ${count(G_ANCHOR)}, main ${count(M_ANCHOR)}`);
  if (count(F_DEF) !== 1) throw new Error(`gf look: explore anchor F ${count(F_DEF)}`);
  let out = src.replace(F_DEF, F_DEF + EX_FN).replace(G_ANCHOR, G_ANCHOR + G_LOOK).replace(M_ANCHOR, M_LOOK + M_ANCHOR);
  for (const [a, b] of SITES) {
    const s = a as string;
    const n = out.split(s).length - 1;
    // a site a program's form compiled out (the tiers' LABRUN, the full program's surfaces, FAST) may be absent
    if (n > 1) throw new Error(`gf look: site repeats (${s})`);
    if (n === 1) out = out.replace(s, b);
  }
  // K1396: the explore scan drop and corner gate (the reveal form's segment text when composed over it)
  if (out.includes(SEG_REVEAL)) out = out.split(SEG_REVEAL).join(SEG_REVEAL.replace("int k = v - cV0;", EX_DROP + "int k = v - cV0;"));
  else if (out.includes(SEG_PLAIN)) out = out.split(SEG_PLAIN).join(SEG_PLAIN.replace("int k = v - cV0;", EX_DROP + "int k = v - cV0;"));
  else throw new Error("gf look: explore scan anchor missing");
  out = out.replace(CORNER_RE, (m) => `${m} if (uExLive > 0.5 && EX(uOExK + k).x < 0.5) continue;`);
  // K1431: in the reveal form the thread's drawn halfwidth is uH x the reveal width (mask x swell,
  // rvM at the label's foot), and today's rainbow stripes run across that drawn width (the mesh's
  // vUV.y over the widthMul-grown strip), so the across coordinate divides by it, not by uH alone.
  if (out.includes("float rvM")) {
    const sdPlain = "float sd = clamp(dot(p - lkFt, vec2(-tn.y, tn.x)) / uH, -1.0, 1.0);";
    if (!out.includes(sdPlain)) throw new Error("gf look: rainbow side anchor missing");
    out = out.replace(sdPlain, "float sd = clamp(dot(p - lkFt, vec2(-tn.y, tn.x)) / (uH * max(rvM(lab, lkAr), 1e-6)), -1.0, 1.0);");
  }
  // the sites every program carries
  for (const must of ["lkJb = lkJ;", "lkKib = labC >= 0 && lkJ < 0 ? lkKi : -1;", "lq = lkCornerMix(lab, lkKib, p, lkQ0, lkW, lkgp);", "lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n", "lkPulse(lkW)", "lkTele(lkW)", "lkBurn(lkCo.rgb", "lkRainbow(lkCo.rgb", "lkExploreLook(uExLook", "exAt(c, s)", "exBurnAt(lab, lkAr)","lkCharLook(lkCo.rgb", "lkEmberLook(lkCo.rgb", "o0 = vec4(oInk, oCov, lkHi, lkE); o1 = lkCo; o2 = vec4(lkHiC, lkHiA);", "layout(location = 1) out vec4 o1;", "layout(location = 2) out vec4 o2;", "lkHiC = uGold * lkgp;", "ss(uW - max(3.0 * uAA, 0.02 * uH), uW, D)"]) if (!out.includes(must)) throw new Error(`gf look: ${must} missing`);
  return out;
}

// The look's composite: the pass's (ink, coverage) and colour targets over the canvas, premultiplied.
export const LOOK_COMP_FS = `#version 300 es
precision highp float;
uniform sampler2D uC;
uniform sampler2D uCo;
uniform sampler2D uHi;
uniform sampler2D uSh;
uniform int uLook;
uniform vec4 uBd;
uniform vec3 uFill;
uniform float uRvFx;
uniform float uFlip;
uniform float uGapM;
out vec4 o;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  if (uFlip > 0.5) q.y = textureSize(uC, 0).y - 1 - q.y;
  vec4 c = texelFetch(uC, q, 0);
  float ink = c.x; float cov = c.y;
  if (!(ink > 0.0) && !(cov > 0.0)) { o = vec4(0.0); return; }
  vec4 k = texelFetch(uCo, q, 0);
  vec4 hh = texelFetch(uHi, q, 0);
  if (!(k.a > 0.0)) {
    // the fringe outside h has no label: its nearest labelled neighbour's
    ivec2 sz = textureSize(uCo, 0); float bd = 1e9;
    for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) {
      ivec2 r = clamp(q + ivec2(dx, dy), ivec2(0), sz - 1);
      vec4 j = texelFetch(uCo, r, 0);
      float dd = float(dx * dx + dy * dy);
      if (j.a > 0.0 && dd < bd) { bd = dd; k = j; hh = texelFetch(uHi, r, 0); }
    }
  }
  vec3 C = k.a > 0.0 ? k.rgb : uFill;
  vec3 S = mix(mix(C * 0.30, vec3(0.09, 0.085, 0.08), 0.5), uBd.rgb, uBd.w);
  // K1417: the crossing gap clears to the background in every look (no casing paint: today's border gap
  // is the background between its outlines). The border alpha strengthens form B's centre-sampled band
  // to today's area-averaged stroke (the pass target has no MSAA) and darkens S toward today's dark edge colour, so the faint continuous outline reads at today's darkness; fill and both keep the band and S as they are.
  // K1492: the alpha thresholds the band, so applied to the gap-cut ink it moved only while ink sat in [0.36, 0.65]:
  // the outline's crossing fade was a fifth of the fill's ramp, a few pixels however long the slider asked. The pass
  // keeps the gap's own factor (1 - lkg) in the colour target's flag lane (a labelled pixel's alpha, at least 1/255)
  // and the alpha thresholds the uncut ink, then takes the gap: the outline fades over the fill's ramp, and away
  // from a gap (m = 1) nothing changes.
  if (uLook == 0) o = vec4(C * cov, cov);
  else if (uLook == 1) { vec3 Sb = mix(S, vec3(0.055, 0.07, 0.10), 0.85); float m = k.a > 0.0 ? k.a : 1.0; float a = clamp((min(ink / m, 1.0) - 0.36) * 3.5, 0.0, 1.0) * m; if (uRvFx > 0.5) { float ia = clamp(c.z, 0.0, 1.0) * cov * (1.0 - a); o = vec4(C * ia + Sb * a * (1.0 - ia), ia + a * (1.0 - ia)); } else { float ia = clamp(hh.a, 0.0, 1.0) * cov * (1.0 - clamp(c.w, 0.0, 1.0)); o = vec4(hh.rgb * ia + Sb * a * (1.0 - ia), ia + a * (1.0 - ia)); } }
  else { float a = ink + (1.0 - ink) * cov; o = vec4(S * (0.9 * ink) + C * (a - 0.9 * ink), a); }
  // K1688: the shadow gap (packed pass only; uGapM 1). The pass left the under thread drawn, fill and borders, and
  // wrote in lane w how dark the pixel's own paint goes (x), how dark what lies beneath that paint goes (y), and 1 (z)
  // within an aa of an over thread's edge above a gap, whose beneath is the shadow beside it (s2: the part of such a
  // pixel the over's stroke leaves showed the background, a dotted light line along the over thread).
  // The border look's interior is the background, so a black underlay under the paint stands in for its fill there.
  if (uGapM > 0.5) {
    vec4 sw = texelFetch(uSh, q, 0);
    float sb = sw.y;
    if (sw.z > 0.5) {
      ivec2 sz = textureSize(uC, 0);
      for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) { ivec2 r = clamp(q + ivec2(dx, dy), ivec2(0), sz - 1); sb = max(sb, texelFetch(uSh, r, 0).y); }
    }
    if (sw.x > 0.0) o.rgb *= 1.0 - sw.x;
    if (uLook == 1 && sb > 0.0) o += (1.0 - o.a) * vec4(0.0, 0.0, 0.0, sb * cov);
  }
}`;
