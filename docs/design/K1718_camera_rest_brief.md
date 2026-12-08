# K1718: the fit camera rests exactly on its target; capture tools pin the camera

K1715's diagnosis (`docs/design/K1715_diag_brief.md` Handoff on branch `k1715-diag`, commit 35a1a2654; tools
and notes in `.claude/probes/K1715/` there: `shots.mjs`, `run.ps1`, `cmp.mjs`, `camdebug.patch`): a cold
rp=gf load of A_4 differs from a warm one by 2,458 px because the fit camera stops 2e-4 CSS px from where a
warm load's stops. `updateCamera` recomputes its target every 3rd frame and snaps against that stored
target; `converged()` tests a fresh one and stops the loop, so the camera can stop partway through its ease
and never run again.

## This stage

1. `src/app/camera.ts`: when `converged()` passes and the fresh target differs from the current position,
   put the stored target and the current position on the fresh target and `applyView()`, so a resting
   camera sits on the target exactly whatever its ease history. No extra frames at rest. You own the exact
   form; keep K6-2's intent ("Snapped, both land on the target exactly").
2. Check with K1715's tools (cherry-pick them from `k1715-diag`): cold against warm on A_4
   (`?4.FGH1HtvQeDjm6e4BII&rp=gf&xp=off&am=instant&gfh=1`) 0 px without the resize, two rounds;
   `__knotView()` x, y, s bit-equal. Warm against master warm on A_4, L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf`)
   and default `?4`: 0 px. A unit test in `test/` if the rule can be reached without a browser.
3. Capture tools: in `.claude/probes/K1139/lighton/stills.mjs`, K1482's `cap.mjs` and K1544's `repro.mjs`
   (find them; skip any that is not tracked), refuse to compare two loads whose `__knotView()` x/y/s are not
   bit-equal, and say so in the output. One line in `.claude/rules/probes.md` naming the rule and K1715.

**Done:** step 2's numbers; `npm test`, `npm run build` green; no golden re-frozen. If the fix moves any
pixel against master on a warm load, stop and report where.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1718-cam C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1718-cam origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1718/`. Ports 5985 to 5989. Other agents work in `src/render/gpu_field/` and
`src/physics/` and hold the perf lock for long stretches (cold compiles): every pixel-exact capture and
timing under the lock (`scripts/perf_lock.ps1`; never delete another owner's lock; wait inside one blocking
command and read while you wait).

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole. Read code ONLY through the shell; the Read tool only
on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or
recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with notes in `.claude/probes/K1718/notes.md` (`git add -f` for
probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), the change, step 2's numbers, the tools changed, what is left; then
`Ledger items` and the handle fields.

## Handoff

Claude agent, 2026-12-07 08:18-09:10, branch `k1718-cam` (worktree `.claude/worktrees/k1718-cam`).
**Done holds; landable.**
- Step 1: `src/app/camera.ts` `converged()` (fit mode): when the poll passes and the camera or the stored
  target is not bit-equal to the fresh target, `computeFitTarget()` (target and `fitRight`), the camera
  takes it and `applyView()`. Same boolean returned, so no extra frame; at rest nothing is written.
  `test/app/camera_rest.test.ts` (Node, fake scene, the frame loop's poll order): 3 tests; master's
  camera.ts fails 2.
- Step 2 (`.claude/probes/K1718/shots.mjs`, `run.ps1`, `pair.mjs`; numbers in `.claude/probes/K1718/notes.md`):
  A_4 cold vs warm 0 px in both rounds, `__knotView()` x/y/s bit-equal (x 412.3274541525571, the warm
  value); master cold vs warm still 2,458 px. Branch warm vs master warm: A_4, L and `?4` 0 px, views
  bit-equal. `npm test` (3318 passed) and `npm run build` green; no golden touched.
- Step 3: `.claude/probes/view_gate.mjs`; K1139 `lighton/stills.mjs`, K1482 `cap.mjs`, K1544 `repro.mjs`
  + `analyze.py` (and K1718 `pair.mjs`) print REFUSED instead of pixel numbers across two views; one
  VIEW GATE line in `.claude/rules/probes.md`.
- Left: landing (squash or cherry-pick onto master; the branch carries K1715's probe tools copied from
  `k1715-diag` 35a1a2654, identical files). Not checked: the resize case (`RESIZE=1`, outside the brief),
  follow-camera mode (the change is fit-only), phone.
