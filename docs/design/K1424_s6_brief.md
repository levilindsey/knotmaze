# K1424 stage 6: junction 109 without the seed 7 notches (rp=gf)

Levi, 2026-12-07: "Third stage 109". Stage 5 (`docs/design/K1424_s5_brief.md` and its `## Handoff` on
branch `k1424-s4`, last commit d58cd59e5; notes `.claude/probes/K1424/s5/notes.md`, tools there and in
`.claude/probes/K1424/s4/`) built c5: the neighbour-fan cover in `lkRoute` fires only on an arm one of the
fan junction's own bands draws (`lkFanArm`) and where the label's gap window does not cover the band's
thread. c5 fixes A_4 ji109, leaves ji15 as master, and puts a notch in the gold at seed 7 ji151 (8 px) and
ji153 (6 px), which master draws whole.

## This stage

1. `git fetch -q; git rebase origin/master` first: K1456 S1 landed in c5ff00c23 and rewrote parts of
   `gf_look.ts` (`lkRoute` among them) and moved text pins. Keep master's side and re-apply c5 on it; tests
   green before going on. Never merge `k1424-s5-dbg`.
2. **Cause, observed:** rebuild the debug read on the rebased code and run it on the seed 7 walk
   (`dbg5read.py`): for each notch pixel, which band paints it, with what material, and what master painted
   there. Stage 5's guess, untested: the joining band paints its own non-gold material over gold the fan's
   own band already drew. One sentence.
3. Gate the cover on that. You own the technique. Gold never goes on a thread the route does not pass,
   never over a crossing where another thread is on top, and the cover never replaces gold with something
   else.
4. If time is left after the notches: the pale fleck (about 5 by 3 px) at ji109's top corner where the gold
   meets the over thread. Report what it is; fix it only if the fix changes no other junction.

**Checks:** master | fix at x8 for ji109, ji15, seed 7 ji151 and ji153, and every other route junction of
A_4 and of the seed 7 walk (`jdiff.py`): view each changed one and list it with a crop. Mask the page
chrome (its text antialiasing changes between shots) and take stills with `PRELOAD=1` (K1724: a cold load
draws A_4 slightly differently from a warm one, master against master). Off the route: 0 px against master
at rest on A_4, L and D_1. gf pass time at rest on A_4 level.

**Done:** ji109 reads whole (no pale wedge, no hard step, border continuous); ji15, ji151 and ji153 as
master (0 px); every changed junction listed with its crop and none worse; `npm test`, `npm run build`
green; no golden re-frozen (name each pin moved). If no gate does it, stop and report step 2's sentence and
the pictures: nothing lands.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s4` (branch `k1424-s4`; never `npm install`).
Ports 5990 to 5994. Never move gf's border strokes toward today's.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a capture or a shader source whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command); refuse a busy port and check the listener is your build; throwaway
Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`), one build per profile; start previews
one at a time. Kill your servers and Chromes and delete your preview build directories and profiles under
`$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a folder that holds a
`node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes, and after any
compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 2's sentence, the change, the sheet paths (ji109, ji15, ji151,
ji153 first), every changed junction, the pixel counts, the pins moved, what is left; then `Ledger items`
and the handle fields.
