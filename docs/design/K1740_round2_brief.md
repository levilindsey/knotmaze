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