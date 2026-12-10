# K1745 stage a: the flip (gf is the only renderer; today's never draws)

Levi, 2026-12-09, asked whether to wait for gf's cold first picture to match today's renderer before
deleting it: "Delete now--the old is worse than [showing] nothing at all. Let's say 12 seconds. Idk. We
really need to improve this." And on the `gfh=1` borders: "Fine." So the flip no longer waits on the phone
measurement (K1740) or on the cold wait; both stay open as their own work. Earlier (2026-12-08): "we
should delete the old rendered logic entirely. It is unusably broken"; the old renderer must never be
shown while gf compiles; the failure card is the last resort ("But let's really fix this to not happen?").

Read `docs/design/K1745_plan.md` first: section 0 (gf reads today's `RibbonRenderer` as its data model, so
this is a split, not a file deletion), section 2 (every place today's renderer is chosen or fallen back
to), the stage table's row "a flip", and the risks. Stage a0 (dead variants) has landed.

## This stage (the plan's row "a flip")

1. gf is the only thread path on every link: drop the `rp` choice (a link's `rp=` is ignored), imply
   `gfh=1` everywhere (delete the flag's off path where that is small; otherwise pin it on and file the
   deletion), delete the renderer toggle and its panel box.
2. Today's renderer is lean from frame 0 and never draws a frame: no hold-escape to it, `fallback()` and
   the loss guard's limit end at the card, never at today's drawing. Risk 3 of the plan: anything gf reads
   that lean mode skips before attach must still be fresh at gf's first frame; prove it with the pixel check.
3. Harden each failure cause before the card: a lost context restores and redraws; a failed link or
   compile retries once; the card (with Reload) only when those fail. Exercise each `gfx=` fault and say
   what the player sees.
4. If, after the flip, today's ribbon-only programs are never drawn, stop compiling them at load (the
   pluck overlay's and any other still-used program stays: plan risk 5). If that is not a small change,
   leave it for stage c and say so.

Out of scope: deleting the drawing code itself (stage b), the shader libraries (stage c), the cold
compile cost (K1456: another agent is editing `src/render/gpu_field/gf_glsl.ts`, `gf_halves.ts` and
`gf_look.ts`; do not touch those three files), any look change. `label/` leftovers and the field
label/band code stay as the plan says.

**Checks:** 0 px at rest between master with `&rp=gf&gfh=1` and the change with the bare link, start dot
masked (S13's `cap13.ps1` in `.claude/probes/K1456/s13/`), with a master-vs-master control, on A_4
(`?4.FGH1HtvQeDjm6e4BII`), L (`?3.FCBQ1H6L4-6NPbeg8HHN09w`), D_1 (`?1&tlk=border`) and the daily
(`?daily=1`), plus the path highlight shown on A_4; `diag_screenshot` of the daily, an ordinary maze, knot
mode, explore, fire and minotaur under the change, each viewed by you (nothing blank, nothing missing);
one long frame capture of a cold load: no blank frame after the loader's first frame, no frame of today's
renderer; cold first picture on A_4 and the daily, three fresh profiles each, master (`rp=gf&gfh=1`)
against the change, under the perf lock (no later than master by more than run-to-run spread; say the
spread); warm return likewise on one shared profile; drag gf pass time within 5%; each `gfx=` fault's
outcome; `npm test` (only while you hold the perf lock) and `npm run build` green; every pin moved named
(the codec pin and shader-text pins may move: name each; the physics goldens must NOT move: if
`byte_identity` changes, stop and report).

**Done:** all of the above hold and the bare site runs gf with no way to reach today's drawing. If time
runs out, land-ready means a state where the suite is green and the bare link works end to end; say what
is left.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1745-a C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1745-a origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1745/a/`. Ports 5980 to 5984.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at
a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never
delete another owner's lock. Build and warm outside the lock.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a
file, last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or
shader source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for
images. Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a fresh
`--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview builds and
profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at
every milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add
-f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch
the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 55 lines:
verdict first (landable, yes or no), what was deleted and what was pinned on, each fault's outcome, each
check's numbers, the screenshot paths, pins moved, what is left for stage b; then `Ledger items` and the
handle fields.
