# K1538 stage 1: a plucked thread's outline turns dull red under rp=gf

## Known (observed 2026-11-19, `.claude/probes/K1524/flip/notes.md`, last section, coordinator worktree)

Under `rp=gf`, while a pluck lives, the plucked thread's outline strokes read dull red (42, 29, 32) against
gf's near black (18, 20, 26). The pale pink blur itself matches the old renderer's. Seen in music mode's auto
plucks on link A. The cause was not looked for. It is part of gate 4 (overlays draw right under gf,
`docs/design/gf_default_gate.md`).

## This stage

1. Reproduce deterministically on today's master: a pluck on a known thread with the clocks pinned (the pluck
   overlay is `src/render/pluck_overlay.ts`, `pluck_model.ts`; a still press is a render-only tap-pluck).
   Numeric: the outline pixels' colour along the plucked thread, at rest and at two pluck phases.
2. The cause, observed (which pass tints the stroke: the pluck strip blended over gf's composite, a tint
   uniform reaching the look pass, the base collapse), by switching it off or dumping, not inferred.
3. Fix it. The bar is numeric: during a pluck the outline pixels outside the blur's own footprint keep gf's
   rest colour (max channel difference <= 2 levels), and the blur's pixels stay within 2 levels of master's.
   Where blur and outline overlap, say what the old renderer shows there and match its ordering (which is on
   top), not its stroke shapes. No `discard` inside a value-returning GLSL function; the bake stays split.
4. **Done:** the numbers of step 3 on two threads of link A and one of A_4; 0 px against master with no pluck
   alive (floor first: master against master); `npm test`, `npm run build` green; one page, viewed by you,
   `master | stage 1` at x4, three rows, a one-line reading each.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the fix in two, the numbers, the page
path with readings, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1538-s1`,
branch `k1538-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1538/`. Another agent (K1635,
the soft fade) edits `src/render/gpu_field/`: keep your diff narrow and say which functions you changed.
Read code through the shell in line ranges; the Read tool only just before an Edit, and for images. Real-time
Chrome only (never `--virtual-time-budget`); any timing under the perf lock (`scripts/perf_lock.ps1`; never
delete another owner's); ports 5820 to 5824; refuse a busy port and check the listener is your build;
throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes
before you stop. **Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a
`node_modules` junction: it empties the main checkout's packages. Stop `scripts/preview.ps1` (its `finally`
unlinks) or `.Delete()` the junction first.** Commit WIP at every milestone, the first within 30 minutes, and
after any compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`,
never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: the repro, the cause, the fix, the page. On stopping: commit WIP, append
`## Handoff (stage 1)` here, commit, and report as under Done report.
