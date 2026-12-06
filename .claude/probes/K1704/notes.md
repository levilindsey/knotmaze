# K1704 (Muse run 31B) notes

Brief: `docs/design/K1704_muse_brief.md`. Worktree `.claude/worktrees/muse-k1638`, detached at
origin/master 849e62ab4. Start 2026-12-06 15:00. Master src snapshot (A/B root M):
`.claude/probes/K1704/master/` (copy of master's src/, untracked, never committed).

## Baseline on master (step 1)

step_bench.ts (`.claude/probes/diag1206/dragcost/`), root M = root C = this tree, 3 rounds x 40 frames,
under `scripts/perf_lock.ps1` (lock waited 210 s for another owner):
A 10.858 / 10.508 ms a substep (3014 particles), L 5.428 / 5.877 (2942), B 7.123 / 6.300 (2981).
Same-tree spread is the noise floor: A ~3 %, L ~8 %, B ~12 % on this shared desktop.

CPU profile of A's stepping (prof_drive.ts, node --cpu-prof, 40 frames from load; K1643s9 prof.mjs,
root 'step'): SELF applySegmentCollision 74.7 %, applyRepulsion 11.8, substep 1.9, buildGrid 1.9,
settleBoxes 1.7, applyDistanceConstraints 1.4, addWindow 0.8. INCLUSIVE: collision 78.3, repulsion 12.4.
Same split as K1643 s9 (77.4 / 12.3).

Interior (micro.mjs replay of cap_A_f39.bin, 20-round profile, regions.mjs on transpiled forces_M.mjs;
shares of all forces ticks): collision self 83.7 = setup 3.0, i-loop/cells 16.7, filters 24.6,
2D solve 18.1, floor 9.0, 3D solve 10.2, other 2.1; repulsion 12.5 = setup 5.1, pairs 7.4;
buildGrid 1.8, settleBoxes 1.7. Micro control (M vs M, 5 rounds): col 2.086 ms/call, rep 0.638,
C/M 0.994-0.999 (noise ~0.5 %).

Pair funnel on A (cap_drive.ts counters, per collision pass, frame 39; frames 5/20 similar):
63.6k candidates -> 38.2k stored-box rejects; 3.56k enter the slack band, ~3.53k rejected by the
current-box recheck; 6.7k topology skips; 15.1k reach the 2D solve; 5.6k separating-line rejects;
485 floor pushes; 8.4k reach 3D (d2dPair < minDist); 3.5k line-line skips; ~4.9k 3D solves; 2.5k 3D pushes.
Repulsion per call: 40.4k visits, 4.2k pushes. Records per frame: 48 collision (12 substeps x 2 iter
at stiffness 0.5, one with collector + 2 final at 1.0, last with violations) + 24 repulsion.

## Exactness rules for every change

Same FP operations, same order, same pairs. Rejects only where the skipped work provably writes
nothing. Cached values only where nothing writes the source between load and reuse.

Dropped before building: repulsion corner-cell skip (a cell-rect bound is not rigorous - j moves
mid-pass by earlier pushes, unbounded cumulatively); finer grid / any pair-order change (K1643 30A
step 3 already proved it moves bits).

## Landed stack (all bit-identical everywhere measured)

forces.ts: buildGrid cell cache (Float64 cellOfP - an Int32 store turned a NaN cell into cell 0 and
admitted a particle the plain walk leaves out; caught in review, fixed before landing); box axis
gaps computed once per candidate; cellBox read once per cell visit; sqrt(a*e) shared by the
collector and the angle test; the floor reuses d2dPair as its distance; i's segment (p1/d1/segA)
and j's (p2/d2) cached across candidate pairs, refreshed after each push, so the 3D solve reads the
caches; i's chainLen/ctrlOf and the cover tables hoisted out of the pair loop; the collector's
registered-contact scan replaced by a 0.8-cell dedup grid (same boolean; ~67k tests a pass on A,
365 transversal intersections a collector pass scanning ~183 contacts each on average).
particle_system.ts: updatePassCover caches segment lengths per substep (positions constant there).
applyRepulsion: doubled indices reused.

Tried and dropped (all exact): SoA segment boxes (micro 1.01-1.04, slower - refreshSegBox paid four
walk loads); fusing the box setup into buildGrid's fill pass (0.999-1.006, no gain, and it couples
buildGrid's two callers); BOX_SLACK 0.06 / 0.16 (1.039 / 1.009 against 0.1); unsigned cell bounds
(changed the NaN-cell path); buildPrev caching (rebuildTopology mutates next in place);
applyDistanceConstraints SoA (1.4 % ceiling, wide maze blast radius).

## Verification and numbers

digest.ts: 2,000 substeps, scripted drag on A and L - hash equal to master's at every 100th
substep (A 06625fd2..36e1c6d9, L 194e0e3e..e57a19a8). Micro caps (48 col + 24 rep a frame, f5/f39):
every call bit-identical; bench.ts full stepping: frame hashes bit-identical on A, D, L.
npm test: byte_identity, physics_host (K7 lockstep), weld_anneal, worker_host, host_seam, snapshot
green with nothing re-frozen; full suite 3292 passed; npm run build green.
Speed (perf lock, interleaved): collision micro 0.990 (15 rounds, both caps); bench.ts A C/M
0.992 / 0.994 / 0.994 (5 / 7 / 9 rounds); step_bench A N/O 0.991 (3 rounds) and 1.007 (5) - the
shared desktop's spread is about +-1.5 %, so read A as about 1 % faster, L and B not slower
(0.99-1.00). The 0.8 bar is not met: at a fixed pair order the pass cost is the 63.6k-candidate
enumeration itself, and exact means cannot shrink it (see the funnel above; K1643 s9 reached the
same wall). The remaining levers are the WASM narrow phase (can stay exact, IEEE doubles) or a
non-exact cut in collision iterations - both outside this brief.
