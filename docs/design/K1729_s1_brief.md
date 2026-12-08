# K1729 stage 1: border bits that stick out into junctions (rp=gf)

Levi, 2026-12-07, on the live build a054cce in the Claude Android app (gf on, borders otherwise correct):
"I see a couple bits of borders sticking out into junctions where they shouldn't, like this one near the left
side middle". Link A_4: `https://levi.dev/knotmaze/?4.FGH1HtvQeDjm6e4BII&rp=gf`. His screenshot (891 x 2000 px,
the page starts at y 265; view it with the Read tool, do not commit it):
`C:\Users\lsl\AppData\Local\Temp\claude\C--Users-lsl-Repositories-knotmaze\09c7a672-a414-402a-97da-b3176839a2e5\scratchpad\spurs\levi_phone.png`.
Spots in screenshot pixels, the first is the one he named: (435, 1045) a black wedge pointing up-left into
the junction's pale fill; (405, 1135) the same kind just below; (460, 1410); (805, 575); perhaps (35, 1555).
Each is a short pointed piece of border that carries on past where a border should end or turn, into the
fill of a junction. The fix removes the spur only: **never remove or thin a thread's border** (Levi: "DO NOT
REMOVE THE BLACK BORDERS"), never trade a hook for a point, and never move gf's border strokes toward
today's renderer.

## This stage

1. **Find them.** Desktop Chrome at the phone's size (411 x 753, dsf 2, `&snd=none`), A_4, at rest, gf drawing
   (`__knotGf.stats.passes > 0`). The layout differs per load on the worker host, so a spur may sit elsewhere:
   match by junction (start marker at the top, flag at the right). Name each spot's junction index and crop
   it at x8. Then the census: every junction of A_4, of seed 7 (`?7.FGH1HtvQeDjm6e4BII&rp=gf`) and of L
   (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf`), list the ones with such a spur (a sheet of crops, not a metric
   that picks for you).
2. **Cause, observed:** for the named spot, which code paints the spur's pixels (a debug colour per border
   source in a throwaway build), and why it runs past the junction. One sentence. Say whether master before
   K1456 S1 (c5ff00c23's parent) and before K1701 drew it too (`scripts/preview.ps1 -Ref`).
3. **Fix it** if the cause is one rule. You own the technique. `lkRoute` and its helpers in
   `src/render/gpu_field/gf_look.ts` belong to K1424 s6 until it lands (about 20:45): no change there, and
   `git fetch; git rebase origin/master` before your first src commit and before you stop. K1456 S2 may
   restructure gf's shader programs: keep your change small and local.

**Checks:** master | fix at x8 for every spur junction and every other changed junction of the three links
(`PRELOAD=1`, page chrome masked, the view gate `.claude/probes/view_gate.mjs`, `&phw=0`); view each and list
it with a crop. gf pass time at rest on A_4 level with master.

**Done:** the named spot and the other listed spurs are gone, their borders whole and continuous, no junction
worse; `npm test`, `npm run build` green; no golden re-frozen (name each pin moved). If the cause is not one
rule, or a fix makes another junction worse, stop and report step 2's sentence and the sheets: nothing lands.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1729-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1729-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1729/`. Ports 5945 to 5949. Junction tools to reuse: `.claude/probes/K1424/s4/`
and `s5/` on branch `k1424-s4` (`jdiff.py`, the junction walk).

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a capture or a shader source whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0` (a new
profile compiles for minutes: keep one warmed profile per build); every timing and pixel-exact capture under
the perf lock (`scripts/perf_lock.ps1`; never delete another owner's lock; wait inside one blocking
command); refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`). Kill your servers and Chromes and delete your preview build
directories and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or
recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction (`git add -f` for probe tools, never their outputs). Never push,
never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 2's sentence, the change, the sheet paths (the named spot first),
every changed junction, the pixel counts, pins moved, what is left; then `Ledger items` and the handle fields.
