// K320 stage 1: the slim bundle's guards. The section-rgb family ships
// per-consumer library forms (paint_glsl's GATE / PAINT forms, gap_mask's
// ribbon / fan gap libraries); the functions each program never calls are
// absent from its text, and the fragment sizes stay under budget (a new
// program-text addition pays a cold recompile for every player, so growth
// past the budget is a deliberate decision, not drift). Baselines at
// 7bf57ae (docs/design/K320_section_rgb.md): section-rgb 48,737,
// section-rgb-explore 64,764, arm-strip 33,122, junction-field 29,599,
// pluck-still 21,075. Program texts are rebuilt from the exported chunks
// (GlPrograms are never built here: pixi's constructor needs a DOM).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STRIP_FRAG, withExploreStrip } from "../../src/render/arm_strip";
import { withExplore } from "../../src/render/explore_glsl";
import { GAP_FRAG, GAP_FRAG_LIB, GAP_FRAG_LIB_FAN } from "../../src/render/gap_mask";
import { JUNCTION_FRAG, withExploreField } from "../../src/render/junction_field";
import * as G from "../../src/render/paint_glsl";
import {
  PAINT_GATE_GLSL,
  PAINT_GATE_THREAD_GLSL,
} from "../../src/render/paint_glsl";
import { PLUCK_STILL_FRAG, withExploreStill } from "../../src/render/pluck_overlay";
import { G3_CHAIN_GLSL, JUNCTION_CUT_GLSL } from "../../src/render/fabric_sdf";
import { bandEdgeSources } from "../../src/render/label/label_band_gpu";
import { labelSources } from "../../src/render/label/label_glsl";
import { DATA_W } from "../../src/render/label/label_pieces";
import { TBL_W } from "../../src/render/label/label_tables";

// The section fragment as ribbon/ribbon_shader.ts writes it (the same
// slice paint_explore.test.ts and the K320 probe use), interpolated with
// the chunks it names.
const src = readFileSync(new URL("../../src/render/ribbon/ribbon_shader.ts", import.meta.url), "utf8").replace(
  /\r\n/g,
  "\n"
);
const start = src.indexOf("const SECTION_FRAG = /* glsl */ `");
const SECTION_FRAG = src
  .slice(start, src.indexOf("`;", start))
  .replace(/\$\{(\w+)\}/g, (_, k: string) => {
    if (k === "GAP_FRAG") return GAP_FRAG;
    if (k === "G3_CHAIN_GLSL") return G3_CHAIN_GLSL;
    if (k === "JUNCTION_CUT_GLSL") return JUNCTION_CUT_GLSL;
    const v = (G as unknown as Record<string, string>)[k];
    if (typeof v !== "string") throw new Error(`unknown interpolation ${k}`);
    return v;
  });

const SECTION_EXPLORE_FRAG = withExplore(SECTION_FRAG);
const STRIP_EXPLORE_FRAG = withExploreStrip(STRIP_FRAG);
const JUNCTION_EXPLORE_FRAG = withExploreField(JUNCTION_FRAG);
const STILL_EXPLORE_FRAG = withExploreStill(PLUCK_STILL_FRAG);

describe("K320 stage 1: char budgets", () => {
  it("keeps the slimmed fragments under budget", () => {
    // K525 (2026-10-20) raised the section's two on purpose: the telegraph
    // rims (paint_glsl.ts TELE_ITEM_GLSL, ribbon-only) add 797 characters to
    // both (46,047 -> 46,844 and 62,462 -> 63,259 here), one cold compile
    // of section-rgb and its explore variant per player. The strip, the
    // junction field and the plucks keep their text byte for byte.
    // K620 (2026-10-20) raised them again: the glyph root's section blend
    // (paint_glsl.ts ROOT_FRAG_GLSL, the vKR* varyings and one SECTION_FRAG
    // line, ribbon-only, no extra kFxColor call) adds 762 characters to both
    // (46,844 -> 47,606 and 63,259 -> 64,021 here); one more cold compile of
    // each per player.
    // K324 stage 2 (K654, 2026-10-20) raised them again: the riding lead
    // (`uniform vec4 uKTeleAt;`, the two `T1.z < 0.0 ? uKTeleAt.x :` end
    // picks and two abs() on the fades) adds 85 to both (47,606 -> 47,691
    // and 64,021 -> 64,106 here); the rest stay byte for byte.
    // K797b (2026-10-21): the thread look (uKLook + the edge-stroke block
    // in SECTION_FRAG, ribbon-only) adds 779 to both (47,691 -> 48,470
    // and 64,106 -> 64,885 here); one more cold compile of each per player.
    // K798 (2026-10-21): the border-at-a-time intro gate in SECTION_FRAG
    // adds 481 to both (48,470 -> 48,951 and 64,885 -> 65,366 here).
    // K799 (2026-10-21): the traveled-path look (uKPath and the gold
    // width/texture mask, ribbon-only) adds 1,071 to both (48,951 ->
    // 50,022 and 65,366 -> 66,437 here).
    // K137 fray (2026-10-21): the FRAY paint item (kPaintAt branch +
    // kFrayHere) and the ribbon's pale/thin compose add 1,314 to both
    // (50,080 -> 51,394 measured here); budgets follow the measurement.
    // K813 (2026-10-22): the highlights' colors and widths and the
    // border look's interior highlights (the uKHl* uniforms, kTeleAcross,
    // the pulse/fray widths and the over-nothing compose in
    // SECTION_FRAG) add 2,594 to the section pair (51,394 -> 53,988 and
    // 67,794 -> 70,403 measured here), 640 to the strips (31,849 ->
    // 32,489; the shared paint core), 92 to the junction field and 9 to
    // the still pluck (the shared uniform block).
    // K820 (2026-10-22): the border stroke's width and color and the
    // gold grain's strength (uKBorder, uKLook.w, uKHlPulse.w and the
    // stroke/grain expressions in the ribbon, fan and pluck texts) add
    // 352 to the section pair (54,020 -> 54,372 and 70,435 -> 70,787
    // measured here), 44 to the junction field and 35 to the still pluck.
    // K832 (2026-10-23): the junction cut (fabric_sdf JUNCTION_CUT_GLSL
    // + the caps fetch G3_CHAIN_GLSL, ribbon fragments only) adds 833
    // to the section pair (54,372 -> 55,205 and 70,787 -> 71,620
    // measured here); the fans' rim-only border outline adds 609 to
    // the junction field (28,235 -> 28,844 measured). The arm strips
    // and the still pluck keep their bytes (the cut chunk is not in
    // the shared fabric text).
    // K835 (2026-10-23): the traveled fill's hand-drawn edge wobble
    // (uKPathB + the ge wobble/swell in both ribbon mains) adds 295
    // to the section pair (55,205 -> 55,500 and 71,620 -> 71,915 measured
    // here); the shared decl adds 22 to the strips, the junction
    // field and the still pluck, which stay inside their budgets.
    // K846 (2026-10-23): the junction side cut (kJunctionSideCut in
    // the same chunk, both ribbon mains) adds 1,687 to the pair
    // (55,500 -> 57,187 and 71,915 -> 73,602 measured here).
    // K849 (2026-10-23): the side cut's world-arc form adds 180 to
    // the pair (57,187 -> 57,367 measured here); the fans' metric
    // rim band adds ~340 to the junction field (under its budget).
    // K1139 S3b (2026-11-04): the crest extracted into PULSE_CREST_GLSL
    // (kPulseCrestK + its two wrappers; kPulseV is its caller now) and
    // kPaintAt's quiet mode bring the pair to 58,440 / 74,855 and the
    // strips to 33,695 (the same core; chainMaterial reads the mode
    // float), measured here.
    // K1139 S4 (2026-11-04): the two-ended pulse (kPulseV2 and the TWO
    // dispatch in kPaintAt, the paint core only) adds 561 to the pair
    // (58,440 -> 59,001 and 74,855 -> 75,416) and to the strips
    // (33,695 -> 34,256), measured here; the junction field (40,097) and
    // the still pluck (20,507) keep their text.
    // K1223 (2026-11-19): the pulses' dead quiet path leaves the paint
    // code (kPaintAt's quiet arg and kPulseCrestQuiet, the CPU mirror's
    // quiet flag, arm-strip row mode 2): the section pair drops 379
    // (59,041 -> 58,662 and 75,503 -> 75,124) and the strips 497
    // (35,572 -> 35,075), measured here; budgets follow the measurement.
    // K1139 light-on (2026-12-06): a pulse row's fade across a move (kDotDist,
    // kCrestBump, kPulseCrestF: born, psi and the XF/GHOST/OUT/WALK flags) adds
    // 1,922 to the pair (58,662 -> 60,584 and 75,124 -> 77,046) and to the strips
    // (35,075 -> 36,997), measured here; the junction field and the still pluck
    // keep their text. One cold compile of each per player.
    // K1139 light-on stage 2 (2026-12-06): a two-ended XF row's ghost (one
    // train along gA, phased by psi + gA - gB past the ridge, in kPulseCrestF)
    // adds 305 to the pair (60,584 -> 60,889 and 77,046 -> 77,351) and to the
    // strips (36,997 -> 37,302), measured here; the junction field (37,278)
    // and the still pluck (20,528) keep their text.
    // K1139 flip gap (2026-12-06): a mapped XF row's crossfade (kFl,
    // kPulseXF, the item's PULSE_MAP decode and the mapE argument) adds
    // 1,269 to the pair (60,889 -> 62,158 and 77,351 -> 78,620) and to the
    // strips (37,302 -> 38,571), measured here; the junction field (37,278)
    // and the still pluck (20,528) keep their text.
    expect(SECTION_FRAG.length).toBeLessThanOrEqual(62_200);
    // K1139 S5 (2026-11-05): the head-carry uniform (uKHead, in the
    // shared KNOT_UNIFORMS_GLSL) and its CREST_RAMP branch in
    // kPulseCrestK bring the section-explore fragment to 75,456 and
    // the junction field (below) to 40,388, measured here; their
    // budgets follow the measurement. The section (59,041), strip
    // (34,296) and still pluck (20,528) stay inside theirs.
    // K268 far-flag fix (2026-11-10): the profile's flags held in a
    // global (exProfFl) for the far branch's cover add 47 (75,456 ->
    // 75,503 measured here); the explore variants only.
    expect(SECTION_EXPLORE_FRAG.length).toBeLessThanOrEqual(78_650);
    // K1220 S4 (2026-11-06): the root arm's per-side K620 paint in
    // chainMaterial (the root table read, its two foot sections and the
    // spur's, the ease blend; modes 3-8) adds 1,276 to the strips
    // (34,296 -> 35,572 measured here); budget follows the measurement.
    // One cold compile of arm-strip (and its explore variant) per player.
    expect(STRIP_FRAG.length).toBeLessThanOrEqual(38_600);
    // K797b/K798 fillets (2026-10-21): the fan look gate and stroke
    // (junction_field.ts) add 755 (26,600 -> 27,355 here).
    // K815: the fans' flank coordinate (aFlank + the fanEdge block) adds
    // 788 to the junction field (27,447 -> 28,235 measured).
    // K849: the fans' rim band (metric block, then the baked-ring
    // form) adds 1,021 (28,844 -> 29,865).
    // K854 (2026-10-26): the fans' solid straddling rim band (the
    // outer-ring discard + the two-AA fanEdge + the pixel-wide tip
    // switch in the border-look block) adds 649 (29,940 -> 30,589
    // measured here).
    // K1139 S3b (2026-11-04): the fan's pulse bands (PULSE_CREST_GLSL,
    // the pulse route loop, kFanPulseV and debug view 5) bring the
    // junction field to 36,270, measured here; the nearest-band
    // arbitration in that loop (a pixel takes its nearest band's
    // crest, not the max over bands) adds 780 (36,270 -> 37,050
    // measured here). K1139 S2 (2026-11-04): the pivot param (a) adds
    // 2,087 (37,050 -> 39,137), no winner and the shared yield ramp
    // (b)+(c) add 101 (-> 39,238), and the crotch fill (d) adds 859
    // (-> 40,097), measured here.
    // K1139 S4b (2026-11-04): the band ridge fade (a two-ended B arm's
    // ridge in R2.w; the band loop reads kPulseV2's field past the
    // joint) adds 245 (40,097 -> 40,342), measured here.
    // K1202 (2026-11-05): the pulse bands' cover-ramp branch
    // (uJParams.z ? the strip ramp : today's reach, in the fan's pulse
    // loop) adds 86 to the junction field (40,388 -> 40,474 measured
    // here); budget follows the measurement.
    // K1203 (2026-11-05): the pulse bands' end-window branch
    // (uJParams.w and the record's R3.w span against PULSE_END_WINDOW,
    // in the fan's pulse loop) adds 127 to the junction field
    // (40,474 -> 40,601 measured here); budget follows the measurement.
    // K1207 (2026-11-05): the cover-ramp branch (86, above) and the
    // two flag branches' share come out (the ramp's ternary and the
    // end window's uJParams.w term; the window itself stays, read
    // unconditionally from R3.w), 106 in all (40,601 -> 40,495
    // measured here); budget follows the measurement.
    // K1211 S1 (2026-11-05, branch only): the junction light switch's two
    // looks (jLightEase / jLightSoft / jLightAllow, jLightA, junctionBase's
    // bracket globals and the look flags) add 3,263 (40,495 -> 43,758
    // measured here); the pick (S2) drops the loser and the switch.
    // K1211 S2 (branch only): look A (jLightA, its JCOL type and explore
    // edit, the two arm-block globals, the look A flags) comes out, 1,728
    // in all (43,758 -> 42,030 measured here); look B and the switch stay.
    // K1211 S2's fix (branch only): the drawing pulse bands yield to the
    // walked gold's cover (gC, look 0), +144 (42,030 -> 42,174 measured
    // here); budget follows the measurement.
    // K1211 S3 (2026-11-05, branch only): mode 0 draws the pulse bands
    // under the walked gold (c0, cg and gT replace gC: the gold over the
    // bands, cg + gT (u - c0)), +220 (42,174 -> 42,394 measured here);
    // budget follows the measurement. Task 2: a drawing band lights the
    // web inside its turn (sIn, jbIa/jbIb in every mode, the web test),
    // +494 (42,394 -> 42,888 measured here); budget follows.
    // K1211 S4 (2026-11-05): look B and the light switch come out
    // (jLightEase / jLightSoft / jLightAllow, junctionBase's jbT / jbSA /
    // jbSB and its uJParams.z block, the lookB flag and its tests), 1,492
    // in all (42,888 -> 41,396 measured here); budget follows. Task 3: the
    // soft field (junctionBase's jbT and jbIa again, sG, the blend's gN / gD
    // and the band mask rm), +727 (41,396 -> 42,123 measured here); budget
    // follows.
    // K1211 S6 (2026-11-05): the fan's pulse bands come out (K1139 S3b's
    // pulse blocks and quiet base, S3's gold-over-bands composite, S4's
    // soft field, the web light, the yield, PULSE_CREST_GLSL and debug
    // view 5): the fan draws K81's gold bands over the base blend, as at
    // 7474d09b, 11,513 less (42,123 -> 30,610 measured here); budget
    // follows.
    // K1218 S2 (2026-11-05): K1219's inner turn (junctionBase's jbA / jbB /
    // jbS, the route loop's inT) and its medial-axis blend (each side of
    // the corner's nearest point, wB), +1,470 (30,610 -> 32,080 measured
    // here); budget follows.
    // K1218 S3 (2026-11-05): the fan discard reads a centroid copy of the
    // look (vLookC) so MSAA reaches a fan's rim, +371 (32,080 -> 32,451
    // measured here); budget follows.
    // K1218 S4 (2026-11-05): a route band's edge is a ROUTE_BAND_RAMP pixel
    // smoothstep centered on the half-width, in webs and where it crosses a
    // cover strip (the strip's pad holds only where the band runs along the
    // strip's edge: lookG, across), +433 (32,451 -> 32,884 measured here);
    // budget follows.
    // K1218 S5 (2026-11-06): a web maps a pixel to the arc its ribbon gives
    // it (sweptArc: the normal-swept map over the arm's profile polyline,
    // handed to the radial projection one to two half-widths out), +1,875
    // (32,884 -> 34,759 measured here); budget follows.
    // K1218 S6 (2026-11-06): sweptArc searches every segment a sweep under
    // two half-widths reaches (rho +- 2 fh) and takes the joint behind the
    // arm's start, +320 (34,759 -> 35,079 measured here); budget follows.
    // K1218 S6 (2026-11-06): sweptArc hands over to the projection toward a
    // bend's focus (per-vertex curvature, the fold s kappa, FIELD_FOLD_LO..HI),
    // +430 (35,079 -> 35,509 measured here); then kappa read at the pixel's
    // radius, not the sweep's foot, +126 (-> 35,635); budget follows.
    // K1218 S7 (2026-11-06): sweptArc weighs every unfolded root softly
    // (swAcc: FIELD_TIE_TAU, FIELD_ROOT_SEP) and folds by each segment's own
    // fan, +603 (35,635 -> 36,238 measured here); then the fan's margin
    // tightened to 0-0.5 fh past its edge, -13 (-> 36,225); budget follows.
    // K1220 S4 (2026-11-06): the field blend reads each arm's width
    // profile (two fetches, two half-widths) so a wide arm (a tapered
    // root, a flared stem) keeps its own paint across its ribbon:
    // junction-field 36,225 -> 37,278 measured here (the priority blend
    // included); budget follows.
    // The common shader of every fan program, one cold compile each.
    expect(JUNCTION_FRAG.length).toBeLessThanOrEqual(37_300);
    // K799: uKPath joins KNOT_UNIFORMS_GLSL, which the still pluck
    // includes (+18 here).
    expect(PLUCK_STILL_FRAG.length).toBeLessThanOrEqual(20_550);
  });

  it("keeps the label and band programs under budget (K868 R10)", () => {
    // K868 S3a4 (2026-10-28): the lbi label's two programs (label_glsl.ts,
    // packed, as LabelPass compiles them) and the band pass's two
    // (label_band.ts, its module-private texts sliced like SECTION_FRAG),
    // both stages, at today's lengths rounded up to the next 50: the
    // headroom the entries above carry (0 to 61 characters). Measured:
    // tube 846 + 1,574, fill 645 + 3,962, band 988 + 2,338, band
    // composite 231 + 345. They compile only with the flag on.
    const lab = labelSources(true, DATA_W);
    expect(lab.tubeVs.length).toBeLessThanOrEqual(850);
    expect(lab.tubeFs.length).toBeLessThanOrEqual(1_600);
    expect(lab.fillVs.length).toBeLessThanOrEqual(650);
    expect(lab.fillFs.length).toBeLessThanOrEqual(4_000);
    // K868 S3a8a (2026-10-28): with the GPU pieces the fills compile from
    // the same text with GPU_FILLS, its blocks kept or dropped in JS
    // (labelSources), so each program carries only its own foot: the
    // z-split fill above is still master's text char for char, and the
    // GPU fill (the table foot and the tube's plateau depthAt) measures
    // 684 + 6,200 here (the vertex stage: its two #defines).
    const gpu = labelSources(true, DATA_W, true, TBL_W);
    expect(gpu.fillVs.length).toBeLessThanOrEqual(700);
    expect(gpu.fillFs.length).toBeLessThanOrEqual(6_250);
    const band = readFileSync(new URL("../../src/render/label/label_band.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const h0 = band.indexOf("const HEAD = `");
    const HEAD = band.slice(h0 + "const HEAD = `".length, band.indexOf("`;", h0));
    const text = (name: string): string => {
      const i = band.indexOf(`const ${name} = \``);
      expect(i, name).toBeGreaterThan(0);
      return band.slice(i + `const ${name} = \``.length, band.indexOf("`;", i)).replace("${HEAD}", HEAD);
    };
    expect(HEAD).toContain("#version 300 es");
    expect(text("BAND_VS").length).toBeLessThanOrEqual(1_000);
    expect(text("BAND_FS").length).toBeLessThanOrEqual(2_350);
    expect(text("COMP_VS").length).toBeLessThanOrEqual(250);
    expect(text("COMP_FS").length).toBeLessThanOrEqual(350);
    // K868 S3a8b (2026-10-28): the band edges from the tables
    // (label_band_gpu.ts, call 3), both depth variants split in JS
    // (bandEdgeSources), at today's lengths rounded up to the next 50.
    // Measured: vertex 1,949 (both), fragment 1,770 without depth and 3,830
    // with it (the pin table's plateau depthAt).
    const edge = bandEdgeSources(TBL_W, false);
    const edgeD = bandEdgeSources(TBL_W, true);
    expect(edge.vs.length).toBeLessThanOrEqual(1_950);
    expect(edge.fs.length).toBeLessThanOrEqual(1_800);
    expect(edgeD.vs.length).toBeLessThanOrEqual(1_950);
    expect(edgeD.fs.length).toBeLessThanOrEqual(3_850);
  });
});

describe("K320 stage 1: dead text stays out of its non-consumers", () => {
  it("drops the fan gate chain from the thread programs, keeps it for fans", () => {
    for (const t of [SECTION_FRAG, SECTION_EXPLORE_FRAG, STRIP_FRAG]) {
      expect(t).not.toContain("float knotFanAlpha(");
      expect(t).not.toContain("float kFanAlpha(");
      expect(t).not.toContain("float kFxWeight(");
    }
    expect(JUNCTION_FRAG).toContain("float knotFanAlpha(");
    expect(PAINT_GATE_GLSL).toContain("float knotFanAlpha(");
    expect(PAINT_GATE_THREAD_GLSL).not.toContain("knotFanAlpha");
  });

  it("drops each compose form from the program that never calls it", () => {
    expect(SECTION_FRAG).not.toContain("vec3 kComposePaintFlat(");
    expect(SECTION_FRAG).toContain("vec3 kComposePaintAcross(");
    expect(STRIP_FRAG).not.toContain("vec3 kComposePaintAcross(");
    expect(STRIP_FRAG).toContain("vec3 kComposePaintFlat(");
  });

  it("ships no kArcScale or gapPt anywhere (explore calls gapOverPt)", () => {
    for (const t of [
      SECTION_FRAG,
      SECTION_EXPLORE_FRAG,
      STRIP_FRAG,
      STRIP_EXPLORE_FRAG,
      JUNCTION_FRAG,
      JUNCTION_EXPLORE_FRAG,
      PLUCK_STILL_FRAG,
      STILL_EXPLORE_FRAG,
    ]) {
      expect(t).not.toContain("kArcScale");
      expect(t).not.toContain("gapPt(");
    }
    expect(SECTION_EXPLORE_FRAG).toContain("gapOverPt(exT4, exT9, bk)");
    expect(SECTION_EXPLORE_FRAG).toContain("gapOverPt(t4, t9, bk2)");
  });

  it("gives fans the fan gap library (no ribbon arm, no protect chain)", () => {
    expect(GAP_FRAG_LIB).toContain("bool fan = false;");
    expect(GAP_FRAG_LIB).toContain("gapProtCover(");
    expect(GAP_FRAG_LIB_FAN).toContain("bool fan = true;");
    expect(GAP_FRAG_LIB_FAN).not.toContain("gapProtCover");
    expect(GAP_FRAG_LIB_FAN).not.toContain("gapInterval(");
    expect(GAP_FRAG_LIB_FAN).not.toContain("fa = turn * t1.x;");
    expect(JUNCTION_FRAG).toContain("bool fan = true;");
    expect(SECTION_FRAG).toContain("bool fan = false;");
  });
});

// K832: the strip's junction cut in the border look (moved from
// sdf_gap_bind.test.ts when K1745 deleted the SDF pass).
describe("K832 strip junction cut", () => {
  it("cuts inside a fused junction's fan reach, reading the G3 CHAIN table", () => {
    expect(src).toContain("lookA *= 1.0 - kJunctionCut(kc.closed, kc.total, kpt.x, g3ChainAt(kc.ch, 0), pxW);");
    expect(src).toContain("uG3Chain: g3ChainSource(),");
  });
});
