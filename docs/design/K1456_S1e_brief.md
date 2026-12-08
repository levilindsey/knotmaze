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

## Handoff (S1e, 2026-12-07 13:01-14:50)

**Landable: no.** Everything holds except the cold link, which measured 0.853 of master over six pairs today
against the 0.85 bar. The same day's control, S1c's own pair (c2 vs m0, 0.768 in S1c), read 0.855, so the
ratio moved 0.09 between days with the sources unchanged, and the bar sits inside that drift.

**The fold and the sentence.** No fold moves the 12 px (bisect bis1: m vs c2, c2-v9, c2-v9-v8 0 px; minus v5..v7
1 px; master against master 12 px, the same stripe). The sentence: they follow the load, not the build. A shot
whose first gf pass came after a cold compile (stamp settle lag 18-30 s) draws the stripe (865-877, 219-239) one
way, and a shot whose program loaded warm (lag 1.0 s) draws it the other way, master against master included. The physics hash is the same
either way. No source change: c2 (f570f2a76's src) stays the candidate. The probe fix is that `stills_tlk.mjs`
and `mv.mjs` take `PRELOAD=1`, which loads to the first gf pass and then loads again, so every shot takes the
warm path.

**Pixels, m vs c2 (PRELOAD=1, view gate passed, hash same):** A_4 fill 0, A_4 border 0, L fill 0, L border 0,
D_1 fill 0, D_1 border 0 at rest; A_4 move (e197, pulse lit: 883-7647 px between clocks) 0 on all eight pairs
(fill, border x t 100, 100.25, 100.5, 100.78). Control m vs m (A_4 fill) 0.

**Pass time floors** (90 passes, mode of 0.05 ms bins), r1 / r2: border c2 7.90 / 7.90, m 8.00 / 8.00; fill
c2 10.85 / 7.90, m 10.90 / 8.00. r1 fill is raised for both builds. Level in both looks.

**Cold link** (b5.ps1, idx 0, three pairs linked at once, mean ms):
| run | master | c2 | ratio |
|---|---|---|---|
| r1 c2d vs m0d | 239691 | 207426 | 0.865 |
| r2 c2d vs m0d | 243541 | 204687 | 0.840 |
| r1 + r2 | 241616 | 206057 | **0.853** |
| control c2 vs m0, today | 223529 | 191214 | 0.855 |
| control c2 vs m0, S1c | 196206 | 150634 | 0.768 |

**Checks:** `npm test` green after the rebase onto 2a2a6e79d (265 files, 3318 tests); `npm run build` green; no
golden re-frozen; the bodies of foldPair, footNear, foldCorner and arcAt are identical to master's. **Pins moved:**
test/render/gf_ball, gf_corner_self, gf_dyn, gf_explore, gf_fx, gf_gap, gf_home_glsl (its two digests), gf_look,
gf_marker and gf_route (.test.ts). Source changed: gf_flow.ts, gf_glsl.ts and gf_look.ts. c2's v5-v7 hunks touch `lkRoute`,
which K1424 s5 also edits.

**Left:** the cold-link decision. Either re-measure on a quiet machine with the control in the same hold
(`b5.ps1 -Step c2d -Base m0d`, then `-Step c2 -Base m0`; perhaps SERIAL=1 to take the six-at-once contention
out), and land if c2d is at most 0.85, or Levi sets the bar relative to a same-hold control. Not found: what
render state a cold load leaves outside the physics hash. Unrun: the cache order check (`s1e_h4.ps1`'s last
step). Evidence: `.claude/probes/K1456/s1/notes.md` (## S1e), `s1e_*.ps1`, `stripe.mjs`, `pxcells.mjs`,
`out/b5/c2d_r1.txt`, `c2d_r2.txt`, `c2_s1e.txt`, `c2_s1c.txt`, and `out/s1e/` (text logs, untracked).
