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
