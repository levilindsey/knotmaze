
# K1762 stage 2: the corner join without its cost, and the T corner the sag limit drops

Read `docs/design/K1762_s1_brief.md` first (Levi's words and screenshot, his rules, the spots), then its Handoff
on branch `k1762-s1` (`git show k1762-s1:docs/design/K1762_s1_brief.md`): what stage 1 found, its fix, its tools
(`.claude/probes/K1762/`: `hold_d.ps1`, `hold_checks.ps1`, `cjcount.mts`, `pdiff.mjs`, `mdiff.mts`, `sheet.mjs`).
The "How to work" section there applies here unchanged, with branch `k1762-s2`, worktree
`.claude/worktrees/k1762-s2` (from origin/master, then `git cherry-pick b35cd206f 0fa5945a9` for stage 1's fix
and pins), probe tools in `.claude/probes/K1762/s2/`, ports 5990 to 5994.

Where it stands: stage 1's fix (`b35cd206f`: a corner cut by a THIRD thread now gets its join; spot 3 shows one
round border) is right to the eye and changes nothing else on five mazes, compiles no slower, tests green, but
the gf pass is 17% slower at rest and 39% mid-drag (19.2 to 22.4 ms, 17.0 to 23.6 ms; limit 5%). Cause not
known: the CPU copy counts only 20% more piece lookups inside corner joins that touch 2.7% of pixels.

## This stage

1. **Why it costs.** Build the fix with its new branch switched off by a uniform: if that build is as slow, the
   cost is how the shader compiles (say what changed in the HLSL); if not, it is the extra work. Observed.
2. **Make it cheap.** If it is the work: have `tables.ts` give each corner the one other-chain piece that cuts
   its arc (or none), so the shader tests only that piece and only at corners that have one. If it is the
   compile: restructure until the pass is level. Bar: gf pass at rest and mid-drag within 3% of master
   (`hold_d.ps1`, 7 runs per build), spot 3 still one round border, nothing else changed on A_4, L, D_1, the
   daily and seed 7, and a master-vs-master control for the pixel diff (stage 1 saw 4 stray px without one).
3. **Spot 1, the T corner** (only once 2 holds; commit 2 first so it can land alone): at a T where a thread
   ends on another (A_4: chain 54 on 62), the corner solve in `tables.ts` drops the corner when its sag passes
   0.35h (here 0.467h), so the two border sides meet in a V. Try capping the radius at the sag limit instead of
   dropping. This moves the tables pins and may change about 40 corners on A_4: produce a sheet with EVERY
   corner it changes on A_4, L and seed 7, master | new at x8, and say for each kind whether it is better,
   unchanged to the eye, or worse. Tight turns keep today's ball (K1572); never trade a hook for a point; never
   remove a border. If any kind looks worse, leave 3 out and report it with the sheet.

Other agents are editing nearby: K1456 S17 in pass A's shader text (`gf_glsl.ts`, `gf_halves.ts`), K1424 s7 in
the route cover of `gf_look.ts`, K1764 in `gf_app.ts`. Keep to the corner join and the corner tables; name every
function you touch.

**Checks:** the bars in 2 (and the sheet in 3); offline compile of the three first programs no more than 3% up;
`npm test` (only under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen. A busy
lock is a wait, never a reason to skip a check; keep the last 40 minutes for the checks.

**Done:** 2 holds with every check run (landable alone), and 3 either holds with its sheet or is reported out.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this brief
and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines: verdict first
(which commit is landable), the cause of the cost, the fix, the pass times, the sheets' paths, the corners 3
changes by kind, checks, pins; then `Ledger items` and the handle fields.
## Handoff (2026-12-10, claude session 09c7a672, K1762 s2)

**Candidate to land, checks pending: `ae63c81ff` + `46d7a8cec` on branch `k1762-s2`** (worktree `.claude/worktrees/k1762-s2`); the commits
after them on that branch are probe tools only. Step 3 (the sag cap) is on branch `k1762-s2-t3` (worktree
`.claude/worktrees/k1762-s2-t3`, code `bbf38953f`, tools after it), NOT for landing: not judged, so it stays out (no GPU capture of t, so no sheet).

### Step 1: the cost
On today's master (1b75d091b) stage 1's fix (f, c291a19bf) and the uniform-gated build (u) cost nothing measurable
on the gf pass (A_4, 2 runs per build: rest m 22.95 / f 23.14 (+0.8%) / u 23.10 ms; drag 22.59 / 22.55 / 22.62).
Stage 1's +17% / +39% (measured on 25d18a37a) does not reproduce: master's own pass rose about 24% between the two
bases, after K1745 a (3fece77c8). That attribution is inferred, not isolated. So no codegen or work cost of the join
showed in the observation; step 2 still cut the join's work.

### Step 2: the fix (ae63c81ff, pins 46d7a8cec)
`tables.ts` `cutChains()` (a cell-grid walk) gives each corner the one other-chain piece's chain that cuts its arc
(`kCut`, slack `GF_CUT_SLACK` 0.1 h); `gf_pack.ts` (corner record b+5.w: `-(1 + kCut)` beside tight's `1 + theta`);
`gf_glsl.ts` `cutJoin` and `eval.ts` `cutJoin` test only that chain's pieces (`c != cX`) instead of every
other-chain piece. Pins moved: `test/render/gf_home_glsl.test.ts` app and probe text hashes. No golden re-frozen.
Mirror: `cutc.mts` (out/cutc_all.log) finds no corner whose cut the single chain misses (bad 0).

Checks on ae63c81ff (this stage, under the perf lock):
- gf pass, A_4, 7 rounds per build (`hold.ps1 -Out t7`, `agg.mjs out\t7`): rest median m 22.99 / n 22.96 ms
  (-0.1%), drag 22.55 / 22.53 ms (-0.1%). Within 3%: PASS.
- NOT RUN: offline FXC m vs n, the 0 px captures (A_4 zoomed on spot 3, A_4, L, D_1, the daily, seed 7, with the
  m2 = m control), `npm test` and `npm run build`. `hold2.ps1` runs all of them in one hold (about 15 min),
  but it never got the lock: K1764 s1 held it from 03:06 to 03:38 and K1456 S17 from 03:38. The waiter lost the
  handover to them twice, so it was cancelled at 03:47, too late to finish before the 04:03 stop. Until those checks
  pass, the step 2 commits are NOT cleared to land.

### Step 3: the sag cap (k1762-s2-t3)
`tables.ts`: `solveGfCorners` (local `sagCapR`, the `cap1`/`near1`/`nearCap` record, the re-solve of the ball at the
capped radius `trackInto(... h + rc ...)`), the `GfCorner.cap` flag, `GF_KSAGCAP` (env `0` turns it off), and
`assembleGfTables`'s `farNotches` (a capped far corner is kept, not dropped as a non-notch far corner: that drop
lost spot 1 in the first build). Spot 1 (A_4 chain 54 ending on chain 62, sag 0.467 h) now draws r 0.629 h.
Mirror (ks0/ks1, ksag_cmp.txt): every added drawn corner is ext 1 at sag 0.350 h, r 0.30-3.7 h, each replacing a
V point (an r 0 plain corner, now ext 2, which draws only with home off); no tight flag moves; L unchanged.
No sheet: the t captures were part of the checks hold that never ran. `sheets3.ps1` (t3 worktree) makes it from
hold2's captures (the mirror cap off/on, then `sheet3.mjs`: before m | after t at x8, by kind r < 0.5 h, 0.5-1.5 h,
>= 1.5 h, plus the pixel check that every diff lies at a listed corner).

### Next
1. In this worktree, run `pwsh .claude/probes/K1762/s2/hold2.ps1`. It holds the lock about 15 min: builds m, n and
   t, FXC, the captures, npm test and build. Then run `pwsh .claude/probes/K1762/s2/eval2.ps1` and read
   `out\eval2.txt`. The bars:
   - FXC within 3%;
   - n vs m changes only spot 3 (the z capture near (354,815): one round border);
   - m2 vs m reads 0;
   - test and build exit 0.
   If all of that holds, land ae63c81ff + 46d7a8cec by cherry-pick.
2. Step 3: in k1762-s2-t3, run `pwsh .claude/probes/K1762/s2/sheets3.ps1`, view every sheet, and give a verdict
   per kind. Then run `hold3.ps1` (npm test there) to name the pins it moves.

## Handoff 2 (2026-12-10, the continuation 03:49-05:29, claude session 09c7a672)

Handoff 1's commit names are from before the rebase onto 692347c52 (ae63c81ff = 6ea5dc75c, 46d7a8cec = 0e10cba93,
step 3's bbf38953f = 03afa5396 on `k1762-s2-t3`, whose HEAD is 8d3f3764c).

**Step 2: landable, every bar green but one, which waits on the coordinator's look.** The one: A_4 at rest moves at two places besides spot 3, both from stage 1's rule (below). The set to cherry-pick, in order: stage 1's fix 2509f988e and its pins f621b8b16, step 2's code
6ea5dc75c and its pins 0e10cba93 and 0c39c68cf (gf_ball). Every other commit on `k1762-s2` is probe tools. None of the
five touches a file K1764 s1 (ee90b416b, on origin/master after 692347c52) changed.

### Step 2's checks (m = 692347c52, n = 0e10cba93; `hold2.ps1` 03:52-04:25, `eval2.ps1` -> out\eval2.txt)
- FXC, 4 compiles each (out\fxc\fxc.log): pass C bytes +0.2%, slots +0.3%, asm +0.3%, compile ms +0.6%; passes A and
  B byte-identical (their compile ms -6 to -8%, noise). PASS.
- Captures (T6 = more than 6 levels off): the zoomed A_4 (z) changes spot 3 (351,819: 312 px, max 232) and four
  places where the m2 control also moves (56,621; 493,1453; 62,625; 2949 px): the zoomed control is not 0. A_4 at
  rest (a), control 0: two places beside spot 3's capture, (654,651) 9 px, a notched corner now solid and round
  (spot 3's class), and (333,865) 2 px, a 1-2 px nub at an end tip. The mirror (out\cutc_all.log, bad 0) says both are
  stage 1's rule, which the single chain reproduces, so they came with stage 1's fix: by the letter "0 px elsewhere"
  fails there, by the look (654,651) is the fix and (333,865) needs a look. L, D_1, the daily and seed 7: 0 px;
  controls 0 on D_1, the daily and seed 7. L's m2 and t loads timed out in cap.mjs (waitForFunction), so L has no
  control and no step 3 capture.
- `npm run build`: exit 0. `npm test`: the first run failed one test (gf_ball.test.ts counts cutJoin's reads of
  corner texel 5 .w: 3 now, was 2), fixed in 0c39c68cf; the re-run (out\test2.log, inside the timing hold): exit 0, 3347 passed, 9 skipped (267 files), on 692347c52 + the five commits.
- Pins moved: gf_home_glsl's app and probe program hashes (0e10cba93), gf_ball's .w read count (0c39c68cf). No golden
  re-frozen.
- The lock: hold2 held it 33 min (03:52-04:25), over the 20-minute cap (six parallel cold-profile captures); eval2's
  waiter fired early and ran about 4 s of light load inside K1764's hold.

### The three-build rise (A_4, `drag11.ps1` via `holdT.ps1`, out\r3; `agg.mjs` + `agg3.mjs`)
o = 25d18a37a with `&rp=gf&gfh=1` (the pre-flip gf), k = 3fece77c8 (K1745 a, bare link), m = 692347c52; k1643.mjs,
settle 20 s, rest 10 s, drag 10 s, one kept profile, rounds interleaved o k m / m k o.
One hold (04:47-05:04, 16.5 min): 3 rounds per build (o k m, m k o, o k m). The second hold (rounds 4-7, with step 3's
sheets in front) never got the lock: K1456 S18 took it 2 s after the release, and the hold gave up at 05:13 (lock exit 3). So 3 runs
a build, not 7.

| gf pass ms (gpuGf), median of 3 | rest p50 | rest mean | drag p50 | drag mean |
|---|---|---|---|---|
| o 25d18a37a `rp=gf&gfh=1` | 23.37 | 22.07 | 22.58 | 22.39 |
| k 3fece77c8 (K1745 a) | 22.83 (-2.3% vs o) | 20.92 (-5.2%) | 22.56 (-0.1%) | 22.23 (-0.7%) |
| m 692347c52 | 22.91 (-2.0% vs o) | 20.59 (-6.7%) | 22.60 (+0.1%) | 22.31 (-0.4%) |

Per run (rest p50, rest mean, drag p50, drag mean): o [23.4 22.1 22.6 22.6] [23.1 21.1 22.6 22.4] [23.4 22.1 22.5 22.4];
k [23.4 21.2 22.6 22.3] [22.8 20.8 22.5 22.2] [22.8 20.9 22.6 22.2]; m [22.9 21.2 22.6 22.5] [22.9 20.5 22.5 22.3]
[22.8 20.6 22.6 22.3].

**No rise: K1745 a is not slower than the pre-flip gf** (k is 2% faster at rest, level mid-drag), so there is no cause
to find. Handoff 1's "master's own pass rose about 24% after K1745 a" was an inference across days and tools, and it
does not hold on one tool, interleaved, same day. The split agrees (agg3.mjs, medians, o / k / m): rest frames 294 /
317 / 311, passes 293 / 299 / 301, rebuilds 268 / 267 / 274, tables 18.6 / 18.1 / 17.9 ms, other GPU work 0.08-0.09 ms,
gpu ms/s 639 / 633 / 622, view "full" on all three; drag frames 258-259, passes 255, rebuilds 122-123, 6.8 fps (the
in-thread physics, 873 ms/s), gpu ms/s 149-151. No second pass, no other stage drawing, the same canvas. Note: "rest"
is not asleep for most of its 10 s (about 270 table rebuilds; asleep only at its end), on all three builds alike.
Today's origin/master is 859f3d5b8; its src differs from m only by K1764 s1 (ee90b416b), whose queue change runs only
without KHR_parallel_shader_compile ("With the extension nothing changes"), which the desktop has, so m stood in for it.

### Step 3 (k1762-s2-t3)
NOT RUN in this continuation. `sheets3.ps1` (the mirror with the cap off and on over hold2's A_4, L and S7 captures, then
a sheet per scene of every corner the cap changes, n | t at x8, by kind) was queued at the front of the second hold
(`out\r3-4.pre`, bounded at 6 min), which never got the lock; it is CPU work, so it does not run beside another
agent's timing. Step 3's code is 03afa5396 (WIP, not landable) on `k1762-s2-t3`, HEAD 8d3f3764c; the tools are
committed there (sheet3.mjs, sheets3.ps1, hold3.ps1). No verdict per kind yet: no sheet exists to judge. L has no t
capture (cap.mjs timed out), so L's sheet will hold the mirror's list only.

### Next
1. The coordinator's look at the two A_4 rest places (`.claude/probes/K1762/out/s2/a/A_4_m.png` against `A_4_n.png`,
   at (654,651) and (333,865)); if taken, cherry-pick 2509f988e f621b8b16 6ea5dc75c 0e10cba93 0c39c68cf onto
   origin/master (859f3d5b8: K1764 s1 touched none of their files, but the pick is not verified) and run `npm test`.
2. Step 3: `pwsh .claude/probes/K1762/s2/sheets3.ps1` in `k1762-s2-t3` under the perf lock (CPU, at most about 6
   min), then a verdict per kind from the sheets in its `out\sheet3\`.
3. Optional: an L capture with a control (cap.mjs's waitForFunction timed out on L's m2 and t loads).
4. The three-build check needs no more runs unless 3 a build is not enough: rounds 4-7 are `holdT.ps1 -Out r3 -From 4
   -Rounds 4 -NoWarm` (about 14 min; delete `out\r3-4.pre` first unless step 3 should ride along).
