# K1740 round 2: the Pixel on today's build (cold and warm first picture, drag)

Levi, 2026-12-10 09:25: "I'll leave the phone plugged in for a bit again now". Round 1 (Handoff in
`docs/design/K1740_phone_brief.md`, read it first, with its rules: they all apply) measured build 0b48c21:
cold A_4 first pass 3.35 s but loader gone 37.1 s (the main thread blocked while the GPU process drained
the queued compiles), warm 1.62 / 1.82 s, drag 20 fps. Since then landed: the post-first-picture freeze fix
(K1764), the shader loop merges (K1456 S17), the old drawing code out of the load path (K1745 b), and the old
renderer is gone (`rp=` and `gfh=` no longer exist: plain links are gf).

Measurement only, no `src/` change, with round 1's kit (`.claude/probes/K1740/` on branch `k1740-phone`,
worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1740-phone`: work there, `git fetch`, do not
rebase; fix the kit for the removed `rp`/`gfh` params):

1. Live site https://levi.dev/knotmaze/ (note the build stamp; it must be 4596d50 or newer), A_4
   `?4.FGH1HtvQeDjm6e4BII` and `?daily=1`: warm first pass and loader gone, 5 loads each; cold (the kit's
   salted-source way, no restart, no data clearing), 3 loads on A_4 and 1 on the daily: first pass, loader
   gone, the longest main-thread block and what call it was in, when the last program was ready.
2. During a cold load: is the page usable after the first pass (does a frame draw each 100 ms; state the
   longest gap between frames from first pass to loader gone and after)?
3. Drag rate, 3 runs (round 1's drag): fps, sim/wall, main ms per frame.
4. One screenshot of A_4 at rest.

Rules, as round 1: drive the phone ONLY through DevTools on one tab you open yourself and close when done;
never wake, unlock, tap, swipe or send any input to the phone outside your own tab's CDP, never restart or
force-stop Chrome, never change a setting; if Chrome does not answer or the screen is off, stop and report.
Keep device serials, IPs and Tailscale names out of tracked files and your report. No desktop perf lock, no
`npm test`. Never push, never edit LEDGER.md. Keep output small. `Get-Date` first; 1 h wall-clock cap; commit
kit changes (`git add -f`, tools only), append `## Handoff round 2` to THIS file in your worktree (copy it
there from `git show origin/master:docs/design/K1740_round2_brief.md`), commit, and report in under 30 lines:
the tables beside round 1's numbers, the build stamp, what could not be measured, the screenshot path; then
`Ledger items`.

## Handoff round 2

Run 2026-12-10 09:28-09:42 PT on the live site, build stamp `P4 v0.4.0 4596d50 2026-12-10 16:05`; one CDP
tab opened and closed by the kit (page targets 12 before and after), the phone lock taken and released.
Chrome 159. Thermal status 0 for the warm loads, 1 (light) from the cold loads on. Seconds from navigation.

| | round 1 | round 2 (median, range) |
|---|---|---|
| warm A_4 first pass / loader gone (n=5) | 1.62 (1.36-1.75) / 1.82 (1.51-1.97) | 1.67 (1.61-1.96) / 1.80 (1.68-2.03) |
| warm daily=1 (n=5) | 1.49 (1.47-1.67) / 1.66 (1.59-1.85) | 1.74 (1.68-1.78) / 1.80 (1.75-1.87) |
| cold A_4 (n=3) | 3.35 (3.15-4.38) / 37.1 (36.7-54.3) | 2.62 (2.16-16.3) / 18.9 (16.3-29.1) |
| cold daily=1 (n=2) | 3.14 / 34.5 | 1.91, 2.26 / 17.5, 21.5 |
| first load after the deploy, A_4 (no salt) | - | 7.01 / 19.26 |
| drag (n=3): fps, sim/wall, main ms/f | 20.4, 0.35 (0.28-0.54), 17.1 | 19.6 (19.5-20.0), 0.29 (0.27-0.45), 16.7 (15.0-18.1) |

- Cold, the longest main-thread block is ONE call: `getProgramParameter` on Pixi's batch program
  (`SHADER_NAME batch-vertex` / `batch-fragment`; 2027+1604 chars unsalted), 14.2-26.1 s on every cold load
  (12.2 s on the first unsalted load after the deploy), inside a requestAnimationFrame callback
  (`Geometry-*.js:79328`, the bundled chunk). gf's own picture programs (2 of 12, no KHR) were ready at
  1.9-2.5 s and are no longer the cold cost; no other program call over 1 s. On c2 the block began before
  gf's first pass was counted (first pass 16.3). Warm: longest block 262-318 ms, no GL call over 30 ms.
- Usable during a cold load: no. From gf's first pass to loader gone no frame draws for the whole block (one
  gap of 14-26 s). After loader gone: longest gap 117-317 ms (1-4 gaps over 100 ms in 5-7 s), and none over
  100 ms in the 2 s before the reveal stopped (6-7 s after loader gone). Warm after loader gone: 67-100 ms.
- Last program ready: gf's compile log stays at 2/12 ready through the end of each load (5-7 s after loader
  gone); the other 10 did not compile in that window.
- Not measured: c1's reveal end (the kit learnt to wait for it after c1). Daily got 2 cold loads (asked: 1).
- Screenshot: `.claude/probes/K1740/out/A4_r2_rest_crop.png` (untracked; 1080x1977, the flat strip past the
  viewport cropped; raw `A4_r2_rest.png`). At rest, link badge, move pad, no artifacts seen.
- Kit changes (committed): no `rp=`/`gfh=` (K1745), wraps every WebGL2 call to log those over 30 ms (with the
  shader/program source lengths, and the source saved when over 1 s), Long Animation Frame attribution, frame
  gaps per phase, a cold load waits for the reveal to end; `table.mjs` summarises `out/rows.jsonl`.
