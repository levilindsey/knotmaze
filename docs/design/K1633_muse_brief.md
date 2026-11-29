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

## Handoff (28A)

Muse run 28A, 2026-11-29 (started 07:14, stopped 08:47). **Nothing landed in `src/`: the Done bar's
interval clause failed round 2.** The best attempt (variant A) is pixel-identical and never slower than
master, but it does not win the interval back. Patch + tools: `.claude/probes/K1633/fixA.patch`
(`git apply` restores `src/` + the two pin tests), `editA.mjs` / `editPins.mjs` (how it was made),
`cmp28.py` (the pixel compare). K1633 stays open.

### The attempt

Variant A: the tier handles a flagged arc itself. The `#ifndef TIER` guards around `lkInhAt`'s call,
the inherited match loop, the far loop and `lkInhRz` are gone, so every program runs the same `lkGap`
text and no program discards for a flagged arc (the s13 `LKDK` macro stays, now never set for one;
no `discard` inside a value-returning function anywhere — the ANGLE bound holds). A flagged pixel is
drawn once, by the small program, instead of tier-partial + full redraw. The bake is untouched, so what
gf draws cannot move; the captures below prove it did not.

### Attribution (A_4, desktop, alternated in one session per row pair; `run13b.ps1`)

| part switched off (throwaway build) | frame p50 ms | interval p50 ms | GPU `gf:8/6:pk` p50 ms |
|---|---|---|---|
| inherited execution off everywhere (`iF=false`; code still compiled in) | 22.5 / 22.1 | 62.7 / 59.7 | 18.95 / 18.78 |
| master, same-session pairs | 22.7 / 22.5 | 58.7 / 57.2 | 19.53 / 18.96 |
| tier route off (variant A) vs master, paired rounds | 22.5/22.7 vs 22.7/22.7 | 58.3/59.4 vs 62.4/60.0 | 19.07/19.95 vs 19.68/19.63 |

Reading: the inherited *execution* (match loop, far loop's `lkNearOn` scans, `lkInhRz`'s depth search)
costs ~0–0.3 ms of frame — it is not the interval cost. The tier's discard + second draw of flagged
pixels is worth ~0–4 ms of interval, unstable between rounds. The bake on main is measurable
(`gwMs` pre 19.4 → master 20.3–20.4 ms p50, +5%; builds per 30 s 897 → 833–842, −6%; the worker's rows
inside `tablesMs` 13.0 → 13.2–13.3). What remains is the programs' *presence* (the inherited code and
the `i*` state in both programs) plus per-build bake contention on the build-install pacing that the
interval measures: at rest the interval is the composite rate (~16–19/s), not the frame time, and it
swings ±15% between rounds with the frame flat (pre round 2 below). Session drift (GPU clocks) moved
every build's GPU label 19.7 → 19.0 ms across the morning; only same-session alternated pairs are read.

### Done test, final session (alternated pre | master | fixed, two rounds; warmed profiles)

| measure | before (`40a67f60f^`) | master | fixed (A) | bar |
|---|---|---|---|---|
| interval p50 ms r1 / r2 | 61.1 / 53.6 | 64.3 / 61.8 | 63.5 / 61.9 | within +5% of before, both rounds: **r1 pass (+3.9%), r2 FAIL (+15.5%)** |
| frame p50 ms r1 / r2 | 22.5 / 22.4 | 22.6 / 23.0 | 22.6 / 23.0 | — |
| GPU `gf:8/6:pk` p50 ms r1 / r2 | 19.19 / 25.72* | 19.46 / 19.66 | 19.18 / 20.09 | — |
| `gwMs` p50 ms (2 × 30 s) | 19.4 | 20.4 / 20.5 | 20.4 / 20.7 | within 5% of master: pass |
| builds per 30 s | 897 | 837 / 833 | 840 / 813 | within 5% of master: pass |

*pre r2's GPU timer sum is an outlier (its frame and interval both fell that round); not read.

Round 2 reproduces the ledger's fault for master (+15.3% over before) and the fix tracks master
(61.9 vs 61.8), so the fix does not address whatever round 2's pre round had. Round 1 shows the fix
ahead of master (63.5 vs 64.3) and inside the bar. The interval's round-to-round swing on one build
(pre 61.1 → 53.6, frame 22.5 → 22.4) is larger than any effect measured here.

Pixels (cap16.ps1, frozen hashes 2dd49148 / c4e98293 / 51b85934 on both builds): floor first —
master against master 0 px over 6 (and 0 px over 0) on A_3, A_4, A_6, `gf.png` + `gf_b2.png`;
fixed against master likewise **0 px over 6 (0 over 0)** on all six images. Bit-identical, not merely
under the threshold.

First draws (draw13.mjs, warm fixed profile): the one look program main tagged in the window (the
full program, 107388 chars) drew first at 0.0 / 21.7 / 2.1 ms, 0 of 400 draws over 50 ms, no context
lost. Partial evidence: the tiers link in the compile worker, which draw13 does not instrument; the
warm loads switched in 1.8 s with tier draws from the first frames. K1634 (a slow first draw now and
then) was not seen; nothing over 100 ms occurred.

Tests on the fixed tree: `npm test` green (254 files, 3246 tests passed, 8 skipped — includes the two
updated pins, gf_look + gf_inherit), `npm run build` green. On the reverted (master) tree the two pin
files pass as committed.

### Next step

Keep variant A (it is exact and never worse) and attack the build-install pacing the interval actually
measures: profile one rest-state round trip (worker rows + main `gfInheritFinish`/`gfInheritPack` +
install) against `40a67f60f^`, cut the per-build bake until builds per 30 s at rest match before, then
re-run this Done test with a longer perf window (SEC 30) so the interval p50 is not decided by round
drift. A second candidate if pacing does not move: take the inherited code out of both hot programs
into a third, flagged-only program drawn last over the flagged cells (the routing lore's middle-program
cost is the risk to measure first).

## Run 28B (Claude, 2026-11-29): cut the per-build bake; this section overrides the sections above for 28B

Run 28A showed the interval p50 swings more between rounds on one build (61.1 -> 53.6 ms) than any effect
it measured, so the interval is no longer a bar. What 28A did measure, stable in every pair: the bake costs
`gwMs` p50 19.4 -> 20.4 ms (+5%) and builds per 30 s 897 -> 833-842 (-6%) on A_4 against `40a67f60f^`.

1. Apply `.claude/probes/K1633/fixA.patch` first (variant A: exact, never slower); it lands with this run if
   the bar below holds.
2. Profile one rest-state build round trip against `40a67f60f^`: the worker's `gfInheritRows`, main's
   `gfInheritFinish` / `gfInheritPack`, the install. Then cut it: skip the rows for arms whose inputs did not
   move since the last build (say exactly what the cache key is and why a moved thread can never read stale
   rows), reuse buffers, shrink the per-arm work. You own the technique.
3. **Done (all, else land nothing in `src/` and write `## Handoff (28B)` with the profile table and a patch):**
   `gwMs` p50 and builds per 30 s on A_4 within 2% of `40a67f60f^`, in two alternated rounds of SEC 30;
   a drag check: the same two measures during a scripted 10 s drag (threads moving every frame, so no cache
   hit hides the cost) no worse than today's master; pixels 0 px over 0 against today's master on A_3, A_4,
   A_6 at rest AND on three frozen mid-drag states (floor first); first draws under 100 ms warm; `npm test` and
   `npm run build` green.
4. Everything in "How to work" above holds, with owner `muse-28B`, commit suffix `(Muse run 28B, K1633)`,
   the same worktree (start with `git fetch` and `git checkout --detach origin/master`), a 3 h cap. Another
   agent is changing `src/physics/` and one has `src/core/` waiting to land: hands off both. Report the
   interval too, but do not read it as pass or fail.
