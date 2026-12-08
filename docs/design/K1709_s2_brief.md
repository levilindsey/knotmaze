# K1709 sleepers stage 2: the same-chain collision skip (K595 rework)

Read `docs/design/diag_1206_sleepers.md` first (section 3 is this stage's design; tools
`.claude/probes/K1698/`, `.claude/probes/diag1206/sleepers/`), then the KINK EYES entry in the physics rules
that attach when you open `src/physics/particle_system.ts`.

## This stage

Police same-chain collision by rest material on top of the anneal, as section 3 describes.

**Bar, all by number:**
- `?14&am=instant` sleeps from load by 15 s of sim time.
- The three grid survivors sleep: `?31&gs=6` R3.5 F30, `?19&gs=6` R3.5 F40, `?11&gs=6` R3.5 F50.
- Nothing newly awake on either grid or on the 83-seed census (the lane's tools; say the counts before and
  after).
- The KINK EYES census holds (eyes open, counts as before).
- `npm test` green apart from the physics goldens, `npm run build` green.

**The goldens.** This change is expected to move `test/physics/byte_identity.test.ts`. Do NOT re-freeze
them and do not weaken the test: leave them red on your branch, list which snapshots moved, and produce for
Levi the numbers (max and mean particle displacement at sleep, time to sleep, per golden link) and one
settled before | after picture per golden link (`node scripts/diag_screenshot.mjs`, real time, never
`--virtual-time-budget`) at x1 and an x3 crop of the place that moved most. That picture and table are the
stage's product: the coordinator shows Levi before anything lands.

If the bar cannot be met without breaking the KINK EYES census or waking something that slept, stop and
report the table rather than tuning constants; MIN_PASS_SEPARATION, DEPTH_WINDOW and the corridor pitch are
not yours to move.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1709-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1709-s2 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1709/`. Ports 5980 to 5984. Other agents work in `src/render/gpu_field/` and hold
the perf lock for long stretches: your Node censuses need no lock (load changes timings, not results); a
browser timing does (`scripts/perf_lock.ps1`, wait inside one blocking command).

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port; kill your
servers and Chromes and delete your preview build directories under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP
at every milestone, the first within 30 minutes, and after any compaction, with notes in
`.claude/probes/K1709/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the bar holds and the pictures exist, or after 2 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here,
commit, and report: verdict first (bar met, yes or no), the change, the bar's table, the golden table and
picture paths, what is left; then `Ledger items` and the handle fields.

## Handoff

2026-12-07 08:09 (started 07:35). Stopped by the failure rule: **bar NOT met.** Branch `k1709-s2`
(worktree `.claude/worktrees/k1709-s2`), gate in 0c691b96d; numbers, attributions and pictures in
`.claude/probes/K1709/notes.md`.

- The change: a same-chain pair beyond the 2-slot skip is skipped when the lattice rest between its
  near ends, either way round, is under collisionDist / restScale (`forces.ts`, rest arrays built in
  `particle_system.ts`; an open chain's seam counts 1e6).
- Met: `?14&am=instant` sleeps at 5.0 s; the three grid survivors sleep; KINK EYES holds (kink counts
  equal; sub-0.8 eyes 12 -> 10 at tw .64, though its worst eye 0.495 -> 0.444); `npm run build` green.
- Not met: newly awake `?13&am=instant`, `?27&am=instant` (load census) and `?31&gs=6` R3 F40,
  `?37&gs=6` R3.5 F40 (grid 1). Same-state switches: only `?27` has the gate in its loop (open chain
  87's tip pair 69-72 beside fused junction J152; policing that one pair again lets it sleep); the
  other three stay awake with the gate switched off, i.e. pre-existing pump and rider states the
  changed equilibria reach by divergence.
- `npm test`: maze goldens default + fat moved (knot goldens unchanged; NOT re-frozen);
  `weld_anneal.test.ts`'s `?31` R3 F50 guard red (10.57 s against < 10 s).
- Goldens at sleep: `?7&gs=8` 5.0 / 5.0 s, max 0.27 w, mean 0.025 w; USER_RECT 6.0 / 6.43 s, max 5.2 w,
  mean 1.2 w (a different settled layout). Sheets `out/shots/{g7,gur}_sheet.png` (untracked).
- Next (coordinator's call): a narrower gate (only pairs whose rest cannot meet the floor at all, or
  only where both ends are free of fused junctions, re-checked on `?27`), or stage 3's torn-pair
  repair for the classes `?13` / `?31` R3 F40 / `?37` belong to; "nothing newly awake" is hard for
  any change that moves equilibria, since chaos reshuffles which seeds reach these pumps.
