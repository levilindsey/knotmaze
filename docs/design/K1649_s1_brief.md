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
