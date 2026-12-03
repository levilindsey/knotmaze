# K1649 stage 1: the pulses redraw only their own region while the knot is asleep

Performance, same pixels. rp=gf: `src/render/gpu_field/gf_app.ts` and the pass/paint code the pulses go through;
not `gf_look.ts`'s gap and border code. Read first: `docs/design/K1643_perf_plan.md`, lever 5 and section
"Re-measure, 2026-12-01"; tools in `.claude/probes/K1643s12/`, `K1643s13/`, `K1643s14/` and the exactness tool
`.claude/probes/K1650/exact.mjs`.

## Levi's pick (2026-12-02)

"let's go with the region-only redraw for pulses". The pulses keep their look and their rate.

## Known

- Asleep with no flow (L; D with fw=0), gf draws a whole pass every frame, 13-18 ms of GPU each, 420-510 ms of GPU a
  second, 0 builds. `PAINT_AMBIENT` (loop_flags.ts: the pulses, the fog's wobble) is the only flag on most of those
  frames.
- Not established: what each ambient input changes on screen (the pulses' extent, the fog's wobble, the home fade)
  and whether gf's target can be kept between frames.

## This stage

1. Establish from the code and a capture which pixels each ambient input can change in a frame, and which other
   flags force a whole pass.
2. Build: on a frame whose only reason to draw is the pulses, redraw only the region they change over the kept
   target (scissor, or an overlay; you own the technique). Any other input (fog wobble, home fade, reveal, a move,
   a resize, a build) still gets what it needs: a missed input that freezes a changing look is the failure to
   guard against, with a test or a counter for each.
3. **Done:** 0 px against master at fixed pulse clocks on L, D (fw=0 and default) and A, at several clock values
   and with a pulse mid-travel (`exact.mjs` or its recipe; same-build pair 0 px first); L asleep at rest under the
   perf lock: GPU ms a second down (target under 100), fps not lower, master-master control; the fog's wobble and
   the home fade shown still moving (frame pairs that differ); `npm test`, `npm run build` green. Exact but short
   of the target: land-ready all the same; report the number and what remains.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the changed
places with counts, the page's path, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1649-s1` (`git worktree add -b k1649-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1649/s1/`. Other agents run now in `src/render/gpu_field/gf_look.ts` (K1604 s17) and elsewhere under `src/render/gpu_field/`: stay in your files and say which you changed. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5860 to 5864; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**The disk is nearly full (about 6 GB free): capture only the mazes listed, keep one before and one after set,
and delete your own preview build directories under `$env:TEMP` when done.**
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1649/s1/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move gf's border strokes
toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

2026-12-02 12:20, claude session agent a618a5da7480dad9b (coordinator session 01SUPGULDxvE5gKXozfaFaFG). Done
holds, the target included; ready to land. Branch `k1649-s1` on d2f8e1513, worktree
`.claude/worktrees/k1649-s1`; code in c27326ea3, probe tools and notes after it. Record:
`.claude/probes/K1649/s1/notes.md`.

- **Cause.** gf_app's frame() set `dirty` on every frame with live pulses, so a sleeping knot drew gf's whole
  fullscreen pass (13 ms GPU on L) each frame only to move the pulse clocks, which reach the pass through two
  uniforms read only where an arm's dyn flag is set.
- **Change.** A frame whose only reason to draw is the pulses, at rest (`!dirty`, no worker flights, not
  frozen, the scene built), offers the pass a clip: the world box of the samples the shown dyn table flags,
  inflated by the look's widest reach, mapped to target pixels. GfPass.draw scissors to it only when a
  signature of everything else the draw reads (target, size, map, rect, programs, an uploads counter, look,
  explore, reveal and home state, the steady uniforms) is unchanged; anything else draws whole, as before.
  Changed: `gf_pass.ts` draw, upload, setReveal, setExplore, new regionSig and fields ups/lastSig/region;
  `gf_app.ts` frame, dynSnap, dynShow, new pulseRegion and regionCheck, stats regionPasses/regionMisses, the
  api's regionCheck and pulseClip; new `gf_pulse_region.ts` (pulseSampleBox, pulseReach, pulseClip) and
  `test/render/gf_pulse_region.test.ts` (6 tests, one pins the list of uniforms draw() sets). gf_look.ts and
  every other file untouched.
- **Exact.** pexact.ps1 under the perf lock: A, D, D fw=0 and L, master d2f8e1513 vs branch at pulse clocks 100,
  100.37, 101.3, 103.71 (pulses move 273-571 px between clocks): 0 px on every case and clock; each master
  pair 0 px; branch regionCheck (kept target vs a whole draw, RGBA32UI readback) 0 at every clock, 190-268
  region passes per load.
- **Timing.** ptime.ps1, L asleep, 10 s rest window, m1 b1 m2 b2: GPU ms/s 413.5 / 31.7 / 404.9 / 32.4
  (master-master 2%); fps 55.2 on all four; gf pass GPU p50 13.1-13.4 ms master, 0.7 ms branch.
- **Still moving.** pmove.ps1 (live clocks): fog wobble on `L&xp=fog`, frames 0.63 s apart: branch 16138 px
  differ, 3934 outside the pulses' clip (master 16362). Home fade (fadeLength x1.6, 0.14 -> 0.224): branch 26320
  px differ, 25453 outside the clip (master 26278), then regionCheck 0. Pulse pair without fog: branch 419 px,
  0 outside the clip (master 412).
- **Tests.** `npm test` (260 files, 3285 tests) and `npm run build` green on c27326ea3.
- **Left.** Nothing for this stage. The region path is measured on the desktop only; a phone check of the same
  rest numbers is K1649 s2's or later's call. Servers, Chromes, preview builds and profiles are removed; probe
  outputs (out/) stay untracked.
