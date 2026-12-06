# diag 1206, lane B coldload: findings (K1456, K1468, K1452)

Master c5a0d7bda, link A (`?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none`), phone viewport
(411x753 at 2.625), desktop Chrome on D3D11, a throwaway profile per cold load, port 5900, under the perf lock
but with the other lanes' Chromes and node sims running (CPU 10-65 % busy): every number here is **under
load**. Tools and records: `.claude/probes/diag1206/coldload/` (outputs in `out/`, untracked).

## Verdict

A cold load's first gf composite waits for one thing: FXC (D3DCompile, in the GPU process's thread pool)
compiling gf's LOOK program (compile worker idx 0: 116.9k chars of GLSL, 165.3k of HLSL). Cold, gf switched in
at 82.5-98.7 s in three in-app loads; the same link warm, 2.8 s. Nothing hangs and nothing is killed any more
(K1468): no context loss, one GPU process PID per load, today's renderer drew throughout, main-thread long
tasks 1.8 s in total (K1452's 110 s block is gone). The new finding: **the look form, not the corner code, is
what makes that compile long.** Linked side by side in one Chrome, gf's plain program (idx 3: the same full
corner plan without the look, 57.5k GLSL) took 25.4 s and the look program 196-226 s: twice the text, eight
times the time. FXC's time is superlinear in what it sees after inlining, and the look code calls the corner
helpers from many sites. Loop unrolling is ruled out (opaque bounds: no change). Which look function costs most is INFERRED (lkGap,
by HLSL size); its check, `b4.ps1`, is ready and did not get the perf lock.
So the lever is the look code's inlined size, not threads, timing or the worker.

## 1. The state today, re-measured

| load (cold unless named) | first draw | gf switch | record |
|---|---|---|---|
| A, kept 330 s | 6.6 s (today's renderer) | 98.7 s (idx 0 linked in 91.5 s) | out/b1/gfcold1.json |
| A, same profile again (warm) | 0.6 s | 2.8 s (idx 0 1.1 s) | out/b1/gfwarm1.json |
| A, traced | - | none by 158 s (idx 0's FXC open 9.9 s to the end) | out/b1/gfcold2.trace.json |
| A, shots at 3/30 s | 6.6 s | 82.5 s (idx 0 75.2 s) | out/b3/gfcold3.json |
| A, shots at 30/60/75 s | 6.8 s | 93.8 s (idx 0 86.4 s); asleep from 30 s | out/b5/gfcold4.json |
| A without rp=gf (today's renderer) | 15.1 s, 6.7 s | - | out/b1/oldcold1.json, out/b2/bgold.json |

- **The gating program, solo** (`ctime2.mjs`, the in-app source, a fresh profile): 75.9-194.7 s over five
  links (KHR before or after the link, alone, in a live page, beside a second cold Chrome). The in-app 75-92 s
  sits inside that spread: **ruled out** an in-app overhead and a late-KHR penalty (out/b2/*.json).
- **Side by side in one Chrome** (`b3.ps1`, seven links at once, KHR after the link; out/b3/late.json):

  | program | GLSL | link |
  |---|---|---|
  | idx 0 of 2026-12-01 (K1673 s2) | 110.9k | 167.0 s |
  | idx 0 today, two copies | 116.9k | 196.4 s, 223.5 s |
  | today, the three 24-step searches' bounds opaque | 116.9k | 218.5 s |
  | today, every constant-size bound opaque (2 variants) | 116.9k | 225.9 s, 224.6 s |
  | idx 3 today (plain gf: no look form) | 57.5k | 25.4 s |

- **After the switch** the worker links the other 11 programs one at a time (order 0, 2, 1, 3..11: look, plain,
  reveal, look+reveal, times three corner plans). idx 2 (117.7k) was still compiling 230 s after idx 0
  finished: a cold profile keeps one core in FXC for well over 10 minutes.
- **Before the first draw**: today's renderer's three prewarm programs (section-rgb 58.7k, junction-field
  37.3k, arm-strip 35.1k) finish at 6.2-15.0 s (FXC 2.9-8.0 s each, concurrent); the loader shows until then.
- **The wait on screen**: today's renderer draws from 6.6 s, the knot is asleep from about 30 s, and that picture
  holds until the switch (the 30 s and 75 s shots are the same picture; part 4).
- **Against the ledger**: K1456 s3 recorded the gating compile at 56-123 s and the switch at 74-132 s; today's
  82-99 s is inside it. idx 0 grew from 110.8k chars (2026-12-01) to 116.9k and its link from 167 s to
  196-224 s side by side (+18-34 %, one copy of the old). K1468's kill did not show in four cold loads (nor in
  its 2026-11-20 four). K1452's 110 s main-thread block is gone (largest long task 568 ms).

## 2. Causes, ranked

1. **OBSERVED: one FXC compile is the whole wait.** Trace (`trc.mjs`, `fxcsize.mjs` on gfcold2): after about
   30 s the only GPU work is idx 0's D3DCompile on one ThreadPoolForegroundWorker; no link waits on any main
   thread; gfcold1's switch came 0.2 s after the worker's link finished.
2. **OBSERVED: the look form makes it long.** One Chrome, same load: idx 3 (plain, full corner plan) 25.4 s,
   idx 0 (look over the same plan) 196-224 s (out/b3/late.json). K1456 s2's "the corner code dominates" (143 s
   whole, 18 s with layers() stubbed) measured a program whose layers() the look calls into: the corner code is
   expensive where the look inlines it. HLSL: idx 3 82.5k, idx 0 165.3k (out/an/hl3.txt): twice the size, eight
   times the time (about size cubed here; today's renderer's programs about size squared).
   INFERRED, which look code: stubbing one group at a time (`stubs.mjs`, HLSL in out/b4/hlsl.txt) shrinks the
   HLSL most for lkGap (-23.0k, 14 %), then lkRoute (-9.2k), the inheritance group (-5.5k), the rest 1-4k each;
   every look function stubbed, 122.9k. At size squared to cubed that is 26-36 % of the link for lkGap and
   45-59 % for all of them. Check (6 min under the lock; not run: other lanes held the lock from 13:13 to
   13:47): `b4.ps1` links the ten stub variants, master's idx 0 and idx 3 side by side (out/b4/stubs.json).
3. **OBSERVED: FXC's time is superlinear in HLSL size.** gfcold2, today's renderer's programs: 33k HLSL 1.9 s,
   46k 8.0 s, 53k 12.1 s, 91k 18.3 s, 100k 18.1 s; gf idx 0, 166k: 76-195 s solo.
4. **OBSERVED: the size is inlining.** FXC inlines every call: main's inlined body is 177.8k chars from 86
   functions (`expand.mjs`, out/an/expand0.txt): the texel-fetch macro F 522 times (15.9 %), pieceD 17x,
   depth 6x (1.3k each), ss 80x, exAt 8x, lookQs and lkFoot 9x, inSector 11x, lkCut 6x.
5. **OBSERVED (ledger, K1482 s29/s30 live loads): the program cache is per source.** Every deploy that changes
   gf_look.ts or gf_glsl.ts makes every returning visitor pay the cold wait again (33.9 s when only the look
   text changed, 115-117 s when gf_glsl changed).
6. **OBSERVED: growth.** Six days of look work added 6k chars and 18-34 % to the link (part 1).
7. **Machine load moves the number 2.5x** (76-195 s solo for one source); a quiet desktop measured about 50 s
   (K1673). INFERRED: the Pixel never runs FXC (Android has no D3D); its cold compile is unmeasured.

Ruled out: loop unrolling (every constant bound made opaque: 218-226 s against 196-224 s; mkvar.mjs, b3); a GPU
hang or watchdog kill (K1468); main-thread blocks (K1452); the in-app link being slower than a solo one; the
worker's late KHR_parallel_shader_compile; starting the worker at navigation (K1456 s3: no measurable gain;
here at most the 6.6 s before today's first draw).

## 3. The plan

The brief's four options against these records: `KHR_parallel_shader_compile` is already on (the worker links
with it, no main thread waits), and it cannot shorten one FXC compile. Staged compile behind the old renderer
and a first frame from the old renderer are what master does (today's renderer draws from 6.6 s until gf's
program links). Left: smaller programs, in what FXC sees, and linking the rest of the set sooner.

| stage | change | bar | expected win | risk | who |
|---|---|---|---|---|---|
| S1 (first) | run `b4.ps1` (6 min) to confirm the dominant look group (inferred lkGap), then that group restructured so each corner helper it needs has one call site (a loop over the call's cases with opaque bounds, results kept in locals), no math changes | idx 0's link at most 50 % of master's, side by side in one Chrome (`ctime2.mjs` LATE=1, two copies each); 0 px on links A, L and D (K1544 recipe) | lkGap alone, inferred: the first composite at about 55-75 s instead of 82-99 s | low: same arithmetic; 1-level differences if FXC orders it differently | agent (Opus) |
| S2 | the rest of the look code the same way (pieceD 17x, depth 6x, exAt 8x, lookQs and lkFoot 9x), F's 522 texel fetches through fewer shared fetches | idx 0's HLSL under 110k chars (from 165.3k), its link at most 30 % of master's side by side; 0 px on A, L, D | first composite about 30-45 s (110k HLSL against 165k, at size squared to cubed: 30-44 % of the link) | as S1, plus phone frame time from dynamic indexing (PowerVR): measure on the phone | agent (Opus) |
| S3 | link the 11 programs after the switch two or three at a time instead of one | a cold profile has all 12 linked by 4 min (today: over 10 min) | reveals and look+reveal ready minutes sooner; no change to the first composite | more cores busy during early play | Muse |
| S4 | keep the program text stable across look tuning: tunable constants as uniforms | a look-constant change leaves the next load warm (gf in under 4 s on a kept profile) | returning visitors skip the 1.5 min cold wait after most deploys | constants no longer folded: run time, 1-level differences | agent |

Not recommended: starting the compile at navigation (K1456 s3, no gain; at most 6.6 s), a second compile
worker (K1456 s3, slower; and b3 shows parallel FXC links slow each other 2-3x), splitting layers()' corner
code into its own program (idx 3 holds all of it and links in 25 s: the corner code alone is not the cost).

Single stage to run first: **S1**. Phone note: none of this was measured on the Pixel (no FXC there; its GL
driver's cold compile is a separate number, for the phone sitting, not this lane).

## 4. Questions for Levi (looks only)

**Q1. What a first visit shows while gf compiles.** On a cold profile (a first visit, and every returning
visit after a deploy that changes gf's shader text), link A shows today's renderer, left, from 6.6 s until gf
takes over at 82-99 s, then gf's look, right. The knot is asleep from about 30 s, so the left picture holds
still for about a minute. S1/S2 shorten the wait; they do not change either picture.
- x3: `out/b3/q1_x3.png` (30 s | gf), `out/b5/q1_x3.png` (75 s | gf)
- x8: `out/b3/q1_x8.png`, `out/b5/q1_x8.png`
(paths under `.claude/probes/diag1206/coldload/` in the diag-coldload worktree)

Options: **keep** (today's renderer covers the wait; S1-S2 make it shorter), or name what the wait should show
instead. A third candidate, gf's plain form first (idx 3, about an eighth of the look's compile), would need its
own picture (`__knotGfOpts.look = false`) before it can be a question (ledger idea below).

## 5. Ledger items

- **K1456** (In progress, handle update): next = S1 above; brief = this file; evidence
  `.claude/probes/diag1206/coldload/` (`ctime2.mjs` side-by-side links, `stubs.mjs`, `mkvar.mjs`, `cold.mjs`
  SHOT/SHOTS, `fxcsize.mjs`, `expand.mjs`); branch `diag-coldload` (worktree
  `.claude/worktrees/diag-coldload`), last commit: the newest on that branch; owner nobody (lane done).
- **K1468**: candidate to close: no hang, kill or context loss in four cold loads on 2026-12-06 (and four on
  2026-11-20); one GPU PID per load.
- **K1452**: candidate to close: the 110 s main-thread block is gone (largest long task 568 ms, 1.8 s in all).
- **New (Next), S3**: after the switch the 11 other gf programs link one at a time, over 10 min cold.
- **New (Next), S4**: gf's program text changes with every look tweak, so each such deploy is a cold wait for
  every returning visitor (constants as uniforms).
- **New (Residual)**: today's renderer's own cold first draw is 6-15 s (three prewarm programs, FXC 3-8 s each).
- **New (Residual)**: a solo link's time moves 76-195 s with machine load: compare programs only side by side
  in one Chrome (`ctime2.mjs`).
- **New (Next, phone sitting)**: the Pixel's cold compile of gf's programs is unmeasured (no FXC there).
- **New (Idea)**: gf's plain form first (idx 3, 25 s against 196-224 s side by side), the look when it links;
  needs a picture of the plain form on link A (`__knotGfOpts.look = false`) for Levi before it can be asked.
