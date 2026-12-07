# K1456 S1b: halve the look program's cold compile by cutting helper copies (rp=gf)

S1 (`docs/design/K1456_S1_brief.md` Handoff; `.claude/probes/K1456/s1/notes.md` on branch `k1456-s1`)
measured that no one look function holds a third of program idx 0's cold link: lkGap stubbed saves 26 to
32 %, the inherited set 13.6 %, lkRoute 6 %, the whole look 60 to 68 %. The cost is spread: the compiler
expands shared helpers at every call site (F 528 copies, pieceD 17, lkFoot 10, lookQs 9, exAt 8, depth 6).

## This stage

Cut the number of expanded copies across the look, without changing what any pixel computes. You own the
technique. Candidates, none checked: evaluate a helper once per pixel and pass its result down (lookQs,
depth, exAt, pieceD at the same arguments); fold repeated call sites into one loop over a small table of
arguments where the compiler does not unroll it; the single-loop lkGap in S1's notes; fewer F call sites per
helper. Measure after each step with S1's tools (`b4.ps1`, `b4b.ps1`, `fnlist.mjs`) and keep what pays.

**Bar:** program idx 0 links cold in at most 50 % of master's time, side by side in one Chrome
(`ctime2.mjs`), three interleaved pairs; 0 px against master at rest on A_4, L and D_1 in the border look
and the fill look, and through one move on A_4 (pulse lit). **Warm the profile on every build before a
pixel A/B** (K1715). gf pass time at rest on A_4 level or better.

**Done:** the bar; `npm test`, `npm run build` green; no golden re-frozen (name every size or text pin
moved, with old and new value). If after 90 minutes the best measured build is above 75 % of master's time,
stop and report the per-step table: what each step saved.

A branch waiting on Levi (`k1646-s3`) edits `foldPair`, `footNear`, `foldCorner`, `arcAt` in `eval.ts` and
`gf_glsl.ts`: leave those functions' bodies alone (calling them less often is fine).

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s1` (branch `k1456-s1`; its `node_modules`
junction is in place; never `npm install`): `git fetch -q; git rebase -q origin/master` there first. Probe
tools in `.claude/probes/K1456/s1/`. Ports 5970 to 5974. No other agent edits `src/render/` now; one works
in `src/physics/`.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log, a capture or a shader source whole; view composited sheets, one image at
a time. Read code ONLY through the shell; the Read tool only on the exact file just before an Edit, and for
images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command); refuse a busy port and check the listener is your build; throwaway
Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); a cold compile needs a fresh profile
AND a cleared GPU shader cache: use the lane's tools as they are. Kill your servers and Chromes and delete
your preview build directories and profiles under `$env:TEMP` before you stop. **Never force-remove a git
worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with notes in
`.claude/probes/K1456/s1/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), the per-step table, the change (functions named), the compile times,
the pixel counts, the pins moved, what is left; then `Ledger items` and the handle fields.
