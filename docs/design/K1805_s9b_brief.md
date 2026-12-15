# K1805 s9b: the last WebGPU vs WebGL differences

State: s9a landed (`ff0011350`). Read the Handoff of
`docs/design/K1805_s9a_brief.md` and ledger item K1843 as quoted in
your prompt. Plan: `docs/design/K1805_webgpu_port.md` 4.4 and 7.

Worktree `.claude/worktrees/k1805-s9b -b k1805-s9b origin/master`
(`npm ci` there).

1. **The field pass's 1-level bytes** (A_4 529 px, D_1 871 px, 3-5
   levels on thread edges): take one A_4 edge pixel, read the field
   pass's output in both backends, and compare its terms in the GLSL
   and the translated WGSL until the first one that differs. Fix the
   translation (and its table test), not the look.
2. **The wave ripple**: reshoot on this build; then the edge strokes
   (756 px before s9a's tie fix), and the under-weave layer drawn
   unbent under a live ripple.
3. If time remains: the integer lanes (cj.w, half.w).
4. **Checks**: s7's kit and s9a's tools (`.claude/probes/K1805/s7/`,
   `s9a/`), each perf-lock hold under 25 min: the sameness table on
   A_4, D_1, L, the daily, the fog link and a ripple frame against
   4.4's bar, crops viewed; the no-key 0 px check; cold first picture
   with and without the key (n 5, alternated); tsc, `npm test`,
   `npm run build`.
5. Report: the table before and after, paths of the 3-5 crops that
   show it best (each scene's worst remaining place, large enough for
   Levi to judge "equal enough"), what is left, a `Ledger items` list
   and the handle fields.

Rules: those of the s7 brief. Stop when done or at 2 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.

## Handoff (2026-12-14, claude agent, session 01SUPGULDxvE5gKXozfaFaFG)

**1. The field pass's bytes: fixed in 1858156de.** The first term that
differed was the world position. WebGL (ANGLE's D3D11 `mad`) rounds
`uMap.x * fragX + uMap.y` once; Dawn rounds it twice, and so does a WGSL
`fma()`. x differed in its last bit on 54% of A_4's rect, y on 91%. The
port now writes both lanes as `gfFmaE`, an exact fma built from f32
operations (a Veltkamp split plus a two-sum), on WebGL's unflipped map and
WebGL's row (`gfFcH - y`). On the probe build, x and y are bit-equal over
all 2.2 Mpx of A_4. WebGL's text is unchanged. `wgsl_table.test.ts` pins
the rewrite and checks gfFmaE against a once-rounded fma over 200k operand
triples. Tools: `.claude/probes/K1805/s9b/` (patch.mjs, trace.ps1, the fma
and emulated-fma edits).

**The sameness table** (plan 4.4's bar: 99.99% within 2 levels, every
beyond pixel isolated). Before is s9a 2f6bb8ccf / 36acf0751; after is
1858156de. The kit is `.claude/probes/K1805/kit/s9bfix1`; the same7 shots
are `s7/out/s9b_fix1` and `s9b_lay1`.

| scene | before: beyond 2, within 2, max | after: beyond 2, within 2, max | verdict |
|---|---|---|---|
| A_4 | 529, 99.9862%, 4 | 1 isolated, 100.0000%, 3 | PASS |
| D_1 | 871, 99.9773%, 5 | 2 isolated, 99.9999%, 3 | PASS |
| L | 0, -, 2 | 0, 100.0000%, 2 | PASS |
| daily | 0, -, 2 | 0, 100.0000%, 2 | PASS |
| fog | 2, -, 3 | 0, 100.0000%, 2 | PASS |
| ripple (wave 0.35) | 755, 99.9803%, 50 | 248, 99.9935%, 50: two strokes along the plucked run | FAIL (not isolated) |
| ripple, pluck overlay hidden in both | - | 1 isolated, 100.0000%, 4 | PASS |
| ripple (glint) | 517, -, 5 (36acf0751) | not reshot | - |

**2. The ripple's edge strokes are architectural, not a translation.**
Under layout (b), WebGPU's canvas sits under Pixi's transparent canvas.
The pluck overlay (Pixi, K1538's gfLook borders) is bent by Pixi's ripple
filter on its own, and the knot is bent inside WebGPU's composite. WebGL
bends bilinear(overlay over knot); WebGPU shows bilinear(overlay) over
bilinear(knot). "Over" is not linear in the bilinear taps, so the two
differ where the overlay's edge crosses the knot's edge. With the overlay
hidden in both builds (`PLOV=0` in same7.mjs, run9b's `ripwp` batch), the
frame passes at 1 px. An exact fix needs one composite: the pluck overlay
drawn into WebGPU's composite before the bend, or WebGPU's output drawn
into Pixi's render target. That is a design change, so this stage did not
make it.

**The under-weave layer under a ripple is untested.** This ripple frame
reaches no under-weave sprite. The probe's `UNDER=0` hide is asymmetric:
gf_app's `underHide` keeps `ulWas`, and `underSprites` reads it, so
`renderable = false` hides the layer in WebGL only (WebGPU still draws
the head glow; `s9b_lay1/ripwu_crop*.png`). A test needs a ripple placed
over the head glow and a hide that both builds honour.

**3. The integer lanes.** half.w is exact everywhere. cj.w mismatches on
11 px (A_4), 7 (D_1) and 2 (daily); the out bytes and the canvas are the
same at every one of them. Not pursued.

**Checks.**
- No key, master 36acf0751 against 1858156de: 0 px on A_4, D_1, L and the
  daily (s2 cmpwg.mjs, `s7/out/cap7`).
- Cold first picture, n 5 alternated (`s7/out/cold9b/loads.txt`), medians:
  - A_4: with the key 5.71 s, without 12.99 s, master 13.17 s. The no-key
    change minus master, paired: -0.14 s (faster 5/5).
  - Daily: 5.68 / 13.06 / 13.19 s, paired -0.08 s (faster 3/5).
- One perf-lock hold of 23 min; the earlier holds were also under 25.
- tsc, `npm test` (291 files, 3568 tests passed) and `npm run build`
  are green on this branch.

**Crops viewed:**
- `kit/s9bfix1/A_4_rest_crop0.png` (659,423) and `D_1_rest_crop0.png`
  (1595,668): one red pixel in paper; gl and wg look the same.
- `s7/out/s9b_fix1/ripw_crop0.png`: the two overlay strokes.
- `s7/out/s9b_lay1/ripwp_crop0.png`: the same frame with the overlay
  hidden.

**Next:** decide whether the ripple's single composite is worth a stage.
Then test the under layer under a ripple with a symmetric hide, and reshoot
the glint ripple on 1858156de.
