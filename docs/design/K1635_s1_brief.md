# K1635 stage 1: the soft fade's two leftover faults (rp=gf)

Read first: `K1604_s16_brief.md` with its handoff (the taper flag `mc`, the approved places) and the lore
entry THE TAPER FLAG in `.claude/rules/render-gpu-field.md`.

## Levi

He chose the gradual fade (2026-11-28: "In all cases, the right column seems better"). Two faults of it were
seen in real captures and are his named kind (borders at junctions and crossings): (a) a border fades out and
then returns solid a little further on; (b) a grey dashed hairline is left where a wedge was. Binding looks:
never remove a thread's border; never trade a hook for a point; the under pass keeps its width and heading;
tight turns keep today's ball; the old renderer is not a bar.

## Known

Seen on the Nov 28 build (k1604-s11 worktree, `.claude/probes/K1604/s11/out/pages/diff_1.png`,
`newfail_1.png`, untracked): (a) A_4 x106, A_3 x298, A_4 x61, A_3 x348; (b) A_6 x42, A_5 x17, x286. The mazes
moved on 2026-11-29 (K1636, K1626) and K1632 (f8699df0d) lengthened key windows at crossings beside arm
ends, so some may be gone: `pwsh scripts/preview.ps1 -Port <p> -Ref a547b40e0^` serves the old mazes.

## This stage

1. A numeric finder for each fault on real captures (say what it counts; the existing checker does not see
   grey feathers): (a) along one border, ink that drops below half and returns to full within 1.5 thread
   widths with no crossing gap there; (b) isolated ink of 1 to 2 px width, grey, longer than 4 px, off every
   border. Count on today's master: A_3, A_4, A_5, A_6. Check ten of each by eye.
2. The cause at the three clearest of each, observed (switch terms off or dump the field).
3. Fix in `src/render/gpu_field/`. You own the technique; a general rule only. No `discard` inside a
   value-returning GLSL function; the bake stays split. If a fault has under three real places in all, say so
   and leave it.
4. **Done:** each finder's count down by at least half per maze, none worse; stage 16's approved places keep
   their pixels (0 px over 6 levels within 60 px, where they still exist) and 0 px against master away from
   the found places (floor first: master against master); `gwMs` p50 and builds per 30 s on A_4 within 3% of
   master; `npm test`, `npm run build` green; pages viewed by you, `master | stage 1`, x3 and x8: one page
   for Levi of at most 4 rows (the clearest of each fault, plus any place that got worse), further pages for
   the rest, a one-line reading each.
## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1`,
branch `k1635-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1635/`. Other agents are
working tonight: K1637 in `src/core/`, a Muse run in `src/physics/`, a capture-only agent. Hands off their areas. Read code through the shell in line ranges and write long
outputs to files (print only the lines you need); the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; expect to wait inside the call; never delete another owner's), ports 5780 to 5784;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); leave any Chrome or server that is not yours alone; kill yours before
you stop. Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f`
for probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch
the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and give the Done report:
verdict first (ready to land, yes or no), cause, rule, tables, absolute page paths with a one-line reading
each, numbers, tests, what is left, a `Ledger items` list and the handle fields.
