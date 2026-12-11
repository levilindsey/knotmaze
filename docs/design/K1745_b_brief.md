# K1745 stage b: delete the old renderer's drawing code; nothing of it compiles or runs at load

Levi, 2026-12-08: "we should delete the old rendered logic entirely. It is unusably broken"; 2026-12-09:
"Delete now". Stage a (3fece77c8) made gf the only renderer: the old (pixi ribbon) renderer is built lean
and never draws. This stage removes its drawing code. It is also perf week (cold first picture about 19 s on
A_4, target 12 s): anything of the old renderer that still compiles, uploads or builds at load is cost.

Read first: `docs/design/K1745_plan.md` (sections 1 to 3 and the stage table's row b and row c, the Risks) and
the Handoff at the end of `docs/design/K1745_a_brief.md`.

## This stage, in this order, each step its own commit that passes the checks

1. **Load first.** List, observed on a cold A_4 load of master (fresh profile), every shader program compiled
   and every texture or buffer built that gf does not use (the old renderer's programs in `shader_warmup.ts` /
   `program_registry.ts`, its meshes, its data textures), with when and how long. Remove from load and warm-up
   everything nothing visible needs (the pluck overlay, markers, backgrounds, confetti and fog stay: they
   draw). Report the cold first-picture time before and after (3 cold loads each, interleaved, perf lock).
2. **Delete the drawing code** per the plan's row b: split what gf and gameplay still read out of
   `RibbonRenderer` into a thread model, then delete ribbon_mesh, strip_pass, thread_pass, ribbon_shader,
   junction_field's GPU half, arm_strip, samp_table, the fan code, the GPU halves of explore_gaps and
   crossing_gaps, and their tests and probe hooks. Go file by file; after each deletion the suite is green
   and gf's frame is unchanged.
3. Update `CLAUDE.md`'s Project Structure block, `docs/lore_index.md` and the `.claude/rules/` files whose
   `paths:` name deleted files (delete lines, do not rewrite lore).

**Out of scope (other agents are in these files):** `src/render/gpu_field/gf_glsl.ts`, `gf_look.ts`,
`gf_halves.ts`, `tables.ts`, `gf_pack.ts`, `eval.ts` (so the `gfh` off path inside the shaders stays for a
later stage); the pluck overlay's port off `gap_mask` / `paint_glsl` / `fabric_sdf` (row c). If a deletion
needs a line in those files, leave the old export in place and list it.

**Checks, at each commit:** `npx tsc --noEmit` and the touched tests; **at the end, under the perf lock:**
`npm test` and `npm run build` green; `test/physics/byte_identity.test.ts` untouched and green; gf frames at
rest 0 px against master with a master-vs-master control on A_4 (`?4.FGH1HtvQeDjm6e4BII`), L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w`), D_1 (`?1&tlk=border`), the daily (`?daily=1`), plus knot mode, explore, fire
and minotaur links (`.claude/probes/K1745/a/cap_a.mjs` and stage a's link list); a pluck and a finished maze
(confetti, win banner) look as on master; drag pass time within 3% (`.claude/probes/K1771/t71.ps1`, default
links); the cold table of step 1; bundle size before and after; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1745-b C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1745-b origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1745/b/`. Ports 5960 to 5964.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check). `npm test` and every
timing need it; `tsc`, single test files and look captures do not.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log or trace
whole. Read code ONLY through the shell (`Select-String`, ranges of `Get-Content`); the Read tool only just
before an Edit, and for images. Prefer deleting whole files and fixing imports over editing inside big files.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; `rp=` and `gfh=` no longer exist; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP
at every milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add
-f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only (reference searches, import fixes).

## Stop rule

Stop when the three steps are done with every check run, or after 2 h of wall clock, whichever first; keep
the last 40 minutes for the end checks on whatever is committed by then (a clean partial deletion that passes
is landable; say exactly what remains). A compaction is not a stop: re-read this brief and `git log`. On
stopping: commit, append `## Handoff` here, commit, and report in under 45 lines: verdict first (landable, yes
or no, which commit), step 1's list and cold table, files deleted and lines removed, what remains, each
check, pins moved; then `Ledger items` and the handle fields.

## Handoff

(K1745 b agent, claude session 09c7a672-a414-402a-97da-b3176839a2e5, 2026-12-10 06:02-07:50.)

**Verdict:** landable as a clean PARTIAL deletion, at 75c90e4f6 (src and tests; the later commits add probe tools and this handoff). Step 2 is not finished: see "What remains". Do not land 8ca0f0f67 or 747a9fe52 alone: their `npm run typecheck` fails (TS6192, the unused fabric_sdf import in k320_slim.test.ts; the step checks ran the root `tsc --noEmit`, not tsconfig.tests.json). 75c90e4f6 fixes it.

**Commits** (branch `k1745-b`, worktree `.claude/worktrees/k1745-b`, on e7d43c614):
- f1d3529a4 step 1: nothing of the old drawing code at load. ArmStripSystem and G3DataSystem are off the load,
  and `gfRibbonOnlyProgram` (gf_status.ts) is `/^(section-rgb|junction-field|arm-strip)(-|$)/`. Gone from a cold
  A_4 load on master: the arm-strip link (0.85 s), the G3 tables (4 texImage2D, 352 KB), the 1024x34 arm_strip RT,
  5 strip textures (272 KB), 55 strip-table uploads (440 KB), 201 float_rows uploads (4.3 MB), ~106 paint uploads
  (~440 KB). Cold table (`out/cold1.log`, pass1 s): master 21.18 / 19.55 / 18.72 (mean 19.82), step 1
  19.00 / 17.80 / 17.90 (18.23).
- 8ca0f0f67 step 2a: deleted `ribbon/strip_pass.ts` (148 lines), `ribbon/ribbon_shader.ts` (445), RibbonMesh
  (ribbon_mesh.ts 1405 -> ~322 lines, TriFanMesh only) and three tests (ribbon_inner, ribbon_lean, ribbon_round).
  The tuck moved into ribbon_renderer.ts, reextrude writes the G3 radii, and bindFieldGap / bindPluckGap replace
  bindGap. 19 files, +80 / -3028.
- 747a9fe52 step 3: CLAUDE.md's Project Structure (two lines). No rules `paths:` or lore_index row named a deleted file.
- 75c90e4f6: k320_slim.test.ts's unused fabric_sdf import (the typecheck fix above).
- e9394db69, 99911146a and the handoff commit: probe tools only.

Pins moved (step 2a): program_registry.test, k320_slim, paint_explore, paint_ring_lap, lean_mode, samp_table
(stub), gf_status.test (step 1). byte_identity.test.ts is untouched; no golden re-frozen.

**End checks** (all run, under the perf lock; tools in `.claude/probes/K1745/b/`, outputs untracked in its `out/`)
- `npm test` at 75c90e4f6: exit 0, 262 files passed / 2 skipped, 3324 tests passed / 9 skipped. `npm run build`
  exit 0. byte_identity.test.ts: 0 diff lines against master, green. No golden re-frozen.
- gf at rest against master, frozen same-state shots (cap_b: PRELOAD, freeze at SIMT 40, `__knotPinClocks(100)`,
  one recorded walk replayed), views pre / on / nogold: **0 px** (plain, and start-dot masked where it applies) on
  A_4, L, D_1, the daily, knot, explore and minotaur. Master-vs-master control 0 px on every one of those (daily
  and minotaur nogold controls missing: hold1's streams were killed for time).
- Fire: unpinned, the burn FX moves every shot (control a vs a2: 5,488 / 256,394 / 148,466 px). With the burn FX
  pinned (probes.md K550; cap_b FXPIN=1): pre 0 px, nogold 0 px, on 88,022 px, all in the drifting ash/ember dots
  of the lower half (tiles rise with y; a native-resolution crop shows the threads identical). Pinned
  master-vs-master control: NOT RUN. The perf lock was busy until the cap (K1456 S19, then S21 from 07:45:57; ctl_fire.ps1 gave up after 8 min). So the fire "on" view is 0 px on the threads by inspection only; the dots are inferred to be an unpinned particle clock. To close it: build master into `$env:TEMP\k1745b-bld` (`pwsh scripts/preview.ps1 -Ref e7d43c614 -Root $env:TEMP\k1745b-bld -BuildOnly`, as K1456 `s1/s1e_build.ps1` does), then run `ctl_fire.ps1` through perf_lock.ps1. It shoots a2 into `out/end_c_firepin` next to hold1b's pinned a. If a vs a2 "on" also differs only in the dots, fire passes.
- Pluck and finish (A_4, live, `pf_A_4_{a,s}_*`): the pluck's blur on the same run, the Solved banner (0:08,
  936 / 836, 89%, three stars, 12 junctions) and the confetti alike on both. Their px counts (pluck1 6,683, fin
  378k-539k) are the live animations' phases, not a same-state comparison.
- Drag (t71b, worker host, warm profile, 2 ABBA rounds): dragGf 13.54 -> 13.65 ms (+0.8%), dragFps 53.5 -> 53.6,
  restGf 7.15 -> 7.17, dragScr 9.6 -> 9.1 ms. Within 3%.
- Cold table (cold_b, a fresh profile per load, gf pass1 s): master 18.88 / 19.28 / 18.70 (mean 18.95), change
  17.05 / 18.65 / 17.94 (mean 17.88), -1.07 s.
- Bundle (dist js): master 3,091,979 B, step 1 3,089,739 B, 75c90e4f6 3,053,515 B (-38,464 B, -1.24%).

**What remains of step 2** (not done):
- The thread-model split: gf and gameplay still read RibbonRenderer itself (lean).
- The fan code, junction_field's GPU half, arm_strip and explore_gaps' GPU half are entangled with
  rebuildFillets, which also produces what gf reads (junctionCutEntries, routes, recordData). Split those
  outputs into the thread model first, then delete the fans.
- samp_table and crossing_gaps' GPU half wait on the pluck overlay's port off gap_mask / paint_glsl / fabric_sdf
  (out of scope here): bindPluckGap reads the SAMP tables.
- gf_look still imports CUT_BIAS from crossing_gaps (left, per the brief).

Probe tools: `.claude/probes/K1745/b/` (cap_b.mjs/.ps1, hold1.ps1, hold1b.ps1, hold2.ps1, ctl_fire.ps1, t71b.ps1, cold_b.ps1, load_b.mjs).
