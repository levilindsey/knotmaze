# K1673 s1 notes (probe tools; outputs in out/ are never committed)

Tools
- ctime.mjs: K1456 s2's cold compile+link timer (nonce per source, fresh mkdtemp profile deleted after,
  headed Chrome, --use-angle=d3d11, KHR_parallel_shader_compile). Adds HLSL=<dir> (ANGLE's translated HLSL via
  WEBGL_debug_shaders) and always records the program info log (FXC warnings / ANGLE retries).
- flat.mjs: flattens a gf source (comments stripped, #if resolved with the file's own #defines; #define lines
  kept) and lists functions (size, call count, callers). stub / cut / must helpers for variants.
- make1.mjs: the bisect variants (one part stubbed each) of the flattened idx 0.
- gen.test.ts.txt: the source generator (copy to test/k1673_gen.test.ts, run with $env:K1673_OUT=<abs dir>;
  npx vitest run test/k1673_gen.test.ts; delete after). Writes look, look_h, look_hr, look_hr_p (= idx 0),
  look_h_p and vs.vert from the checkout's own gf sources.
- t1.ps1: master's idx 0 against the branch's, cold, alone (SERIAL=1), m b b m, then the preview builds.
- exact.ps1: K1650's exact.mjs + cmp.mjs on A, L, D (master 5850, branch 5851, one throwaway profile).
- run2.ps1 + perfA.txt: one lock session: exact.ps1, then K1650's perf.ps1 (gf pass ms in a drag of A, m b b m,
  on the exactness profile), then npm test and npm run build.

Established (observed)
- Sources: idx 0 = K1665's out/A_cold_src/0.frag (110091 chars; byte-identical across designs; src/render
  unchanged since 22d994608 except confetti.ts). Flattened: 66901 chars.
- Solo cold link of idx 0 in ctime (fresh profile, one program, quiet machine, perf lock): 86.9 s
  (in-app K1665: 114-171 s with the other 11 programs compiling alongside).
- Translated HLSL: no loop carries [loop]/[unroll] (ANGLE emits LOOP only for loops with gradient ops; here
  none), so FXC chooses unrolling everywhere. ANGLE_USES_NESTED_BREAK and ANGLE_USES_DISCARD_REWRITING are
  defined (on D3D11 these do not change FXC flags as far as known: inferred, unverified).
- Program info log empty on the controls (no FXC retry with other flags).
- Parallel batches inflate each program's time (12 at once: controls ~400 s; 8 at once: ~333 s; the GPU process
  used ~10 cores). Compare within a batch only; the controls agree within 0.1-0.6 %.

Bisect (observed, within-batch; stubbed part -> time; a stub's constant lets FXC drop what feeds it, so a stub
overstates its own part: layers kills the look (lab constant), lkCut kills lkGap's loops (g = 0))
- batch 1 (12 parallel, 11:20:41-11:27:22): ctl_flat 397.6 s, ctl_raw 400.0 s. look 90.8, layers 111.5,
  lkGap 216.1, cutJoin 306.6, vtx 357.2, lkRoute 364.0, lkNearOn 366.1, depth 382.5, member 390.4, exloops 394.4.
- batch 2 (8 parallel, 11:28:07-11:33:42): ctl_a 333.5, ctl_b 333.0. lookrest (lkGap+lkRoute+lkFringe) 115.0,
  lkCut 225.9, fringe 250.3, lkInh 262.0, gapj 294.2, gloop 318.9.
- Inferred: the look block is ~77 % of the link; lkGap ~46 %, inlined twice (main's lkgI loop, lkFringe); lkFringe's
  copy (with its selection) ~25 %. Plan: one lkGap call site shared by the labelled path and the fringe path.

The cut (369c9652a, gf_look.ts): lkFringe split into lkFringeSel (piece choice) and lkFringeCut (the cut from a
given gap); the look block computes (lkCq, lkCk, lkCc) on the labelled path OR the fringe path and calls lkGap at
ONE site (main's lkgI loop); POST passes that result to lkFringeCut. Same arithmetic per pixel (exactness argued in
the commit; checked by exact.ps1).

t1 (observed, perf lock 11:44:14-11:49:34, SERIAL=1, one program per fresh profile, out/t1/t.json):
  m1 82.0 s, b1 56.3 s, b2 63.6 s, m2 94.7 s. Master mean 88.3 (spread 12.7 s, 15 %), branch mean 59.9 (spread
  7.3 s): -32 % on the means; worst branch vs best master -22 %. Info logs empty.

run3 (perf lock 11:59:46-, profile $env:TEMP\k1673-run3-prof-115946; out/exact, out/run3.log):
- Exactness (observed): master 3e5574509 (5850) vs branch 369c9652a (5851), K1650 exact.mjs + cmp.mjs: A, L and D
  each 0 px (max delta 0 of 1440000) on c1, c2, c3 and steady; physics hashes (264ab6b7, 81a10242, 85774907) and
  views the same.
- In-app switch on that one profile (observed; not a clean A/B: master's load compiled all 12 programs cold, the
  branch's load only the programs whose source the cut changed, the others came from the profile's cache): A master
  switchedMs 141.6 s, A branch 106.8 s.
- t2 (observed, SERIAL=1, 12:06:43-12:10:56, out/t2/t.json): m1 71.4 s, b1 53.1 s, b2 55.5 s, m2 71.4 s. Master mean
  71.4 (spread 0.03 s), branch mean 54.3 (spread 2.4 s): -24 %. Master's level moved 88.3 -> 71.4 between sessions
  23 min apart (cause not known: machine state). Pooled t1 + t2 (four links each): master 79.9 s, branch 57.1 s,
  -28.5 %; per session -32 % and -24 %.
- c2, the second-cut candidates (observed, 5 at once, 12:10:56-12:14:21, out/c2/t.json; compare within the batch):
  bc1 205.2 s, bc2 198.5 s (control spread 6.7 s, 3.3 %); v1 (lkNearOn's loop on -n..n) 193.2, v3 (lkGap's slot
  site folded into the inherited loop as i = -1: one lkNearOn / lkArc / depth / exAt site) 188.0, v13 (both) 187.4.
  Against the controls' mean 201.9: v1 -4 %, v3 -7 %, v13 -7 %, at about twice the control spread. Not landed in
  stage 1 (v3 rewrites text that gf_corner_self.test.ts:41/64 and gf_inherit.test.ts:269 pin, and its exactness and
  solo timing could not be finished inside the cap); apply2.mjs applies either to gf_look.ts.
- gf pass GPU ms in a 10 s drag of A (observed, K1650 perf.ps1, warmed profile, 12:14:21-12:16:06, out/perf):
  mean / p50 / p95 (rebuilds): pm1 9.93 / 6.46 / 18.65 (250), pb1 11.35 / 6.29 / 20.78 (343), pb2 11.17 / 6.30 /
  20.29 (346), pm2 11.38 / 6.50 / 20.79 (353). Master's two means differ by 1.45 ms with the drag's rebuild count
  (pm1 rebuilt least); at matching rebuild counts the branch is level (11.17-11.35 vs 11.38); p50 6.29-6.30 vs
  6.46-6.50. No slower per frame.
- npm test (12:16): 256 files passed, 2 skipped; 3261 tests passed, 8 skipped; exit 0. npm run build exit 0.
- Lock released 12:18:54. Servers on 5850/5851 stopped, the run3 profile deleted.
