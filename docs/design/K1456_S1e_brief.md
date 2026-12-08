# K1456 S1e: the 12 px, the missing stills, the cold link (rp=gf cold compile)

S1d (`docs/design/K1456_S1d_brief.md` Handoff on branch `k1456-s1`, last commit ebf64b8b4; notes
`.claude/probes/K1456/s1/notes.md` "S1d") left candidate c2 with pass floors level (7.90 against 8.00 ms,
both looks, four alternations), tests and build green, the A_4 move at 0 px, and one failure: A_4 fill at
rest differs from master by 12 px (max 1), a diagonal stripe inside one purple thread at (865-877, 219-239)
of 3200x1800, reproduced (master against master 0 px).

## This stage, in order

1. `git fetch -q; git rebase -q origin/master` (master gained K1709 physics changes), tests green.
2. Find which of c2's folds (v3..v9) moves the 12 px: `s1d_rep.ps1` per fold on A_4 fill at rest, under the
   perf lock. Say why in one sentence (a reordered float sum, a changed loop bound, ...). Restore exact
   arithmetic if the fold can keep it; otherwise drop the fold. No tolerance: the bar is 0 px.
3. On the build that remains: 0 px against master at rest on A_4, L and D_1 in both looks (give each link
   its own capped run; if a load runs past its cap again, find out what it was waiting for), and the A_4
   move with the pulse lit; the floor pass time A/B (two alternations suffice if level); the cold link
   (`b5.ps1`, three interleaved pairs).

**Done, landable:** 0 px on all seven comparisons, floor pass time level in both looks, cold link at most
0.85 of master's, `npm test` and `npm run build` green, no golden re-frozen, every moved pin listed.
Otherwise report the tables: nothing lands.

Leave the bodies of `foldPair`, `footNear`, `foldCorner`, `arcAt` as master has them. Another agent
(K1424 s5) edits `lkRoute` on branch `k1424-s4`.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s1` (branch `k1456-s1`; never `npm install`).
Ports 5970 to 5974. Other agents hold the perf lock for stretches: wait inside one blocking command
(`scripts/perf_lock.ps1`), never delete another owner's lock.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a capture or a shader source whole. Read code ONLY through the shell; the Read tool only on
the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); start previews one at a time. Kill your servers and Chromes and
delete your preview build directories and profiles under `$env:TEMP` before you stop. **Never force-remove
a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every
milestone and after any compaction (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), the fold and the sentence, the pixel counts, the pass and link tables,
the pins moved, what is left; then `Ledger items` and the handle fields.
