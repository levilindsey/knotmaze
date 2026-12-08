# K1456 S1d: finish candidate c2 (rp=gf cold compile)

S1c (`docs/design/K1456_S1c_brief.md` Handoff on branch `k1456-s1`, last commit d5d7b05bc; notes
`.claude/probes/K1456/s1/notes.md` "## S1c") stopped at its cap with candidate c2 (`d0ce66822`: v9 with
folds v1 and v2 reverted): border pass level (7.85 against 7.95 ms), cold link 0.768 of master's, fill pass
undecided (7.85 on one load, 10.10 on another), 5 lkGap text pins red, the pixel checks not run.

## This stage, in order

1. Move the 5 red pins (`gf_corner_self` 2, `gf_gap` 1, `gf_inherit` 2) back to master's lines for the
   reverted text; `npm test`, `npm run build`.
2. Under the perf lock: at least four interleaved master / c2 alternations at rest on A_4 in both looks,
   c2 not always first. Report each load's floor pass time. If a load sits high (no pass under 10 ms),
   say on which build and in which position it happens: a high load that visits master too is the load's,
   not the shader's.
3. 0 px against master at rest on A_4, L and D_1 in both looks, and through one move on A_4 with the pulse
   lit (`stills_tlk.mjs`, `mv.mjs`; warm profiles, bit-equal `__knotView()`).

**Done, landable:** floor pass time level in both looks (within the spread step 2 measured), 0 px on all
seven comparisons, cold link at most 0.85 of master's (S1c's 0.768 stands unless the build changed),
`npm test` and `npm run build` green, no golden re-frozen, every moved pin listed. Otherwise report the
tables: nothing lands.

Leave the bodies of `foldPair`, `footNear`, `foldCorner`, `arcAt` as master has them (K1646 s3 landed in
93a24245f: rebase first and keep master's side there). Another agent (K1424 s4) edits `lkRoute`.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s1` (branch `k1456-s1`; never `npm install`):
`git fetch -q; git rebase -q origin/master` first. Ports 5970 to 5974. Other agents hold the perf lock for
stretches: wait inside one blocking command (`scripts/perf_lock.ps1`), never delete another owner's lock.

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
verdict first (landable, yes or no), step 2's table, the pixel counts, the pins moved, what is left; then
`Ledger items` and the handle fields.

## Handoff (2026-12-07, 13:01; claude agent of the coordinating session, worktree k1456-s1)

Verdict: **not landable.** c2 (branch k1456-s1 at the commit after this handoff, rebased on 6a91b0eed) is not
pixel-equal to master at rest: A_4 fill differs by 12 px (max 1 per channel, a stripe inside one thread at
(865-877, 219-239) of 3200x1800), reproduced in a second run that also shot master twice (0 px between those).
Step 1 done (pins back, npm test and build green, no golden moved). Step 2: floors level, c2 7.90 ms against master
8.00 ms in all four alternations, both looks, spread 0.00. Step 3: A_4 move with the pulse lit 0 px (8 pairs), L fill
0 px, A_4 border 0 px on the repeat (4 px once, not reproduced); L border and D_1 both looks were never shot (two
loads hit the 10 min cap). Cold link not re-measured for the rebased build. Full tables:
`.claude/probes/K1456/s1/notes.md` (## S1d).
Left: find which of c2's folds moves the 12 px (bisect v3-v9 on A_4 fill at rest with s1d_rep.ps1, ~6 min a step
under the lock), fix or drop that fold; shoot L border and D_1 (give each link its own capped run); re-measure the
cold link (b5.ps1 -Step c2d -Base m0d); rebase on origin/master (now 9d782b08b, K1709 s3 physics in) before any land.
