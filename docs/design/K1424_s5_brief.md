# K1424 stage 5: junction 109 without the gold block at junction 15 (rp=gf)

Stage 4 (`docs/design/K1424_s4_brief.md` and its `## Handoff` on branch `k1424-s4`, last commit f77a42ad9;
notes and tools in `.claude/probes/K1424/s4/`) found a one-line cover in `lkRoute` (try c1, abc8f4fc4) that
fixes A_4 ji109 (the pale wedge and hard step go) but paints a gold block over the crossing beside ji15.
Three narrower gates lost one or kept the other; the cause of the difference was not found, because the
debug colours were read after the look's shading. This is the second and last stage on this fix.

## This stage

1. **Cause first, observed.** For the pixels c1 adds at ji109 and at ji15, read unshaded per-pixel facts
   (write the diagnostic colour after the shading, or compute the same terms on the CPU mirror): which band
   adds the pixel, whether it lies on that band's own route arm, whether a thread that is off the route
   crosses over it there, which junction's fan it is in. Say in one sentence what separates the ji109
   pixels from the ji15 block.
2. Gate the cover on that. You own the technique. Gold never goes on a thread the route does not pass,
   and never over a crossing where another thread is on top.

**Checks:** ji109 and ji15, master | fix at x8; the same pair at every other route junction of A_4 and of
the seed 7 walk: view each and list every junction whose picture changes, with a crop. Off the route: 0 px
against master at rest on A_4, L and D_1 (warm profiles, bit-equal `__knotView()`,
`.claude/probes/view_gate.mjs`). gf pass time at rest on A_4 level.

**Done:** ji109 reads whole (no pale wedge, no hard step, border continuous); ji15 as master; every changed
junction listed with its crop and none worse; `npm test`, `npm run build` green; no golden re-frozen (name
each pin moved). If no gate does both, stop and report step 1's sentence and the pictures: nothing lands.

Another agent (K1456 S1d) works in `gf_glsl.ts`, `gf_look.ts`, `gf_flow.ts` on branch `k1456-s1`: keep the
landed edit to `lkRoute` and what it must call. Never move gf's border strokes toward today's.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s4` (branch `k1424-s4`; never `npm install`):
`git fetch -q; git rebase -q origin/master` first. Probe tools in `.claude/probes/K1424/s4/`. Ports 5990 to
5994.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a capture or a shader source whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command); refuse a busy port and check the listener is your build; throwaway
Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); start previews one at a time. Kill your
servers and Chromes and delete your preview build directories and profiles under `$env:TEMP` before you
stop. **Never force-remove a git worktree or recursively delete a folder that holds a `node_modules`
junction.** Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add
-f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never
touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's sentence, the change, the sheet paths (ji109 and ji15 first),
every changed junction, the pixel counts, the pins moved, what is left; then `Ledger items` and the handle
fields.
