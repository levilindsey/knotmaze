# K1709 sleepers stage 2b: narrow the rest-material gate, class what stays awake

Stage 2 (`docs/design/K1709_s2_brief.md` Handoff; `.claude/probes/K1709/notes.md` on branch `k1709-s2`,
gate in 0c691b96d) fixed `?14` and the three grid survivors but left four newly awake. Its switch test
(gate on and off mid-run from the same state) showed one is the gate's doing: `?27`, open chain 87 slots
69-72 at its tip beside fused junction J152 (lattice rest 0.559 under the 0.603 floor). The other three
(`?13`, `?31&gs=6` R3 F40, `?37&gs=6` R3.5 F40) stay awake with the gate off: pump and rider states master
already has, which the changed resting shapes land in. Those belong to stage 3 (torn-pair repair), not here.

## This stage

1. Narrow the gate so it no longer wakes `?27`, without losing `?14` or the three grid survivors. Start
   from what the switch test showed (the pair at an open chain's tip beside a fused junction); you own the
   rule. Prefer a rule stated in rest material over one stated in slot counts.
2. Re-run both grids, the 83-seed census and the KINK EYES census. For EVERY case awake under the gate that
   sleeps on master, run the switch test and class it: gate-caused (still a failure) or an existing pump or
   rider state (name the chain and pair; goes to stage 3).
3. `weld_anneal.test.ts` (`?31` R3 F50 slept at 10.57 s against a 10 s guard under stage 2): say what it
   sleeps at now. Do not move the guard.

**Bar:** `?14&am=instant` sleeps by 15 s; the three grid survivors sleep; zero gate-caused awake cases by
the switch test; KINK EYES counts as on master (same tool); `npm run build` green; `npm test` green apart
from the physics goldens and, if it still fails, the anneal guard (report its number).

**The goldens.** Do NOT re-freeze them and do not weaken any test. Leave them red; redo stage 2's table
(sleep time, max and mean displacement per golden link) and its two sheets (`gshots.ps1`, `gsheet.ps1`),
and add for `USER_RECT_LINK` an x3 crop pair chosen by eye at a place where the layout visibly differs.
The coordinator shows Levi before anything lands.

Also, one paragraph, no fix: stage 2 measured master's KINK EYES at tw .64 as worst eye 0.495 with 12 eyes
under 0.8, against the rules file's published min 0.91. Say whether the tool measures something else or
the rules figure is stale (which commit moved it, if cheap to find).

If step 1 cannot hold both `?27` and the four targets, stop and report the table; MIN_PASS_SEPARATION,
DEPTH_WINDOW and the corridor pitch are not yours to move.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1709-s2` (branch `k1709-s2`; never `npm install`):
`git fetch -q; git rebase -q origin/master` there first. Probe tools in `.claude/probes/K1709/`. Ports 5980
to 5984. Another agent works in `src/render/gpu_field/` and holds the perf lock for long stretches: your
Node censuses need no lock; a browser timing does (`scripts/perf_lock.ps1`, wait inside one blocking
command).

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

Stop when the bar holds and the pictures exist, or after 2 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here,
commit, and report: verdict first (bar met, yes or no), the rule, the bar's table, the class of every awake
case, the golden table and picture paths, what is left for stage 3; then `Ledger items` and the handle
fields.
