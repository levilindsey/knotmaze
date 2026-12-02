# K1643 s10 notes (WASM collision pass prototype; nothing lands)

Brief: `docs/design/K1643_s10_brief.md`. Branch `k1643-s10`, worktree `.claude/worktrees/k1643-s10`.

## Toolchain (outside the repo)
- `$env:TEMP\k1643s10tools`: own package.json, `npm install assemblyscript@0.28.21`
  (pulls binaryen + long; ~101 MB). Nothing installed in the repo or the main checkout.
- `wasm/build.ps1`: asc `-O3 --runtime stub --noAssert` -> `wasm/collide.wasm` (7511 bytes) + `.wat`,
  then `wasm/gen.mjs` makes the candidate tree `cand/src` (master's src, forces.ts with the wasm glue).

## Files
- `wasm/collide.ts`: the port (raw load/store over a JS-managed layout; f32 loads promoted, f64 math in
  JS order, f32 stores demoted). Exports heapBase, setLayoutA/B, prepare, collide, collN, violN.
- `wasm/gen.mjs`: candidate forces.ts = master's (pass renamed applySegmentCollisionJs) + glue
  (k10In copies in, k10Run = prepare + collide, k10Out copies back; applySegmentCollision = the three).
- `pmicro10.mjs`: s8 pmicro with arms M (JS), C (wasm + copies), S (wasm call alone), IO (copies alone).
- `node1.ps1`: bench.ts (whole step) + pmicro10, M against the candidate. `node2.ps1`: the M-vs-M controls
  (pmicro, bench.ts) and pmicro10 under `--no-liftoff`. Run each through scripts/perf_lock.ps1 (`-Cmd "& '<ps1>'"`).
- `out/`: untracked; cap_A/D/L.bin are hard links to s9's captures (`.claude/worktrees/k1643-s9/.claude/probes/
  K1643s9/out/`; recapture with s9's capture tool if that worktree is gone). `cand/`, `cand_cv/` (the
  `--converge` build): generated, untracked.

## Results
- Exactness (pmicro10, rounds 0): A, D, L 144 passes each, C and S all bit-identical (first try).
  bench.ts (s8, 3 rounds x 40 frames, whole step): "state bit-identical" on A, D, L for the candidate.
  The port uses only f64 add/sub/mul/div, sqrt, min, max, abs, floor (the .wat: f64.sqrt 5, min 26, max 26,
  abs 5, floor 8; no hypot, trig, fma); forces.ts's pass calls the same set (plus ceil in buildGrid's caller).
- Timings, all under scripts/perf_lock.ps1 (out/t1.txt 08:14-08:16, out/t2.txt 08:17-08:18, out/t3_converge.txt
  08:20). M = master's JS, C = the wasm pass with its copies in and out, S = the wasm call alone (what shared
  memory would pay), IO = the copies alone.

  | link | step M ms | step C ms | step C/M | pass M ms | pass C ms | pass S ms | IO ms | pass C/M | pass S/M |
  |---|---|---|---|---|---|---|---|---|---|
  | A | 124.19 | 118.77 | 0.956 | 2.070 | 1.950 | 1.932 | 0.015 | 0.942 | 0.933 |
  | D | 71.88 | 72.62 | 1.010 | 0.988 | 0.969 | 0.970 | 0.015 | 0.980 | 0.982 |
  | L | 62.58 | 63.24 | 1.010 | 0.712 | 0.710 | 0.697 | 0.016 | 0.998 | 0.980 |

  Controls (t2): bench.ts M vs M step 1.012 / 0.991 / 0.992; pmicro M vs M pass 0.999 / 0.993 / 0.988 (A/D/L).
  So D and L are inside noise; A gains ~5-6 % on the pass and ~4 % on the step.
- Tiering check (t2, `node --no-liftoff`, TurboFan from the first call): pass C/M 0.950 / 1.000 / 0.981. Same.
- `asc -O3 --converge` (t3, other bytes, same size): pass C/M 0.922 / 0.956 / 0.980 (M read high this run;
  C ms/pass 1.942 / 0.965 / 0.706 against 1.950 / 0.969 / 0.710 default). Same.
- Gate (step 3: browser drag only at <= 0.75 on A in Node): A 0.956. No browser drag run.
- Bound: s9's profile puts "entries and filters" at 19.4 % of the pass on A; even a SIMD box filter that made it
  free would leave the pass near 0.75 and the step near 0.80. No WASM-only trick reaches the gate.

## Cost to own (if it landed)
- Source: `wasm/collide.ts` 592 lines, a hand mirror of forces.ts 143-819 (buildGrid + the pass, ~680 lines);
  glue ~157 lines (gen.mjs 23-179: layout, copies, the call). Two sources of truth for one pass.
- Toolchain: assemblyscript 0.28.21 as a devDependency (pulls binaryen 131.0.0-nightly.20260721 + long 5.3.2,
  101 MB in node_modules). Build: asc ~1 s, deterministic (rebuild = same bytes).
- Shipped: 7511 bytes .wasm (3103 gzip), ~10 KB as inline base64. A prebuilt .wasm could be committed (the
  build and CI then need no new tool), but then CI needs a drift check (rebuild and compare, which needs the
  tool anyway) plus an exactness test (pmicro-style captures or byte_identity against both paths).
