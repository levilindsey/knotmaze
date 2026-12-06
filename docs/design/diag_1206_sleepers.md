# Diagnosis 1206, lane D `sleepers`: knots that never sleep (K1638, K595/K596, K13)

Branch `diag-sleepers` off c5a0d7bda. Every number comes from Node harnesses on the in-thread host (no
pages, no ports, no timings; the worker host runs the same stepping code). Tools: `.claude/probes/diag1206/
sleepers/`, command line in each header; outputs stay untracked in its `out/`. Nothing in `src/` is
committed; the throwaway hooks the variants need are listed in `variant.ts` and `grid_var.ts`.

## Verdict

- **Today's master:** 9 of K1638's 81 grid gestures never sleep (8 still awake 60 s after release), 2 of 36
  on the second seed set. New: **2 of 83 fabric seeds never sleep from LOAD**, with no gesture at all
  (`?2gozcj`, `?14`). K596's own recipe (`?b`, 5 s drag) now sleeps at +2.6 s.
- **Two mechanisms, one shared fault.** Nothing dissipates the limit cycle: friction's weld gate reads the
  contact speed the cycle itself makes, and the global sticky switch is held off by that motion or by
  pending riders.
  - **Torn crossing** (4 of the 8 grid sleepers, and `?2gozcj` from load): an ordering clamp holds a pass
    1.8 to 2.5 ctrl off its intersection, and the coupling keeps pulling toward a coincidence the geometry
    cannot give. jnSep holds 1 of the 4 grid ones and `?2gozcj`; MIN_PASS_SEPARATION holds 2; the twist
    floor (twistSep 2.704) holds the rest.
  - **Same-chain collision fight** (2 of 8, the 3 grid survivors of the repair, and `?14` from load):
    slots 3 to 4 apart on one chain collide inside a tight bend or a short stub. Friction cannot reach it.
- **Invariant violated:** a binding pair sits on its own intersection (clamp lag near 0, binding points
  within about 0.3 world). A clamp that holds the pass further off turns the coupling into a pump.
- **First stage: a weld anneal** - a floor under `weldFactor` that rises 0 to 1 between 2 and 6 sim-s after
  a release (and, for the load case, between 15 and 19 sim-s after the build), cleared by a grab.
  - Grid set 1: 9 to 3 awake, torn pairs at rest 22 to 13, widest gap 1.53 to 0.81, median sleep unchanged
    (3.37 s). Set 2: 2 to 0 awake, torn 3 to 0. `?2gozcj` from load sleeps at 20.8 s.
  - Both hooks on: 19 of 19 physics test files, 126 tests, pass (byte-identity goldens included). No golden
    moves. It does not fix `?14`: that is K595's ground (stage 2).

## 1. State today (master c5a0d7bda)

| set | never sleep | median / slowest sleep | torn pairs at rest | widest gap |
|---|---|---|---|---|
| grid 1, 81 gestures (K1638 recipe, 400 frames) | 9: ?7 R3.5 F30/F50, ?11 R3.5 F30/F50, ?13 R3.5 F50, ?19 R3.5 F40, ?31 R3 F50, ?31 R3.5 F30, ?37 R3.5 F50 | 3.37 / 12.44 s | 22 in 11 jobs | 1.53 |
| grid 2, 36 gestures | 2: ?41 R3.5 F40, ?47 R3 F40 | 3.37 / 10.32 s | 3 | 0.77 |
| K372's 50 drag jobs (`run_k372.ps1`, K372's own `drag.ts`) | `?2gozcj` in all 4 jobs: it never reaches its FIRST sleep (90 s) | slowest re-sleep +3.7 s | - | - |
| load census, 60 new seeds (n..z, 10..1z, 20..2a) | `?14` (maxMove 0.018, steady) | slowest first sleep 10.6 s | - | - |

- ?37 R3.5 F50 sleeps 20 s after release; the other 8 are awake past +60 s (`variant.ts` control).
- "Torn": the two binding points end more than 0.3 world apart. 5 control jobs fall asleep torn (to 0.81).
- `?b` + 5 s drag (K596/K595's regression): +2.6 s on control, anneal and skip 3 alike. Not a regression
  test any more.
- `?2gozcj` slept at 5 s in K372 (2026-10-20). Bisect over the 116 src commits since (`bisect_load.ps1`):
  29691186d sleeps at 5.5 s, **a547b40e0** (K1636, the generator never builds a loop-mouth splice) is the
  first that never sleeps. A generation change re-laid the design; the physics did not regress.
- Both load sleepers hold at 0.04 s and 0.1 s frames alike. A browser check is owed (lane D had no ports).

## 2. Causes, ranked

Records: `cycle.ts` splits each phase's work on the velocity over 1200 substeps (`out/cyc_*.json`);
`variant.ts` switches one thing on the same settled state (`out/var2.jsonl`, `var_load.jsonl`,
`var_load14.jsonl`; `R=load` skips the gesture); `grid_var.ts` reruns the grids with a repair
(`out/gridvar1.jsonl`, `gridvar_set2.jsonl`); `seps.ts` prints the clamp floors (kinkSep 3.224, twistSep
2.704, jnSep 2.964 at width 0.52).

1. **OBSERVED: the dissipation channel never closes (all 8 grid sleepers, `?2gozcj`).**
   - Weld = `clamp((3e-2 - contactSpeedEma) / 2.5e-2)`: at the sites weld is 0 to 0.09 and contact speed
     0.03 to 0.07. Sticky needs maxMove below 1e-2 and no violations; the cycles hold 0.03 to 0.23 with 1
     to 5 riders.
   - Same state, weld forced to 1: 5 of 8 sleep within 30 s and the torn pairs close (?7 F50 1.57 to 0.26).
     Sticky forced: 3 of 8. Drag 0.3: 2 of 8. `?2gozcj`: weld 1 sleeps at +2.6 s, sticky at +3.1 s, both
     closing the pair (1.17 to 0.26).
2. **OBSERVED: the torn-crossing pump (?7 R3.5 F50, ?13 R3.5 F50, ?31 R3 F50, ?31 R3.5 F30, `?2gozcj`).**
   - At the site, coupling is the largest positive work term (+2.4 to +7.9 over 1200 substeps); damping and
     structural are the sinks. Both passes are `intersected`, so the coupling yields, but give = yield x
     (1 - weld) + weld: as the weld rises the yield fades and the coupling pulls again.
   - What holds the pass (clamp census, `out/var_clamp.jsonl`):
     - jnSep 2.964: ?7 F50's under pass at J38 - 2.964; `?2gozcj` X202's under pass (c53 at 49.04, its
       junction at 52, lag 2.19, gap 1.17). This is K1638's own mechanism, here with no gesture.
     - MIN_PASS_SEPARATION 1.6: ?31 R3 F50 X20, ?31 R3.5 F30 X6.
     - twistSep 2.704 (OBSERVED, `seps.ts`): ?7 F50's over pass, 11 F30 X37/X38. ?13 F50 X15 sits 2.47
       from its neighbour, below twistSep: INFERRED to be the rate-limited twist floor still climbing.
3. **OBSERVED: the same-chain collision fight (?7 R3.5 F30, ?11 R3.5 F30; under the anneal ?31 R3.5 F30
   and ?19 R3.5 F40; `?14` from load).**
   - Collision and final-collision do the positive work (?7 F30: +2.2, +2.9, exact period 3 at c0:36).
     Closest neighbours are on the same chain, 3 to 4 slots away, 0.42 to 0.46 apart; 2 to 5 riders near.
   - `?14`: chain 81 is a 7-slot open stub fused at slot 0 to c75:20; slots 2 and 4 move 0.017 a substep,
     no crossing near. Weld 1, sticky, drag 0.3 and tornCut leave it at 0.018; **skip 3 sleeps it at
     +2.56 s**. This is K596's shape (K372: a short open chain at a fused junction), now at load.
   - Same state with a 3-slot skip: 4 of 8 grid sleepers sleep.
4. **OBSERVED: a fallback pair (?7 R3.5 F30 X11):** neither pass finds an intersection, both held 1.60 off
   a neighbour, and in fallback the coupling never yields: the shape the K13 lore describes.
5. **Weak creep (?11 R3.5 F50, ?19 R3.5 F40):** maxMove 0.03 to 0.035, no torn pair, same-chain
   neighbours 0.5 to 0.8 from the site. INFERRED to be the slow edge of cause 3; not isolated.

**Ruled out:** jnSep as *the* mechanism (1 of 8 grid sleepers); missing damping (drag 0.3: 2 of 8);
`yieldAlways` (0 of 8, and not `?2gozcj`); cutting the coupling at torn crossings (3 to 4 of 8, pairs stay
torn); a 3-slot skip from build as the repair (grid 9 to 12 awake, a different 12); weld 1 from release (8
awake: contacts freeze before the knot relaxes).

**Not measured:** K13's recipe (about 75 s of fast circles and sweeps at 5 sites on the fat knot link
`?s=p9ar6&mf=0&rep=.4&bd=1.75&sm=.7&tw=.52`, physics-collision.md): it needs a knot-mode gesture harness
(`fabric_scene` builds fabric only; K372's `drag.ts` builds knots), not written this round. Cause 4 matches
its lore (torn fallback pairs, INFERRED). Nothing ran in a browser.

## 3. The plan

| # | stage | bar | expected win | risk | who |
|---|---|---|---|---|---|
| **1** | **Weld anneal** after a release (2 to 6 s) and after a build (15 to 19 s) | Grid 1 at most 3 of 81 awake, grid 2 none; `?2gozcj` sleeps from load by 25 s; load census (`run_k372.ps1`, the 83 seeds) no newly awake seed and first sleeps under 15 s unchanged; torn pairs at or below control; median within 0.1 s; `npm test` green, no golden re-freeze | 9 to 3 awake, torn 22 to 13, `?2gozcj` fixed | A tug still moving 2 s after release, or a knot still settling at 15 s, rests in a slightly different shape | Muse fix run (numeric bar) |
| 2 | K595 rework on top of stage 1: police same-chain collision by rest material | `?14` sleeps from load by 15 s; the 3 grid survivors sleep; no newly awake job on either grid or the load census; KINK EYES census | 3 to 0 or 1 awake, `?14` fixed | A 3-slot skip alone was worse; kink eyes and twist loops lean on slot 3+ collision; goldens may move | agent (kink-eye looks) |
| 3 | Torn-pair repair: a pass held more than ~1 ctrl off its intersection stops demanding coincidence (retarget or release, rate-limited) | 0 torn at rest on both grids, nothing newly awake | the pump's source, and the torn look | touches what the goldens pin; gated on Q1 | agent |

**Stage 1 in detail.** `release()` records the sim time and a grab clears it; `weldFactor` (after the
temperature test) returns `max(raw, clamp((simTime - releaseT - 2) / 4))`, and before any release
`max(raw, clamp((simTime - 15) / 4))`. That is the throwaway hook (`DIAG_ANNEAL=2:6`,
`DIAG_ANNEAL_LOAD=15:19`; `out/vitest_anneal_load.txt`). Other release timings did worse (1 to 3 s left 5
awake, 4 to 10 s left 4); the build ramp at 10:14 and 20:24 sleeps `?2gozcj` at 16.2 and 26.2 s. Open for
the stage: whether a K279 tug or a param wake restarts it.

## 4. Questions for Levi

- **Q1, torn crossings at rest.** After the anneal, 6 grid jobs still fall asleep with a crossing whose
  binding points sit 0.3 to 0.8 apart (?13 R3.5 F30 among them). Does that look wrong ("fix it": stage 3)
  or is it fine ("keep")?
  - Picture: none yet. Lane D had no ports, so no page could be served. Owed before stage 3: x3 and x8
    crops at the torn pair, with and without the anneal, from a `phw=0` page under the perf lock.
- Stages 1 and 2 ask no look question; their rest-shape changes go in their own before/after pictures.

## 5. Ledger items

- **K1638 (update, stays open):** the jnSep tear holds 1 of the 8 grid sleepers; MIN_PASS 1.6 and twistSep
  2.704 hold the other torn ones; 2 are a same-chain collision fight. Re-measured: 9 of 81, 2 of 36. New: 2
  of 83 seeds never sleep from load (`?2gozcj`, a jnSep tear since a547b40e0 re-laid it; `?14`). Next:
  stage 1.
- **New (Next): the weld anneal (release and build)**, stage 1, a Muse fix run; bar tools `run_grid.ps1`,
  `run_k372.ps1`, `variant.ts R=load`.
- **K595 (update):** its `?b` regression now sleeps at +2.6 s; the new one is `?14&am=instant` from load
  (same-state skip 3: +2.56 s) plus the grid survivors. A 3-slot skip from build makes the grid worse (9 to
  12). Rework on top of stage 1 (stage 2).
- **K596 (update, stays open):** `?b` no longer reproduces; the same shape now sits at load on `?14`.
- **New (Ideas): the torn-pair repair**, stage 3, gated on Q1's pictures.
- **K13 (keep open):** cause 4 has its shape; running its recipe on today's master needs a knot-mode gesture harness (section 2).
- Nothing to close.