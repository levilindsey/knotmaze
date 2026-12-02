# K1643 s13 notes (the gap window, exactly cheaper)

Tools (run from the worktree; master reference checkout `.claude/worktrees/k1643-s13m` at 978dad133, env MASTER):
- `cap13.mjs <port> <outDir> <name> <query> rest|drag|ldrag [n]`: n consecutive GfGapSources from a dev server on
  this worktree (private cache: `vite.private-cache.config.ts`). Outputs in `out/caps/` (untracked).
- `bench.ts check|seqcheck|time|seq|prof|repeat <fxDir> ...` (node scripts/run_node.mjs): master vs worktree bit for bit,
  the page's sha, timings (seq = one table per side fed the installs in order, as the app does).
- `nprof.cjs <cpuprofile>`: self time by function.

Established (observed):
- Captures: Drest_0..5 (D `196lh5l&rp=gf&gfh=1&snd=none`, flow on, 88 chains, 350 crossings, nPos 24946, page
  values() 8.8-17 ms); Adrag_0..5 (A link, drag after load + 60 s; 89 chains, 363 crossings, page values() 14-21 ms).
  Master = page sha on every capture checked.
- Repeat between consecutive installs: D rest 0/88 chains bit-identical (86-87 moved > 1e-3), crossing records
  350/350 the same, geom differs. A drag 0/89 chains identical (39-59 moved > 1e-3), 354-355/363 crossings the same.
  So no per-chain or per-crossing reuse across installs on either stand: the flow moves every chain every install.
- Node profile of values() on Drest (9.35 ms per call): dAt self 44 % of values, values' own body 26 %, march 6 %,
  gapWindow 4 %, gapPointAt 3 %, descent d2 3 %, overTpOff 2 %, codeAt 2 %.

Levers tried (Node, bench seq on the captures, master 978dad133 vs the worktree, seqcheck EXACT on all 12):
- Landed: dAt measures only the points asked for (centre, left, right) and skips a march step when the bound from
  the last nearest segment (same d2 arithmetic, times 1 + 1e-9) is below every pending level (4cef51652); gapPointAt's
  two `% count` as compares (594087a04). D rest -2.4 to -3.0 %, A drag -18 to -21 %.
- Rejected, exact but slower: the lazy bound over the last nearest segment and its neighbours (env UBR in bench.ts):
  reach 1: D +1.0 %, A -15.9 %; reach 2: D +0.2 %, A -11.6 %; reach 4: D +8.3 %, A -5.7 % (reach 0, as landed: D -2.4 %,
  A -18.1 % in the same sweep). The extra segment reads cost more than the scans they save.
- Rejected: a lazy margin (env LZM, an earlier probe): noisy, no gain.

0 px (observed, 15:49-15:56, under the lock): `serve13.ps1 -Build` (master 978dad1 on 5850, branch fd163a7 on 5851,
both minified) then `exact13.ps1` (K1650's exact.mjs + cmp.mjs, link L added): D, A and L each 0 px of 1,440,000 at
the 1st, 2nd and 3rd gf composite and steady, max delta 0; freeze hashes equal (D 85774907, A 264ab6b7, L dd967fb9),
views equal. Log: out/exact_run1.log.

Page timings (observed, 15:56-16:04, under the lock, `t13.txt` through `..\K1643s12\run.ps1`, `sum12.mjs` on
out/t13; vite preview minified builds from serve13.ps1, master 978dad1 on 5850, branch fd163a7 on 5851; one warm
load per side first; order M B B M per link; gw = `__knotGf.stats.gwMs` p50 per install over the phase):
- D at rest with the flow on (`196lh5l&rp=gf&gfh=1&snd=none`, 10 s rest after the first sleep): master 9.9 / 10.0,
  branch 9.6 / 9.6 ms: -3.5 %. Installs/s 35.4 / 36.0 vs 36.4 / 36.1.
- A's drag, stand "settled knot then drag" (load, settle to the first sleep (<= 60 s), 10 s rest, the scripted
  10 s drag): master 20.9 / 21.6, branch 16.5 / 17.0 ms: -21.2 %. Substeps/s 70.1 / 70.7 vs 71.1 / 70.6,
  installs/s 17.0 / 16.8 vs 16.9 / 16.8, main busy 55.7 / 56.3 vs 49.0 / 49.0 %, rAF p95 28.8 / 29.0 vs 24.1 / 24.3 ms.
- Side stands of the same runs: A's settle 14.0 / 14.0 vs 11.5 / 11.5 (-17.9 %); D's drag 8.6 / 8.6 vs 8.2 / 8.3 (-4.1 %).
  No overlap between the sides' runs on any of these.

Counts per values() call (ctr mode, the counting copy of the landed source; Drest_0..5 / Adrag_0..5): windows 350 /
363, march steps 8,682 / 11,878, dAt calls 10,598 / 16,980, of which the bound skipped 3,650 (34 %) / 9,459 (56 %),
full scans left 6,947 / 7,522, recomputes 1,916 / 2,167, chunk box tests 70,113 / 74,520 and chunk scans 14,476 /
19,517, descents 12,351 / 15,001 (46,361 / 57,449 d2 calls), tmp loop points 231,474 / 296,017.
Inferred, not measured: on D the steps the bound skips are mostly far ones whose scans the chunk boxes already
pruned, so the time left sits in the scans near a level, the descents and the tmp loop.

Part timings of the branch (observed, 16:23 under the lock; `TONLY=1 node mkctr.mjs`, then bench ctr with
WSRC=ctr/gf_look_tim.ts and CREPS=5, a fresh table per call, so absolute ms read high), ms per values() call for D
rest, then A drag:
- setup 0.65, 2.11; pre-window 1.41, 1.31
- gapWindow 5.58, 7.34; flags and tmp loop 1.55, 1.79
- descent and `ent.o` 2.55, 3.05; total 12.49, 16.36

npm test (258 files, 3,268 tests) and npm run build: green at e2807ca (16:15-16:18, under the lock).
