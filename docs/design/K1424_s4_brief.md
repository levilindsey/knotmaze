# K1424 stage 4: the route band at A_4 junction 109 (rp=gf)

Levi, 2026-12-07: "Fix 109". Read `docs/design/K1424_s3_brief.md` and its Handoff, then
`.claude/probes/K1424/s3/notes.md` (tools `pxdiff.py`, `analyze.py`, `zoom.py`, `page.py` there).

## The place

Link A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf`), fill look, the route lit through junction 109. After stage 3 the
gold band shows a pale wedge and a hard gold edge at the upper right of the turn: the band's tube passes
over a neighbouring junction's fan, and the rule that keeps gold off other junctions stops it short.

## This stage

Let the band cover a neighbour's fan under the band's own width, so the band runs whole through ji109, its
border continuous round the turn, no pale wedge and no hard edge. You own the technique. The goal is the
look Levi approved for route bands (the band reads as one ribbon of even width with its border whole);
today's renderer shows where the band runs, not how its borders should be drawn (never move gf's border
strokes toward today's).

**Checks:** ji109 before | after at x8 on one sheet; the same pair at every other route junction of A_4 and
of the seed 7 walk stage 3 measured: view each, and list every junction whose picture changes, with a
crop. Gold must not appear on a junction the route does not pass. Off the route: 0 px against master at
rest on A_4, L and D_1 (warm profiles, bit-equal `__knotView()`, `.claude/probes/view_gate.mjs`). gf pass
time at rest on A_4 level.

**Done:** ji109 reads whole; every changed junction listed with its crop and none worse; `npm test`,
`npm run build` green; no golden re-frozen (name each text, digest or size pin moved). If the fix makes any
other junction worse, stop and report the pictures rather than trading one for the other.

Another agent (K1456 S1c) works in `gf_glsl.ts`, `gf_look.ts`, `gf_flow.ts` on branch `k1456-s1`,
dropping or keeping loop folds: keep your edit to `lkRoute` and what it must call, as small as it can be.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1424-s4 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s4 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1424/s4/`. Ports 5990 to 5994.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log, a capture or a shader source whole; view composited sheets, one image at
a time. Read code ONLY through the shell; the Read tool only on the exact file just before an Edit, and for
images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command); refuse a busy port and check the listener is your build; throwaway
Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`). Kill your servers and Chromes and
delete your preview build directories and profiles under `$env:TEMP` before you stop; start previews one at
a time (K1720). **Never force-remove a git worktree or recursively delete a folder that holds a
`node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes, and after any
compaction, with notes in `.claude/probes/K1424/s4/notes.md` (`git add -f` for probe tools, never their
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), the change, the sheet paths (ji109 first), every changed junction, the
pixel counts, the pins moved, what is left; then `Ledger items` and the handle fields.
