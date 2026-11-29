# K1633 (Muse run 28A): win back the frame interval K1604's inherited windows cost (rp=gf)

Claude sent this brief; it is the authority for the run (a later edit of this file on master overrides the
launch prompt). Levi approved the run on 2026-11-29.

## The fault (ledger K1633; measured in `docs/design/K1604_s13_brief.md`'s handoff)

Landing K1604's inherited windows (40a67f60f) raised the rp=gf frame interval on A_4, desktop, from 54.1 / 51.6
to 62.8 / 58.7 ms p50 (+15%), the frame time +6%, and the GPU label `gf:8/6:pk` from 0.17 to 1.06 ms. K1604's
gradual fade (75ae1a42a: the taper flag, `lkInhRz`) added about +2.4% to `gwMs` on top. The cause is not
attributed; the inference (untested) is the per-pixel inherited read on flagged arcs in `lkGap` / `lkFringe`
(`src/render/gpu_field/gf_look.ts`), baked by `gf_inherit.ts`.

## This run: a fix with numbers, not an investigation alone

1. **Baselines, same session, alternated** (`.claude/probes/K1604/s13/run13b.ps1`: `gwMs`, builds per 30 s,
   frame time, interval; A_4): `40a67f60f^` (before the windows) and today's master, two rounds each, on warmed
   profiles with all look programs linked (`srv13.ps1`, the s13 handoff says how the profiles are warmed).
2. **Attribute** the interval cost: which pass and which text (the inherited match loop, the far loop, the
   extra table fetches, the tier route's discard and second draw of flagged-arc pixels, the bake on main in
   `gfInheritFinish`). Evidence = the interval with that part switched off in a throwaway build, not reasoning.
3. **Fix it in `src/`** so the pixels do not move. You own the technique.
4. **Done test (all must hold, else land nothing):**
   - frame interval p50 on A_4 within +5% of `40a67f60f^`'s, both rounds, measured alternated in one session;
     `gwMs` p50 and builds per 30 s within 5% of today's master or better;
   - pixels: 0 px over 6 levels against today's master on A_3, A_4, A_6, same frozen states
     (`.claude/probes/K1604/s16/cap16.ps1` and its hashes; first prove the floor, master against master = 0);
   - each look program's first draw under 100 ms on a warm profile (`.claude/probes/K1604/s13/draw13.mjs`);
   - `npm test` and `npm run build` green.
5. If the bar is not reached: push no `src/` change; append the attribution table under `## Handoff (28A)` in
   this file, keep the best attempt as a patch under `.claude/probes/K1633/` (`git add -f` the patch and tools
   only), commit and push that (docs and `.claude/` only), and say what the next step would be.

Bounds: no `discard` inside a value-returning GLSL function (ANGLE, `render-gpu-field.md`); the bake stays
split (rows in the build worker, finish on main); do not change what gf draws anywhere; K1634 (a slow first
draw now and then) is not this run, note it if you see it.

## How to work

- **Read first:** this brief, `node C:\Users\lsl\Repositories\claude-config\tools\ledger.mjs show K1633 K1634
  --repo .`, the handoffs of `docs/design/K1604_s12_brief.md`, `_s13_brief.md` and `_s16_brief.md` (by
  Select-String ranges), then `.claude/rules/render-gpu-field.md` (THE TAPER FLAG, the inherited windows, the
  tiers), `render.md`, `probes.md`. Muse does not load them by itself.
- **Checkout:** your own worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\muse-k1633`, detached
  at this brief's commit, `node_modules` a junction to the main checkout's (never `npm install` or `npm ci`).
  Write nowhere else. Never plain-merge or rebase onto a branch that holds the old history
  (`git merge-base --is-ancestor d39e363fe <ref>` exits 0 = old): work only from origin/master.
- PowerShell. Read code with Select-String and 40-80 line ranges of Get-Content; never print a whole file.
  Write TypeScript and `.mjs` through Node or the editor, never through PowerShell text IO. No subagents.
- **Servers and probes:** ports 5480-5489 (never 5173). Builds through `pwsh scripts/preview.ps1 -Port <p>
  [-Ref <commit>]`, at most three alive. Before the first capture prove the listener on your port is the
  process you started and that the bundle carries the commit you built. Never `--virtual-time-budget`; headed
  real-GPU Chrome off-screen. Throwaway Chrome profiles only, never `$env:TEMP\k1482s27live-profile-20548`.
  Never touch the phone. At most 4 parallel Chrome or Node workers. Stop your servers and remove their build
  directories and profiles when you finish.
- **The perf lock** for every timing and every pixel-exact capture, only through `scripts/perf_lock.ps1`
  (`-Owner "muse-28A" -What "<what>" -Cmd "<command>"`); one sequence of at most 25 minutes per call; never
  write or remove `$env:TEMP\claude-perf.lock` yourself. Never end your turn while a lock call or a capture is
  queued or running.
- **Commits:** stage files by name (tools under `.claude/` need `git add -f`; never a probe's outputs),
  `npm test` green first, the message ends `(Muse run 28A, K1633)`, then `git fetch`, `git rebase
  origin/master`, `npm test` again if the rebase brought `src/` changes, `git push origin HEAD:master`. Never
  force. A rejected push is fetch, rebase, test, push again. After a `src/` push watch that commit's deploy
  (`gh run watch`) and fix red before anything else.
- **Ledger:** when the fix lands, `ledger.mjs done K1633 --commit <sha> --repo .` (SHA from `git rev-parse
  --short HEAD`), in the same push or the next; a leftover is `ledger.mjs add`. If nothing lands, leave K1633
  open and edit only this file's handoff.
- **Stop** when the Done test holds and is pushed, or after 3 h of wall clock (`Get-Date` at the start and at
  each milestone), whichever first; then the handoff as in step 5 and a report: the two tables (attribution;
  before | master | fixed), the pixel numbers with the floor, tests, what is left.
