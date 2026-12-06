# Diagnosis 2026-12-06, lane C `dragcost`: where a drag's frame goes under rp=gf

Brief: `docs/design/diag_1206_brief.md` (lane C). Items K1369, K1367, K1643, K611, K892. Branch `diag-dragcost`,
worktree `.claude/worktrees/diag-dragcost`, ports 5910-5911. Desktop only; the phone was not touched.
Probe tools: `.claude/probes/diag1206/dragcost/` (outputs untracked). Every number below was taken under
`scripts/perf_lock.ps1` on master c5a0d7bda (Ryzen 9 5900X, 60 Hz), one rep a cell unless stated, except
those marked "phone" (records of K1369 s4, 2026-11-14).

## Verdict

Nothing on main starves the physics: not on the desktop, and not on the Pixel by the slow-main proxy. A drag's sim/wall is set
by the physics worker's own substep cost on the core it gets, and that cost has halved since the Pixel was last
measured.

- **Desktop, today:** link A is physics-bound under BOTH renderers. Its worker is busy 97% of the wall at
  11-12 ms a substep, so it reaches 82-88 substeps/s (sim/wall 0.68-0.73) whether main is 57% busy (rp=gf) or
  99% (today's look). Link L costs 6 ms a substep and runs in real time (0.99) under both.
- **The throttle proxy slows main only** (CDP refuses every worker target, OBSERVED). With main 4x and 6x
  slower, the substep cost does not move; sim/wall falls only once main's frame passes 100 ms, through Pixi's
  100 ms cap on a frame's `deltaMS`, which drops sim time without counting it as lag. Today's look's drag frame on
  the Pixel was 57 ms (17.5 fps, phone, K1369 s4), under that cap; rp=gf's fps there was not recorded (the run below does).
- **The ledger's 0.29-0.32 is stale.** It is K1369 s1-s3's number (2026-11-13), from before depth by gesture,
  the snapshot channel, K1643's physics cuts and K1680. K1369 s4 already measured rp=gf's drag at .74-.80 at
  thermal 0 (today's look .70), and .33-.50 only once the prime core throttled to 1843 MHz (thermal 1).
- **A substep costs 0.49-0.62 of what it cost on the Pixel's last build** (step bench, A / L / B), so the
  Pixel's ~10 ms substep should now be ~5.5 ms: real time at thermal 0, about .7 at thermal 1 (INFERRED).
- **Not measured here: the 2-core proxy and the CPU profiles.** The perf lock was held by other lanes from 13:16
  to the stop; `batches.ps1` writes their batches (`h3c2.txt`, `hold4.txt`) for a later run. The split of A's drag worker
  is K1643's (2026-12-01): `applySegmentCollision` 73 %, `applyRepulsion` 11 %.

First stage: **the phone run** (section 3; the probe is committed and the K1684 sitting runs it last). Only the
phone can give today's sim/wall, the physics' wait for a core beside K1680's slice workers, and the thermal state.

## 1. The state today (master c5a0d7bda, desktop, 60 Hz)

A drag (K1643 s12's stand: load, settle to the first sleep, 5 s rest, the scripted 10 s drag):

| per drag | gf A | gf L | today A | today L |
|---|---|---|---|---|
| fps / frame interval p95 ms | 59.8 / 16.9 | 59.7 / 16.9 | 46.2 / 33.4 | 59.6 / 16.8 |
| main busy (CDP tasks) / app ms a frame | 57% / 7.9 | 56% / 7.1 | 99% / 20.4 | 95% / 14.6 |
| gf installs/s; main per install p50 ms | 24.7; 15.0 | 26.5; 10.9 | - | - |
| ... of which gap window / upload / cpu pass | 12.6 / 0.2 / 0.1 | 7.4 / 0.3 / 0.1 | - | - |
| gf table build p50 ms (gf worker + 4 slices) | 27.8 | 24.2 | - | - |
| GPU ms a frame: gf pass p50 / mean; other | 1.7 / 8.7; 0.1 | 5.3 / 7.0; 0.35 | 12.7 (mean) | 6.6 (mean) |
| physics worker busy ms/s; ms a substep | 972; 11.9 | 732; 6.2 | 979; 11.2 | 675; 5.7 |
| substeps/s; sim/wall; lag ms/s | 82; .68; 301 | 118; .99; 0 | 88; .73; 252 | 118; .99; 0 |

Where it differs from the ledger:
- **K1369** (".29-.32 against .62-.71 for today's look") is not what the phone did at its own last record
  (above); on the desktop rp=gf's drag sim/wall equals today's look's on both links.
- **K611** (today's look's drag frame 19-26 ms, 30 fps) still holds for A: 20.4 ms a frame, 46 fps, main 99%
  busy; L is 14.6 ms. Under rp=gf main's frame is 7-8 ms on both.
- gf's pass is bimodal on A: 1.7 ms p50, 22 ms p95 (the frames that install new tables), 8.7 ms mean.

Throttled main (CDP `Emulation.setCPUThrottlingRate`, applied after the settle; all 11 worker targets answered
"Operation is only supported for pages, not workers", so only main slowed):

| | gf A 4x / 6x | gf L 4x / 6x | today A 4x / 6x | today L 4x / 6x |
|---|---|---|---|---|
| fps | 25.1 / 7.1 | 30.7 / 9.1 | 10.2 / 6.4 | 13.6 / 9.0 |
| main per install ms (gap window) | 69 (60) / 109 (94) | 52 (39) / 78 (59) | - | - |
| physics ms a substep | 11.4 / 11.3 | 5.6 / 5.5 | 11.1 / 10.9 | 5.5 / 5.3 |
| sim/wall; lag ms/s | .70; 268 / .67; 1 | .97; 9 / .86; 2 | .73; 227 / .61; 0 | .98; 0 / .86; 0 |

At 6x the lag column empties while sim/wall falls: the physics idles (L: 571 ms/s busy) and still loses sim
time, because main's 100-167 ms frames request at most 100 ms each (`requestDt` from `ticker.deltaMS`,
frame_loop.ts:866; Pixi's `_maxElapsedMS` 100). Under a slow main, gf keeps 2.5x today's look's fps on A.

## 2. Causes, ranked (the Pixel's drag sim/wall)

1. **The substep's own cost on the core it gets.** OBSERVED on the desktop (A: 11-12 ms, worker 97% busy, the
   same under both renderers and every main throttle) and on the Pixel (phone: 9.5-12 ms on cpu6 at 4109 MHz,
   a .83 ceiling; `docs/design/K1369_s4_snapshot_channel.md`, s4a and s4b). It has fallen since: the step
   bench (`step_bench.ts`: one Node process, the two src roots alternated (old root: `git archive effc15f0 src`), 3 rounds x 40 frames from load,
   under the lock) puts today's substep at **0.49 / 0.62 / 0.55** of effc15f0's (the Pixel's last build) on
   A / L / B (A 20.0 -> 9.8 ms, L 7.9 -> 4.9, B 10.4 -> 5.7; particles within 1 %), the work of K1643 s2, s8
   and s9. From load, not a drag: the ratio is the finding, not the ms. INFERRED for the Pixel: that the
   phone's cores keep the ratio (the run checks it).
2. **Thermal.** OBSERVED (phone, s4b rep 1): at thermal 1 cpu6 runs 1843 MHz, the substep 15-24 ms and
   sim/wall .33-.50, the clock's factor. That is the 0.29-0.32 regime; the desktop cannot reproduce it.
3. **Waiting for a core.** OBSERVED on the Pixel at depth 2 (239-335 ms/s, K1369 s3; 122-338 in s4), 39-72 ms/s
   at depth 1 (s3), the depth a drag runs at since depth by gesture (39-49 ms/s in s4). K1680's 4 slice workers came after that record.
   Whether those slices now take the physics' core on the Pixel is INFERRED either way: the desktop 2-core
   proxy did not run (lock), and it pins all of Chrome to 2 cores, which is not the Pixel's scheduler. The
   phone run's `gfs0` cell (slices off) against `gfg` answers it.
4. Ruled out, **a slow main starving the physics**: the throttle table (ms a substep flat; sim lost only past
   the 100 ms cap, which today's look's 57 ms Pixel frame does not reach; gf's phone fps is unrecorded).
   Not separated: the snapshot and the channel's posts (no profile ran). Bounded: the worker's step time
   (`physMs`) is 972 ms of each second on A's gf drag, so the rest of its work fits in the last 28 ms/s or sits
   inside that figure; K1643's profile of A's drag (2026-12-01) put 84 % of the worker in collision and repulsion.

## 3. The plan

1. **The phone run (first; agent, needs the phone).** On the Pixel, today's master, from its charger:
   `pwsh -NoProfile -File .claude/probes/diag1206/dragcost/phone/phone.ps1 -Sha <master sha> -Label d1206 -Reps 2`,
   from a checkout holding the tool (branch `diag-dragcost` until it lands),
   with `$env:K1369_COOL = '37.5'; $env:K1369_COOLMAX = '120'` (K1369 s2's) for equal rests. Default cells, ABBA: link B's drag under today's look
   (`today`), rp=gf as shipped (`gfg`), the channel off (`gfn`), the channel without slice workers (`gfs0`,
   `chanPool:false`). Per cell: sim/wall, ms a substep, the physics thread's run-queue wait ms/s and cores,
   every core's clock, thermal, app fps, installs/s. Output `phone/out/motion_d1206.json`.
   Bar: gfg's drag sim/wall at thermal 0 at least today's look's and at least .9 (s4: .74-.80) closes K1369;
   gfg's physics wait above gfs0's beyond the reps' spread opens stage 3. Expected: .95-1.0 if the bench ratio holds. Risk: thermal mid-run (the rests guard it). Not Muse (the phone).
2. **The physics substep on dense links (K1643 lever 3 continued; Muse).** Bar: `step_bench.ts` A's
   ms a substep at most 0.8 of master's, `test/physics/byte_identity.test.ts` green (bit-identical). Expected:
   A's desktop drag .70 -> about .85; the Pixel's thermal-1 drag by the same factor. Risk: low while
   bit-identical. Where: `applySegmentCollision` (73 % of A's drag worker, K1643 2026-12-01).
3. **If the run shows gfg's physics waiting more than gfs0's (beyond the reps' spread): fewer slices on phones**
   (`CHAN_SLICES` by core count, gf_app.ts:75). Bar: gfg sim/wall at least gfs0's, installs/s at least 90 % of
   4 slices (K1680's gain: A 17.2 -> 18.9, L 18.5 -> 22.5 a second). Agent (the phone). Else nothing.
4. **Count the time Pixi's cap drops as lag** (frame_loop.ts:866, `__knotPerf().lagS`). Bar: gf L at 6x reads
   lag ms/s within 10 % of (1 - sim/wall) x 1000. No speed; honest sim/wall attribution. Muse.

Only the phone can confirm: today's sim/wall there; whether the bench ratio holds on its cores; the physics'
wait for a core with 4 slice workers beside it (the desktop's 2-core proxy pins all of Chrome to 2 cores; it is
not a big.LITTLE scheduler); when thermal 1 sets in during a drag; and gf's fps there.

## 4. Questions for Levi

None. This lane measures speed; nothing on screen changes and no look is in question.

## 5. Ledger items and handle

- **K1369** (In progress, stale): its headline (.29-.32 against .62-.71) is K1369 s1-s3's; s4 measured gfg's
  drag .74-.80 against today's .70 at thermal 0, and the substep has halved since (section 2). Reword to that,
  next: the phone run (stage 1); close it if gfg's drag sim/wall at thermal 0 is at least today's look's.
- **K611** (Next): still true for today's look on the desktop (A 20.4 ms a frame, 46 fps, main 99 % busy, L
  14.6 ms); under rp=gf main is 7-8 ms a frame. No change to the item.
- **K1643** (In progress): its lever 3 (the physics narrow-phase) continued is this plan's stage 2; lever 1 (the
  gap window) bounds gf's fps and installs under a slow main (6x: 94 of 109 ms an install on A), not sim/wall.
- **K892, K1367**: not measurable on the desktop; untouched.
- **New, residual:** Pixi's 100 ms `deltaMS` cap drops sim time on slow frames without counting it in
  `lagS` (frame_loop.ts:866), so sim/wall falls with lag 0 (6x rows above). Stage 4.
- **New, conditional:** fewer channel slices on phones (stage 3), only if the phone run shows the wait.
- **Probe lore (for `.claude/rules/probes.md`, K140's line):** CDP CPU throttling reaches only the page's main
  thread; worker targets refuse it, so a 4x/6x "phone proxy" models a slow main, not a slow phone.

Handle (lane C, done): owner nobody since 2026-12-06 13:45 (done) (diagnosis agent of claude session 09c7a672);
branch `diag-dragcost`, worktree `.claude/worktrees/diag-dragcost`; last commit: this file's (`git log -1 diag-dragcost`); evidence
`docs/design/diag_1206_dragcost.md`, `.claude/probes/diag1206/dragcost/`; next: the phone run (stage 1).
