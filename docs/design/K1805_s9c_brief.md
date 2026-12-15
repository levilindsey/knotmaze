# K1805 s9c: one ripple image under WebGPU

State: s9b landed (`679c45dd1`). Read the Handoff of
`docs/design/K1805_s9b_brief.md` and ledger item K1844 as quoted in
your prompt. Plan: `docs/design/K1805_webgpu_port.md` 4.4 and 7.

Worktree `.claude/worktrees/k1805-s9c -b k1805-s9c origin/master`
(`npm ci` there).

1. **The wave ripple's two lines** (248 px beyond 2 levels): under
   `gfb=wgpu` the pluck overlay is bent by Pixi's filter on Pixi's
   canvas and the knot separately in gf's composite. Draw the pluck
   overlay into gf's WebGPU composite before the bend, so one image is
   bent as in WebGL (Pixi's copy hidden while gf draws it). The
   technique is yours; the bar is 4.4's on the wave ripple frame, and
   the pluck must still look and move as it does on WebGL (view a
   frame mid-pluck in both).
2. **The under-weave layer under a live ripple**: place a ripple over
   the head glow; make the probe's hide work in both builds (gf_app
   `underHide` / `ulWas`); fix what the frame shows.
3. **Reshoot the glint ripple** (517 px, max 5, before s9b) and fix
   what is left if it is a translation.
4. **Checks**: s7's kit and the s9a/s9b tools, each perf-lock hold
   under 25 min: the sameness table on A_4, D_1, L, the daily, fog, the
   wave and the glint ripple; the no-key 0 px check; cold first picture
   with and without the key (n 5, alternated); tsc, `npm test`,
   `npm run build`.
5. Report: the table before and after, paths of the 3-5 crops that
   show it best (each scene's worst remaining place), what is left, a
   `Ledger items` list and the handle fields.

Rules: those of the s7 brief. Stop when done or at 2 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.

## Handoff (2026-12-15, claude agent, session 01SUPGULDxvE5gKXozfaFaFG)

**1. One ripple image: done in 47153222d.** Under a live ripple, once
gf's two new WebGPU pipelines (`pov`, `bend`) are built, gf_app's
`plovFrame` renders the pluck overlay's layer alone onto Pixi's canvas
(cleared to transparent, at its global transform, with the canvas's MSAA
and no filter). `GfWg.overlay` copies that picture into a WebGPU texture
(copyExternalImageToTexture, premultiplied). The composite then lays the
under-weave sprites, the knot and the overlay (POV_FRAG, premultiplied
over) into one 8-bit texture, and BEND_FRAG bends and glints it once
over the backdrop, sampling bilinearly as Pixi's filter does. Pixi's own
render skips the layer (`renderable` false, given back when the ripple
ends or gf detaches). `rippleComp` stays as the fallback while the two
pipelines build. Without the key nothing new runs: `take` needs `wg`.
WebGL's shader text is unchanged.

**The sameness table** (plan 4.4: 99.99% within 2 levels, every beyond
pixel isolated). Before is s9b's 1858156de (the glint: s9a's 36acf0751);
after is 47153222d. Shots: `.claude/probes/K1805/s7/out/s9c_smoke`,
`s9c_2`, `s9c_3`, `s9c_4`; the kit is `.claude/probes/K1805/kit/s9c`.

| scene | before: beyond 2, within 2, max | after: beyond 2, within 2, max | verdict |
|---|---|---|---|
| A_4 | 1 isolated, 100.0000%, 3 | 1 isolated, 100.0000%, 3 | PASS |
| D_1 | 2 isolated, 99.9999%, 3 | 2 isolated, 99.9999%, 3 | PASS |
| L | 0, 100.0000%, 2 | 0, 100.0000%, 2 | PASS |
| daily | 0, 100.0000%, 2 | 0, 100.0000%, 2 | PASS |
| fog | 0, 100.0000%, 2 | 0, 100.0000%, 2 | PASS |
| wave ripple (0.35) | 248, 99.9935%, 50: two strokes along the plucked run | 4 isolated, 6 | PASS |
| glint ripple (0.35) | 517, -, 5 | 4 isolated, 99.9999%, 6 | PASS |
| mid-pluck under the wave ripple (gain 1, t 0.15) | - | 23 single px along the pluck strip, 99.9994%, 7 | PASS |
| mid-pluck under the glint ripple | - | 26 (4 of them the speck, item 4), 99.9993% | PASS |
| mid-pluck, no ripple | - | 7 (4 the speck), 99.9998% | PASS |
| wave ripple over the head glow (t 0.2) | untested | 8 (4 the speck), 99.9998%; worst 525,147 at 16 on the glow's ring | PASS |

The mid-pluck crops (`s9c_3/plk_rect.png`, `plkg_rect.png`: WebGL |
WebGPU | diff, 3x) show the same strip, shape and colour in both builds.
No float64 reference renders Pixi's filter, so 4.4's reference clause was
not checked on the ripple frames.

**2. A same-state mid-pluck needs the pluck's random phases pinned:**
each lobe's `phase` (Math.random when the pluck is added,
pluck_overlay.ts ~1255), the whole term's `wPhase` (~1373), `p.t`,
`ghostPhase` and `ghostClock`; then `P.tick(0)`, with `R.tickPlucks`
stopped. Left free, the two builds differed by 2866 px (max 232).
`.claude/probes/K1805/s9c/same9c.mjs` (env `PLUCK=gain:ms:t`) pins them.

**3. The under-weave layer under a live ripple.** same9c's `UNDER=0`
hide works in both builds (shown against hidden, about 2800 px in each).
With the wave ripple on the thread point nearest the head glow, at t 0.2,
the glow bends with the knot in both builds (`s9c_2/riph_head_rect.png`).

**4. A WebGL load-to-load speck, not this stage's.** A 2x2 paper
pinhole at A_4's V tip (1408,593) shows in 5 of 9 WebGL loads and in no
WebGPU load (`s9c_2/riph_speck_rect.png`; `spk9c.mjs` reads a block
across shots). It is 4 of the beyond pixels in plkg, plkn and riph. Not
pursued.

**Checks.**
- No key, master 8015e95a2 against 47153222d: 0 px on A_4, D_1, L and
  the daily (s2 `cmpwg.mjs`, `s7/out/cap7`).
- The kit's float64 reference clause at rest: every judged pixel passes
  (A_4 212, D_1 208, L 200, daily 202). Integer lanes: half.w exact; cj.w
  differs on 11 (A_4) and 7 (D_1) px with the same out bytes, as in s9b.
- Cold first picture, n 5 alternated (`s7/out/cold9c/loads.txt`, s6
  `coldsum6.mjs`), medians:
  - A_4: with the key 5.66 s, without 12.78 s, master 13.05 s. The
    no-key change minus master, paired: -0.39 s (faster 3/5).
  - daily: with the key 5.66 s, without 13.46 s, master 12.75 s. Paired:
    +0.63 s (faster 1/5). Without the key `plovFrame` returns at `take`
    (no `wg`), so I read this as load noise (s9b had the daily's no-key
    load 0.13 s faster than master). That is inferred: not rerun.
- `npx tsc --noEmit -p .` pass; `npm test` pass (176 s); `npm run build`
  pass.

**Left.**
- The daily's paired no-key cold +0.63 s: a second n 5 run would say
  whether it is noise.
- The speck in item 4 (a ledger item).
- Next: merge, then WebGPU to the default switch (Levi's note on this
  brief's commit).
