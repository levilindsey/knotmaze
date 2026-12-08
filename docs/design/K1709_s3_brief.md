# K1709 sleepers stage 3: the two drags that never rest

Stage 2b landed (96d8eea97: `SHORT_CHAIN_FLOORS`, `src/physics/forces.ts`). Two grid-1 cases stay awake,
exactly as before it; no collision gate reaches them. Read `docs/design/diag_1206_sleepers.md` (its stage 3
section), `docs/design/K1709_s2b_brief.md` Handoff and `.claude/probes/K1709/notes.md` ("Sites of the two
survivors"; tools `site.ts`, `mask.ts`, `pairpick.ts`, `switch.ts`, the grid and census tools), then the
physics rules that attach when you open `src/physics/particle_system.ts`.

## The two sites

- `?31&gs=6` R3.5 F30: two torn crossings (X6 separation 0.42 lag 1.27; X20 separation 0.39 lag 0.83) plus
  riders at c0:104 and c0:105 on the long closed chain c0 (K13's shape).
- `?19&gs=6` R3.5 F40: three threads squeezed at the hard line, no torn crossing: riders at c0:54 and
  c0:58; pairs c0:28-31 x c0:55-57 and c0:32 x c1:28 sit 0.012 to 0.015 apart.

## This stage

1. Per site, observed: what pumps (which constraint pair exchanges the energy each substep), by switching
   terms off mid-run from the same state as stage 2 did. Name the mechanism before changing anything.
2. Fix the mechanism where it is, so both sleep. You own the technique; the diagnosis proposes a torn-pair
   repair for the first site. MIN_PASS_SEPARATION, DEPTH_WINDOW and the corridor pitch are not yours to
   move; do not tune a constant until a case passes.

**Bar, by number:** both cases sleep; nothing newly awake on grid 1, grid 2 or the 83-seed load census
(class any awake case with the switch test: caused by the change, or an existing state); KINK EYES counts
as master (same tool); `weld_anneal.test.ts` green with its guard unmoved; `npm run build` green; `npm test`
green apart from the physics goldens.

**The goldens.** Do NOT re-freeze them or weaken a test. If any moves, leave it red and produce stage 2b's
table (sleep time, max and mean displacement per golden link) and sheets (`shots_s2b.ps1`): the coordinator
shows Levi before anything lands. A fix that leaves every golden bit-identical is preferred where one exists.

If only one site can be fixed inside the bar, report that one as landable on its own and the other's
mechanism.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1709-s3 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1709-s3 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1709/`. Ports 5980 to 5984. Other agents work in `src/render/gpu_field/` and hold
the perf lock for long stretches: your Node censuses need no lock; a browser timing does
(`scripts/perf_lock.ps1`, wait inside one blocking command). Start previews one at a time (K1720).

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); real-time Chrome only (never
`--virtual-time-budget`); refuse a busy port; kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction, with notes in `.claude/probes/K1709/notes.md` (`git add -f` for probe tools, never
their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only.

## Stop rule

Stop when the bar holds, or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (bar met, yes or no), each site's mechanism (observed apart from inferred), the change, the
bar's table, the golden table and picture paths if any moved, what is left; then `Ledger items` and the
handle fields.
