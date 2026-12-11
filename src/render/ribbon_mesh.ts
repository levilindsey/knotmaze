// The junction fans' pooled triangle mesh (TriFanMesh). K1745 b deleted the
// rest of this file: the base fills' RibbonMesh, its round joins and
// extrudeRibbon, and the G2 probe triangles (gf draws the ribbons).

import { Mesh, MeshGeometry, Texture } from "pixi.js";
import { GAP_SLOTS } from "./gap_mask";
import { STRIP_REC_TAG, addFloatAttribute } from "./junction_field";

// A pooled triangle-fan scratch mesh for junction joinery (seal discs,
// fused-tip discs, wedges, free-tip caps): capacity is fixed at
// construction and the whole thing is refilled per rebuild. Unused index
// capacity is zeroed (degenerate triangles), so partial fills need no
// geometry surgery. Vertices carry only a position and the texel index of
// their junction RECORD (aRec): the GPU junction-field shader
// (junction_field.ts) evaluates the field PER PIXEL, so fans no longer
// subdivide into rings or carry colors (Gouraud smeared the nonlinear
// field into straight streaks unless the fan was ring-subdivided).
// PER-PIXEL GAPS (gap_mask.ts): every vertex also carries the gap slots
// of the joint being emitted (aMaskId, from maskIds at push time) - the
// field shader masks fan pixels by those crossings' casings, so a web
// beside a diving arm dives with it.

/** K1218: true when the band's inner point q lies on the other side of
 *  the rim segment a -> b's line from the apex (the band's inner side).
 *  A degenerate segment (a rim end, a == b), or one whose line passes
 *  within `reach` of the apex, has no reliable side and reads false. */
function offApexSide(
  rim: ArrayLike<number>, a: number, b: number,
  apexX: number, apexY: number, qx: number, qy: number, reach: number,
): boolean {
  const ax = rim[a * 2];
  const ay = rim[a * 2 + 1];
  const dx = rim[b * 2] - ax;
  const dy = rim[b * 2 + 1] - ay;
  const dl = Math.sqrt(dx * dx + dy * dy);
  if (dl < 1e-9) return false;
  const sApex = (dx * (apexY - ay) - dy * (apexX - ax)) / dl;
  if (Math.abs(sApex) <= reach) return false;
  const sQ = (dx * (qy - ay) - dy * (qx - ax)) / dl;
  return sApex * sQ < 0;
}

export class TriFanMesh {
  mesh: Mesh;

  private vertexData: Float32Array;
  private recData: Float32Array;
  private lookData: Float32Array;
  // K815: a fan rim vertex's flank side (+1 one flank, -1 the other, 0
  // on the arc between; 2 = no flanks - discs and caps draw their rim
  // only; 3 = a junction seal disc, which draws nothing in the border
  // look: the wedges around it carry the outline).
  private flankData: Float32Array;
  private indexData: Uint32Array;
  private vUsed = 0;
  private iUsed = 0;
  // High-water mark of every fill's index span: the GPU copy may hold
  // nonzero indices anywhere below it, so every commit re-sends it all
  // (see commit).
  private iHigh = 0;
  // The gap slots stamped onto every vertex pushed from now on - the
  // caller points it at the crossings diving under the joint it emits.
  readonly maskIds = new Float32Array(GAP_SLOTS).fill(-1);
  private maskData: Float32Array;

  constructor(vertexCapacity: number, indexCapacity: number) {
    this.vertexData = new Float32Array(vertexCapacity * 2);
    this.recData = new Float32Array(vertexCapacity);
    this.lookData = new Float32Array(vertexCapacity);
    this.flankData = new Float32Array(vertexCapacity).fill(2);
    this.indexData = new Uint32Array(indexCapacity);
    this.maskData = new Float32Array(vertexCapacity * GAP_SLOTS).fill(-1);
    const geometry = new MeshGeometry({
      positions: this.vertexData,
      uvs: new Float32Array(2),
      indices: this.indexData,
    });
    // The field shader has no aUV, and pixi warns about every geometry
    // attribute its shader lacks - drop MeshGeometry's default slot.
    const uvBuffer = geometry.attributes.aUV.buffer;
    delete geometry.attributes.aUV;
    geometry.buffers.splice(geometry.buffers.indexOf(uvBuffer), 1);
    addFloatAttribute(geometry, "aRec", this.recData, 1);
    addFloatAttribute(geometry, "aLook", this.lookData, 1);
    addFloatAttribute(geometry, "aFlank", this.flankData, 1);
    addFloatAttribute(geometry, "aMaskId", this.maskData, 4);
    this.mesh = new Mesh({ geometry, texture: Texture.WHITE });
  }

  begin(): void {
    this.vUsed = 0;
    this.iUsed = 0;
    this.indexData.fill(0);
  }

  // Emit one fan around an apex. `rim` is flat [x, y] per vertex, in
  // winding order; triangles are (apex, rim[i], rim[i+1]). Every vertex
  // carries `rec`, the record texel index of the fan's junction field,
  // and the current maskIds.
  // `flank` (K815): the rim's flank coordinate per rim vertex (+1 on
  // one flank, -1 on the other, 0 on the arc; the wedge's perimeter),
  // or null for rim-only fans (discs, caps). `seal` marks a junction
  // seal disc (no border-look drawing at all). `flankFill` (K833)
  // replaces the rim-only 2 for junction-area discs and covers: 4 is
  // suppressed in the border look like a seal (nothing may draw inside
  // a junction there), while free-end caps keep 2.
  pushFan(
    apexX: number,
    apexY: number,
    rim: number[],
    rec: number,
    flank?: Float32Array | number[] | null,
    seal?: boolean,
    flankFill?: number,
    bandIn = 0,
    bandOut = 0
  ): void {
    const rimCount = rim.length / 2;
    const banded = bandIn > 0 && rimCount > 2;
    // K854: an outer rim ring (bandOut past the rim) lets the border
    // band straddle the rim line like the ribbons' own band straddles
    // their edge; the junction shader draws it only in the border
    // look (vLook 2 marks it) and discards it elsewhere.
    const outer = banded && bandOut > 0;
    const vCount = 1 + (banded ? (outer ? 3 : 2) * rimCount : rimCount);
    const iCount = (rimCount - 1) * (banded ? (outer ? 15 : 9) : 3);
    if (
      rimCount < 2 ||
      this.vUsed + vCount > this.recData.length ||
      this.iUsed + iCount > this.indexData.length
    ) {
      return; // Capacity is sized for the worst case; never grows.
    }
    const apex = this.vUsed;
    const vd = this.vertexData;
    vd[apex * 2] = apexX;
    vd[apex * 2 + 1] = apexY;
    for (let i = 0; i < rimCount; i++) {
      vd[(apex + 1 + i) * 2] = rim[i * 2];
      vd[(apex + 1 + i) * 2 + 1] = rim[i * 2 + 1];
    }
    if (banded) {
      // K849: an inner rim ring inset by bandIn (the border look's
      // stroke width): the outer ring carries look 1, the inner ring
      // and apex look 0, so the fan's border band is a metric strip
      // inside the rim by construction, not a fraction of the
      // apex-to-rim coordinate (which ran ~4x too wide on wedge
      // spokes and stroked the wedge interior).
      // K854: inset PERPENDICULAR to the rim (toward the apex side),
      // not toward the apex point: at the rim's tips the apex
      // direction runs along the rim, so the old inset collapsed
      // the band to a point there and the stroke stopped short of
      // the thread border it had to meet.
      for (let i = 0; i < rimCount; i++) {
        const px = rim[i * 2];
        const py = rim[i * 2 + 1];
        const i0 = Math.max(i - 1, 0);
        const i1 = Math.min(i + 1, rimCount - 1);
        let tx = rim[i1 * 2] - rim[i0 * 2];
        let ty = rim[i1 * 2 + 1] - rim[i0 * 2 + 1];
        const tl = Math.hypot(tx, ty);
        if (tl > 1e-9) { tx /= tl; ty /= tl; } else { tx = 1; ty = 0; }
        // Perpendicular, signed toward the apex.
        let nx = -ty;
        let ny = tx;
        if (nx * (apexX - px) + ny * (apexY - py) < 0) { nx = -nx; ny = -ny; }
        let qx = px + nx * bandIn;
        let qy = py + ny * bandIn;
        // K1218: where the rim folds back sharply (a wedge flank's tip
        // meeting its fillet curve), the central-difference tangent
        // turns across both legs, and the perpendicular inset can land
        // OUTSIDE the rim: the inner-rim band triangles then painted
        // the fan's body past its outline (loop ji 122's shelf at the
        // flank tip). An inset that leaves the apex side of either
        // adjacent rim segment takes the inset toward the apex point
        // instead, which lies on the apex side of both by construction.
        // A segment whose line passes within bandIn of the apex has no
        // reliable side and is not tested (K854's rim ends, where the
        // apex direction runs along the flank).
        if (
          offApexSide(rim, i0, i, apexX, apexY, qx, qy, bandIn) ||
          offApexSide(rim, i, i1, apexX, apexY, qx, qy, bandIn)
        ) {
          const ax = apexX - px;
          const ay = apexY - py;
          const al = Math.sqrt(ax * ax + ay * ay);
          const k = al > bandIn ? bandIn / al : 1;
          qx = px + ax * k;
          qy = py + ay * k;
        }
        vd[(apex + 1 + rimCount + i) * 2] = qx;
        vd[(apex + 1 + rimCount + i) * 2 + 1] = qy;
        if (outer) {
          vd[(apex + 1 + 2 * rimCount + i) * 2] = px - nx * bandOut;
          vd[(apex + 1 + 2 * rimCount + i) * 2 + 1] = py - ny * bandOut;
        }
      }
    }
    this.recData.fill(rec, apex, apex + vCount);
    this.lookData[apex] = 0;
    this.lookData.fill(1, apex + 1, apex + 1 + rimCount);
    if (banded) this.lookData.fill(0, apex + 1 + rimCount, apex + 1 + 2 * rimCount);
    if (outer) this.lookData.fill(2, apex + 1 + 2 * rimCount, apex + vCount);
    if (seal) {
      this.flankData.fill(3, apex, apex + vCount);
    } else if (flankFill !== undefined) {
      this.flankData.fill(flankFill, apex, apex + vCount);
    } else if (flank) {
      this.flankData[apex] = 0;
      for (let i = 0; i < rimCount; i++) this.flankData[apex + 1 + i] = flank[i] ?? 0;
      if (banded) {
        for (let i = 0; i < rimCount; i++) this.flankData[apex + 1 + rimCount + i] = flank[i] ?? 0;
      }
      if (outer) {
        for (let i = 0; i < rimCount; i++) this.flankData[apex + 1 + 2 * rimCount + i] = flank[i] ?? 0;
      }
    } else {
      this.flankData.fill(2, apex, apex + vCount);
    }
    for (let v = apex; v < apex + vCount; v++) {
      this.maskData.set(this.maskIds, v * GAP_SLOTS);
    }
    const ix = this.indexData;
    let n = this.iUsed;
    if (banded) {
      const inner = apex + 1 + rimCount;
      const outerB = apex + 1 + 2 * rimCount;
      for (let i = 0; i < rimCount - 1; i++) {
        ix[n++] = apex;
        ix[n++] = inner + i;
        ix[n++] = inner + i + 1;
        ix[n++] = inner + i;
        ix[n++] = apex + 1 + i;
        ix[n++] = apex + 2 + i;
        ix[n++] = inner + i;
        ix[n++] = apex + 2 + i;
        ix[n++] = inner + i + 1;
        if (outer) {
          ix[n++] = apex + 1 + i;
          ix[n++] = outerB + i;
          ix[n++] = outerB + i + 1;
          ix[n++] = apex + 1 + i;
          ix[n++] = outerB + i + 1;
          ix[n++] = apex + 2 + i;
        }
      }
    } else {
      for (let i = 0; i < rimCount - 1; i++) {
        ix[n++] = apex;
        ix[n++] = apex + 1 + i;
        ix[n++] = apex + 2 + i;
      }
    }
    this.iUsed = n;
    this.vUsed = apex + vCount;
  }

  // Emit one quad strip (K81 route cover strips): `pts` is flat
  // [lx, ly, rx, ry] per sample, the ribbon layout, and the quads are the
  // ribbon's own triangles (a, b, c), (b, d, c). Every vertex carries
  // `rec` + STRIP_REC_TAG (the field shader tells strips from fans by it)
  // and the current maskIds, like a fan.
  pushStrip(pts: number[], rec: number): void {
    const samples = pts.length / 4;
    const verts = samples * 2;
    if (
      samples < 2 ||
      this.vUsed + verts > this.recData.length ||
      this.iUsed + (samples - 1) * 6 > this.indexData.length
    ) {
      return; // Capacity is sized for the worst case; never grows.
    }
    const v0 = this.vUsed;
    this.vertexData.set(pts, v0 * 2);
    this.recData.fill(rec + STRIP_REC_TAG, v0, v0 + verts);
    for (let v = v0; v < v0 + verts; v += 2) {
      this.lookData[v] = 0;
      this.lookData[v + 1] = 1;
    }
    for (let v = v0; v < v0 + verts; v++) {
      this.maskData.set(this.maskIds, v * GAP_SLOTS);
    }
    const ix = this.indexData;
    let n = this.iUsed;
    for (let i = 0; i < samples - 1; i++) {
      const a = v0 + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      ix[n++] = a;
      ix[n++] = b;
      ix[n++] = c;
      ix[n++] = b;
      ix[n++] = d;
      ix[n++] = c;
    }
    this.iUsed = n;
    this.vUsed = v0 + verts;
  }

  // Upload only the used vertex ranges (indices never reference past
  // vUsed), but the index range up to the HIGH-WATER MARK of every fill,
  // so a shrunk fill's stale GPU tail is always re-zeroed (begin() zeroed
  // the CPU copy). Not "the previous fill": pixi uploads a buffer once per
  // DRAW at its LAST update() size, so with two commits before one draw
  // (forced probe rebuilds, or a manual rebuild racing the tick's) the
  // shrinking commit's wider span was overwritten by the second's, and
  // with the previous span already advanced nothing re-zeroed it later -
  // stale triangles over the new layout drew flat grey/white fans and
  // thin bars across joints. The first upload sends the whole buffer
  // either way.
  commit(): void {
    const v = this.vUsed;
    this.mesh.geometry.getBuffer("aPosition").update(v * 2 * 4);
    this.mesh.geometry.getBuffer("aRec").update(v * 4);
    this.mesh.geometry.getBuffer("aLook").update(v * 4);
    this.mesh.geometry.getBuffer("aFlank").update(v * 4);
    this.mesh.geometry.getBuffer("aMaskId").update(v * GAP_SLOTS * 4);
    if (this.iUsed > this.iHigh) this.iHigh = this.iUsed;
    this.mesh.geometry.getIndex().update(this.iHigh * 4);
  }
}
