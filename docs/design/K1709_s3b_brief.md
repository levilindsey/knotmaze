# K1709 sleepers stage 3b: what stage 3 left

Stage 3 landed (see `git log -3 origin/master`; `docs/design/K1709_s3_brief.md` Handoff;
`.claude/probes/K1709/notes.md` "Stage 3" and "The fourth"): crossing ownership in the collector,
`PASS_COVER_SLOTS` 8, `EMERGENT_HOLD` 12. Both grid-1 drags sleep, no golden moved. Three leftovers:

1. **`?1q2w3e.J&tw=.64&am=instant&snd=none` sleeps at 18.27 s against 5.03 before stage 3.** Observed: the
   gate is held by one particle, c89:234 (X356's over pass), moving 0.1 every substep and almost nothing
   frame to frame; slide, coupling and fairing alternate; beside it a curl row (c89:234.09 x c89:240.88)
   that the build before stage 3 never creates. Inferred, untested: that row's cover exempts the floor that
   would damp the cycle. Test it (switch off that row's cover in the awake state; measure the floor's work),
   name the mechanism, fix it there.
2. **Grid 2's torn crossings at rest went 0 to 4.** Class each: which crossing, which case, how far apart,
   caused by which of stage 3's three parts (same-state switches), and whether it shows (one x3 crop each).
   Fix what stage 3 caused.
3. `?1w&am=instant` first sleep 7.8 to 9.1 s: one paragraph on why, fix only if it is the same mechanism.

**Bar, by number:** the eyes row sleeps within 8 s; grid 2 torn back to 0 or each remaining one shown to
exist before stage 3; both stage 3 drags still sleep; nothing newly awake on grid 1, grid 2 or the 83-seed
census; KINK EYES counts as master; `weld_anneal.test.ts` green, guard unmoved; `npm test`, `npm run build`
green with every golden bit-identical. If a golden must move, leave it red and produce stage 2b's table
and sheets: the coordinator shows Levi first. MIN_PASS_SEPARATION, DEPTH_WINDOW and the corridor pitch are
not yours to move; do not tune a constant until a case passes.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1709-s3`: make a new branch there from master,
`git fetch -q; git switch -c k1709-s3b origin/master` (stage 3 is in master as one squashed commit; never
`npm install`). Probe tools in `.claude/probes/K1709/`. Ports 5980 to 5984. Other agents work in
`src/render/gpu_field/` and hold the perf lock for long stretches: Node censuses need no lock; a browser
timing does (`scripts/perf_lock.ps1`, wait inside one blocking command). Start previews one at a time.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log or a capture whole; view composited sheets, one image at a time. Read code ONLY through the
shell; the Read tool only on the exact file just before an Edit, and for images.

Throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); real-time Chrome only (never
`--virtual-time-budget`); refuse a busy port; kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the bar holds, or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (bar met, yes or no), each leftover's mechanism (observed apart from inferred), the change,
the bar's table, picture paths, what is left; then `Ledger items` and the handle fields.

## Handoff

Stage 3b, 2026-12-07, branch `k1709-s3b` in worktree `.claude/worktrees/k1709-s3`; the whole record is in
`.claude/probes/K1709/notes.md` (section "Stage 3b"). Verdict: the bar holds (Node measures; the crops are on the
real page).

- **The change** (`src/physics/forces.ts`, `particle_system.ts`): contactPass carries each pass's clamp lag (6 per
  crossing), and a segment is at a pass within CONTACT_OWN_CTRL plus that lag (atPass); a registered KINK's own
  emergent row (one end at each pass, within that reach) gets no EMERGENT_HOLD (`ownedByCrossing`).
- **Leftover 1** (eyes row, 18.27 s): kink X356's under pass lagged 3.05, so its own row (3.5 ctrl off) read as
  foreign and held its cover; the floor between the kink's own arms stayed off. Now 5.033 s.
- **Leftover 2** (grid 2 torn 5 now: ?41 F30 X4; ?47 F40 X4 X8 X9; ?47 F50 X18): none is held by a stage 3 part
  (master's rules from each rest keep the same tears), and each is reached on master at a nearby gesture (X18 at
  R3.8 F54 with the same rest to two decimals). All five show at x3 (`out/s3b/crops/`).
- **Leftover 3** (`?1w` 7.8 -> 9.1): the ownership rule alone; it now covers chain 53's end lying across c40 within
  0.8 of X171's contact, which master dropped. A different mechanism from leftover 1: not fixed.

Open: L_1w (above) and L_2gozcj (21.3 -> 22.7 s, unexamined) sleep later than master; the torn class at clamp lag
(grid 1 9, grid 2 5; master 13 and 0) is master's, reached by other paths; atPass and ownedByCrossing take a cyclic
ctrl distance on open chains too (stage 3's rule, not exercised by any case seen).
