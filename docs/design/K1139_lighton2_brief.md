# K1139 light-on, stage 2: finish the bar

Continue branch `k1139-lighton` (worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1139-lighton`,
last commit 1ed923db5; code 6dfaead16). Read `docs/design/K1139_lighton_brief.md` there (the bar and its
`## Handoff`) and `.claude/probes/K1139/lighton/notes.md` first. The stage before made the light stay on
across a move in both renderers (rt.mjs: fade 1.000, crests 0.001 world) and stopped at its cap.

## What is left, in this order

1. **Stills.** With no move made, A_4 differs from master (today's renderer 938 px, gf 2437 px); L is 0 px.
   Observed: `pulseShift` reads 0.842 with no move, so a vote ran during the load. Find which declaration
   cast it (measure, do not guess), then make the shift change only when the head changed between
   declarations. Bar: 0 px against master on A_4 and L in both renderers, pulses pinned; rt.mjs still passes
   (fade at least 0.95, crests at most 0.05 world, 5 moves, both renderers).
2. **Scene capture.** `captureScene`/`restoreScene` carry `pulseShift`, `pulseFadeBase`, `pulseFadeEnd` and
   `pulseDot` (a test that a restored scene paints the same pulses).
3. **rt.mjs's "ghost worst Infinity"** on e238/e167: explain it (a tool fault or a real doubled pulse) and fix
   whichever it is.
4. **Perf**, under the perf lock (`run_all.ps1 -Steps perf`): gf pass time on A_4 and rest GPU ms/s level
   against master; K1649's region-only redraw and the pulses' sleep at rest still work.
5. **Strips** re-shot on the final HEAD (x3, 8 frames across a move, today and gf, fork3 and x4, before above
   after) on the page `.claude/probes/K1139/lighton/out/page/index.html`, plus one strip of a move where a
   side branch's direction flips (the crossfade), at x4. View every strip; report anything that pops, steps
   or reverses. The flipped-arm crossfade stays as built: it goes to Levi as a look with that strip.
6. `npm test`, `npm run build` green; no golden re-frozen except paint pins the shader change itself moves
   (name each).

**Done** = 1 to 6 hold. Do not push; the coordinator views the strips and lands it.

## Done report

Verdict first: ready to show Levi, yes or no. The bar's numbers as a table, the page's path, what you saw in
each strip, what is left. Then `Ledger items` and the handle fields.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the worktree above (it exists; `git status` must be clean; do not
rebase it). Ports 5930 to 5934. Another run (Muse, K1704) edits `src/physics/`: stay out of it.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines;
`npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60
lines; never read a json, a log or a capture whole; view composited strips one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); look shots pass `&snd=none` and wait for
`__knotGf.stats.passes > 0`; every timing and pixel-exact capture under the perf lock
(`scripts/perf_lock.ps1`; never delete another owner's lock; wait inside one blocking command); refuse a busy
port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never `git worktree remove --force` or `Remove-Item -Recurse`
a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction, with notes in `.claude/probes/K1139/lighton/notes.md` (`git add -f` for probe
tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone.
Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this file into your
branch first), commit, and report as under Done report.

## Handoff

2026-12-06 16:20, claude session session_01SUPGULDxvE5gKXozfaFaFG (stage 2 agent). **Done holds (tasks 1 to 6);
not pushed.** Branch `k1139-lighton` (`.claude/worktrees/k1139-lighton`), base 59eb2e412 (17 behind origin/master
at stop; no pre-K1493 history). Stage 2 commits: 29673b781 (a shift is voted only when the head changed),
f3d29d8c3 (a pair with a two-ended row keeps its old crests: the XF ghost on TWO rows, kPulseV2 extras, GfDynTable
texels 13 to 15, dynPulseV mirror), 13aeab1a4 (captureScene/restoreScene carry the pulses' matched state),
dd67cb385 (K320 budgets, paint_gameplay text), then probe tools and notes only (src identical to dd67cb385).

1. Stills: 0 px against 59eb2e412 on A_4 and L, today and gf, pulses pinned. rt.mjs passes on both renderers:
   fade min 1.000 on all 5 moves, crest worst 0.001 world (none over 0.05), XF ghost worst 0.0000.
2. Scene capture: 13aeab1a4, `test/render/pulse_capture.test.ts`.
3. "ghost worst Infinity": f3d29d8c3 (rt now reads 0.0000).
4. Perf (A_4, rp=gf, under the perf lock), master / branch: gfFirstPass 1716 / 1697 ms; settle GPU 517.1 /
   520.2 ms/s, pass mean 9.12 / 9.20 ms, p95 20.56 / 21.04; rest GPU 89.1 / 90.1 ms/s, pass mean 3.18 / 3.17 ms,
   p95 3.38 / 3.37, rebuilds 0 / 0, rafBusy 2.5 / 2.4%. Region (`region.mjs`, 6 s at rest): 141 / 142 passes,
   all region, 0 misses, physics asleep, loop flags PAINT_AMBIENT + GEOM 22 on both; regionCheck x3 diff 0 px on
   both. K1649 and the rest cost are level.
5. Strips: shot on dd67cb385, page `.claude/probes/K1139/lighton/out/page/index.html` (the same frames at
   360x240 in `out/grid/<stand>_<rp>.png`, before rows above after rows). fork3 and x4, both renderers: master's
   pulses go dark for f1 to f3 of the move and come back by f4; the branch stays lit through the move with no
   pop, step or dark frame. x4flip (edge 120 from node_378, 8 XF rows): master shows no pulses from f1 to f7; the
   branch keeps the old crests as a fading glow on the top-right teal arc for f1 and f2, then shows NO pulse in
   the crop at f3 and f4 (about 300 to 450 ms; gf f3 to f5), and the new arms (lower left) light from f5 (gf f6).
   Not measured: whether that interval is the ghost fading out before the new rows reach the crop, or crest phase
   or rows outside the crop. That strip goes to Levi as the crossfade look, as built. The head marker hides under
   a crossing at gf f3 in both builds (not new).
6. `npm test` (263 files, 3312 tests) and `npm run build` green on dd67cb385. Pins moved by the shader change:
   `test/render/k320_slim.test.ts` char budgets (stage 1 +1,922, stage 2 +305: 60_900 / 77_400 / 37_350);
   `gf_dyn.test.ts` (new two-ended XF ghost test); `gf_pulse_region.test.ts` (1 line); `paint_gameplay.test.ts`
   (head-carry text). New: `pulse_match.test.ts`, `pulse_capture.test.ts`. No golden re-frozen.

Left (residuals, not fixed): e167 has 3 crests on a TWO row's smaller side that are not carried; the old ridge
fade is not in the ghost; OUT TWO rows ignore psi (pre-existing); the flip move's dark interval above, if Levi
reads it as one. Next: the coordinator views the strips, lands the branch and takes the flip strip to Levi.
Cleanup done: servers on 5930 to 5932 and my Chromes stopped, `$env:TEMP\k1139lo-*` deleted (preview worktrees
pruned after their junctions were unlinked).
