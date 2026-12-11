# K1777 stage 2: the Pixel on branch k1777-s1 against master (cold load, frame gaps)

Stage 1 (branch `k1777-s1`, fix ceaa3b5e0, head 8a7ac2978; its Handoff is in `docs/design/K1777_s1_brief.md`
ON THAT BRANCH: read it first) changed gf's no-parallel-compile path so the page keeps ticking while a
program's first draw compiles. Desktop repro: longest frame gap 2.8 s -> 0.27 s. The phone decides.

Measurement only, with round 2's kit and rules (`git show origin/master:docs/design/K1740_round2_brief.md`
and its Handoff; kit in `.claude/probes/K1740/` on master; all its phone rules apply): build master
(`origin/master`) and `k1777-s1` with `scripts/preview.ps1` on two ports (5950, 5951), tunnel them with
`pwsh scripts/phone.ps1 -Ports 5950,5951` (wireless tunnel already set up; no input to the phone), and on
A_4 (`?4.FGH1HtvQeDjm6e4BII`) and `?daily=1`, cold (the kit's salted way), 3 interleaved loads each on A_4
and 2 on the daily: first pass, loader gone, longest frame gap after the first pass, the longest blocking GL
call and which program, when the last program was ready; then 3 warm loads each on A_4; then one drag run
each. One screenshot of A_4 at rest on the branch.

If the phone's Chrome does not answer or the screen is off: stop at once and report that; do not try to
fix it. Drive the phone ONLY through DevTools on one tab you open and close yourself; never wake, unlock,
tap or send input outside your tab's CDP, never restart Chrome, never change a setting. Keep serials, IPs
and Tailscale names out of tracked files and your report. Work in a new worktree
(`git worktree add -b k1777-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1777-s2 origin/master`,
`node_modules` as a junction to the main checkout's); no desktop perf lock, no `npm test`; never push, never
edit LEDGER.md; stop your servers and delete your preview builds when done. `Get-Date` first; 1 h cap.
Append `## Handoff` to this file in your worktree, commit, and report in under 30 lines: verdict first
(does the branch remove the freeze on the phone, yes or no), the table, what could not be measured, the
screenshot path; then `Ledger items`.

## Handoff

Run 2026-12-11 01:43-02:04 PT. Preview builds: master c91255936 on 5950, the branch 8a7ac2978 on 5951 (the
stamps were checked on every row). master has no `src/` change since the branch's base (753865dc3), so the
fix is the only difference between them. The phone lock was held throughout. Chrome was brought forward with
phone.ps1's VIEW intent, and the kit opened one CDP tab and closed it. Thermal status was 0 through the A_4
cold loads and 1 (light) from the daily cold loads on. Times are seconds from navigation. Rows are in
`.claude/probes/K1777/out_s2/rows.jsonl` (untracked); `node .claude/probes/K1777/s2_table.mjs s2 <that folder>`
prints them.

**Verdict: no. The branch shortens the cold freeze but does not remove it on the phone.** In 4 of 5 branch
cold loads no frame draws for 7.3-13.6 s after the first pass. During that stretch the main thread is free:
the Long Animation Frame that spans the gap has 0 ms blocking (91 ms on the daily), and no GL call takes
over 0.33 s. Master blocks the main thread instead, inside one `getProgramParameter` on Pixi's batch program
(12.5-20.4 s). One load (the daily's second) kept drawing at about 60 fps through its whole 13.3 s wait, which
is how the desktop repro behaves.

| median (range); cold n=3 A_4, n=2 daily | master | branch |
|---|---|---|
| cold A_4 first pass / loader gone | 1.75 (1.71-10.06) / 15.22 (14.50-23.11) | 1.69 (1.58-9.07) / 11.56 (9.21-16.68) |
| cold A_4 first pass to loader gone | 13.05 (12.75-13.51) | 7.63 (7.61-9.87) |
| cold A_4 longest frame gap after first pass | 12.88 (12.64-13.41) | 7.40 (7.32-9.56), main thread free |
| cold A_4 longest GL call | getProgramParameter, Pixi batch program, 12.78 (12.53-13.26) | 0.24 (0.16-0.27), shader status before the first pass |
| cold A_4 last program ready | 1.71 (1.67-10.02) | 17.53 (15.20-22.61) (tc, compiled at idle after the reveal) |
| cold daily first pass / loader gone | 15.62, 2.14 / 35.79, 22.77 | 12.63, 2.12 / 26.52, 15.41 |
| cold daily gap / longest GL / last ready | 20.12, 20.60 / batch 19.91, 20.41 / 15.56, 2.08 | 13.61, 0.25 / 0.22, 0.32 / 33.68, 22.55 |
| warm A_4 (n=3) first pass / loader gone | 1.84 (1.83-1.96) / 1.98 (1.93-2.07) | 1.89 (1.83-2.05) / 2.05 (2.04-2.23) |
| warm A_4 longest gap / longest GL / last ready | 0.13 (0.12-0.15) / 0.04 / 1.77 (1.77-1.88) | 0.23-0.25 at 8.1-8.4 s / 0.20-0.21 at ~8.1 s / 8.37 (8.33-8.62) |
| drag (n=1): fps, sim/wall, main ms/f | 20.0, 0.575, 7.75 | 19.6, 0.307, 8.78 |

For comparison, round 2 on the live site 4596d50 measured cold A_4 at 2.62 / 18.9 and drag at 19.6 fps.

- **Observed, the branch's cost:** on warm loads the tc program now compiles at idle just as the reveal ends
  (about 8.1 s). Its `getShaderParameter` holds the main thread 0.2 s and leaves one frame gap of 0.23-0.25 s.
  Master compiles tc inside the load, where it does not show. Loader gone is about 0.07 s later (median).
- **Observed, after the gap:** on the branch the loader goes about 0.2 s after frames resume, so during the
  gap the loader shows, frozen.
- **Inferred, not tested:** the remaining gap is the GPU process itself. The main thread waits and Chrome
  makes no frame, which fits the driver compiling the first-drawn full program on the thread that Android
  Chrome also composites on. Scheduling on the JS side cannot reach that. The cd2 exception is unexplained.
- **Observed, before the first pass, on both builds:** 4 of the 10 cold loads stalled 7-14 s before their first
  pass. s2b_c2 blocked 7.6 s in module script; s2b_cd1 had a frame of 10.9 s with nothing blocking. These
  inflate loader gone equally on both builds. **Inferred:** leftover GPU work from the previous back-to-back
  load.
- **`gfx=quick` could not be measured.** The quick tier is off without KHR_parallel_shader_compile by design
  (gf_pass.ts `quick`: "Null when off, without the extension"). On the phone the row shows `quick.on false`
  and the picture is the full look, so its borders were not checked.
- **phone.ps1:** no hang reproduced. Run whole inside a time-limited job it took about 16 s. 15 s of that was
  its final DevTools check (`-TimeoutSec 15`) timing out while Chrome sat in the background, and each step
  alone took 0.3-1.1 s. No script change was made. **Inferred:** the earlier 60 s+ hangs were adb or Tailscale
  starting up after the 01:30 restart.
- **Screenshot at rest on the branch:** `.claude/probes/K1777/A4_s2b_rest.png` (untracked; 1080x2125). Link
  badge and move pad are present, and no artifacts were seen.
- **Kit changes (committed on this branch):**
  - env `K1740_SITE` and `K1740_OUT`
  - `@<port>` batch lines
  - `shot <png> [link] [qhold]`
  - the quick tier's stats in load and shot rows
  - `s2_table.mjs`
- **Cleanup:** the preview servers and builds and both reverse tunnels are gone; the lock is released.
  - The intent's tab is closed.
  - An empty new-tab page was left open. Its id is just below the intent tab's, and it was already listed at
    the first DevTools check, so it may be Levi's.