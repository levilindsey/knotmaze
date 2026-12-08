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

## Handoff

Stopped 2026-12-07 11:25 (started 10:17): the bar holds. Branch `k1709-s3`
(`.claude/worktrees/k1709-s3`), on 9f3b67b8b; not merged, not pushed. Full record:
`.claude/probes/K1709/notes.md`, "Stage 3".

- **Mechanisms (observed by same-state switches).** ?31 and ?19: an undiagrammed curl crossing
  (c0:105..109 at ?31, c0:54..57 at ?19) sits within the collector's 0.8 contact radius of a
  registered crossing, so it drops in and out of the emergent rows; its PassCover window goes with it
  and the floor pair beside it pumps (period-4 at ?31). Skipping that one floor pair from a settled
  awake state sleeps both. ?31 also overflows c0:106's 4 PassCover slots, so X20's own window comes and
  goes with the emergent rows' order. ?29 R3 F50 (new under the ownership rule): a curl at X33's over pass
  annihilates at a vertex every few substeps and its cover toggles.
- **Change (src).**
  - forces.ts: the collector skips a near-contact intersection only when it is a registered crossing's
    own. Each segment must be at a pass of the near crossings, and a curl (one chain, at most 6 ctrl
    apart) needs one segment at each pass of one crossing.
  - forces.ts: `PASS_COVER_SLOTS` goes from 4 to 8.
  - particle_system.ts: a vanished emergent row keeps its cover for `EMERGENT_HOLD` 12 substeps.
  - test: the capsule unit test sizes its arrays by `PASS_COVER_SLOTS`.
  - Commits 777a22a18..9684465f1; a09ef0f92 holds the tools and notes.
- **Bar.**
  - ?19 sleeps 3.00 s after release and ?31 5.73, riders 0. weld case 5.6, torn 0.
  - Grid 1: 0 of 81 awake (short8 2), torn 7 (13). Grid 2: 0 of 36 awake, torn 4 (0).
  - Load census: none newly awake.
  - KINK EYES: counts identical to master.
  - npm test green, goldens included (none moved). weld_anneal green, guard unmoved. Build green.
- **Left.**
  - (1) The eyes row t64_1q2w3e sleeps at 18.27 s against master's 5.03. Either the ownership rule or
    the hold alone keeps it awake; 8 slots alone do not.
    - The cause is a period-2 substep cycle at X356's over pass c89:234, with slide, coupling and
      fairing in alternation (0.1 per substep, invisible frame to frame).
    - Beside it is the curl row c89:234.09 x c89:240.88, which master never makes.
    - Next: switch off that one row's cover same-state and read the floor's work there (inferred
      mechanism in the notes).
  - (2) Grid 2 torn rests 0 -> 4 (unclassed).
  - (3) ?1w&am=instant first sleep 7.8 -> 9.1.
- **Landing.** The branch starts at 9f3b67b8b, after the K1493 rewrite, so it can land by
  `git cherry-pick 777a22a18^..9684465f1` (four commits, 777a22a18 included). The probe tools commit a09ef0f92 is optional.