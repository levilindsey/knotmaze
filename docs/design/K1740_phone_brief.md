# K1740: the Pixel under gf (first picture, pass time, drag rate), measured tonight

Levi, 2026-12-09: "Ok, leaving the phone unlocked for the night". The phone is on its charger, reachable
over Tailscale, Chrome in front. The old renderer is being deleted (K1745, Levi: "Delete now"), so the
phone will run gf only: these are the numbers that say what that costs there. Measurement only: no `src/`
change.

## Measure, on the live site (https://levi.dev/knotmaze/, master's build; note the build stamp)

Links: A_4 `?4.FGH1HtvQeDjm6e4BII`, the daily `?daily=1`; "gf" = with `&rp=gf&gfh=1`, "today" = without.

1. **First picture**, gf against today, on both links: time from navigation to the first visible maze
   frame (under gf `__knotGf.stats.passes > 0`), plus the compile marks the page exposes
   (`__knotGf.stats`, e.g. `compileRouteAt`). Warm (programs cached): five loads each. Cold: only if you
   can get a cold shader cache WITHOUT restarting Chrome, clearing its data by hand, or any input to the
   phone; see how the earlier phone kits did it (`.claude/probes/K1362/`, `.claude/probes/K1369/`,
   `phone_probe.mjs`, `.claude/rules/probes.md` on phone probing). If there is no such way, say so and
   report the first load of tonight as "state unknown" beside the warm ones.
2. **gf pass time** at rest and mid-drag on A_4 (the kit's scripted drag through the page's own hooks, not
   device input), and the two-pass full programs against one pass (`__knotGfOpts.halves` forces the split;
   K1456 S6 turned it on for Direct3D only): which is faster on the Pixel, by how much.
3. **Drag rate** (K1369): sim/wall and builds/s during the kit's drag under gf and under today's renderer,
   same session, three runs each, interleaved.
4. One screenshot of A_4 under gf at the phone's own resolution, at rest (for the coordinator to view).

## How to work

`Get-Date` first. PowerShell. `pwsh scripts/phone.ps1 -Wireless` (see its header) tunnels Chrome DevTools
from the phone; a tunnel may already be up: check before starting a second. Drive the phone ONLY through
DevTools on a tab you open yourself (open one new tab, navigate it, close it when done; leave Levi's 14
tabs alone). **Never wake, unlock, tap, swipe or send any input event to the phone, never restart or
force-stop Chrome, never change a setting on it.** If Chrome does not answer or the screen turned off,
stop and report that: do not try to fix it. Keep device serials, IPs and Tailscale names out of every
tracked file and out of your report.

Make your own worktree for commits:
`git fetch -q; git worktree add -b k1740-phone C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1740-phone origin/master`;
probe tools in `.claude/probes/K1740/` there (`git add -f` tools only, never outputs); copy what you need
from the untracked kits in the main checkout's `.claude/probes/`. Phone timings do not need the desktop's
perf lock; do not take it, and do not run `npm test`. Keep your context small: long output to a file,
read at most 40 lines; never read a json, log or trace whole. Never push, never edit LEDGER.md. Helpers
on sonnet, mechanical work only. Commit WIP within 30 minutes and every 30 minutes after.

## Stop rule

Stop when the four measurements are reported or after 1.5 h of wall clock, whichever first. On stopping:
commit, append `## Handoff` here, commit, and report in under 40 lines: the tables (median and range, n),
the build stamp, what could not be measured and why, the screenshot's path; then `Ledger items` and the
handle fields.

## Handoff

2026-12-09, 23:01-23:45, claude session 01SUPGULDxvE5gKXozfaFaFG (agent). All four measured; my tab is closed, Levi's
12 tabs untouched, levi.dev storage key sizes identical before and after, phone lock released. Live build
`P4 v0.4.0 0b48c21 2026-12-10 06:57`. Kit: `.claude/probes/K1740/k1740.mjs` (raw CDP on the page websocket of a tab
opened with `Target.createTarget`: Chrome Android refuses `PUT /json/new`, and puppeteer 25 never sees page targets
there) plus `batch.ps1`; outputs in `.claude/probes/K1740/out/` (untracked).

Phone facts: 411x753 @ 2.625 (822x1506 drawing buffer); the gf compile worker fails (no
KHR_parallel_shader_compile), so the 12 gf programs compile on the main thread; no GPU timer (`timed` false);
`gl.finish()` returns in 0 ms and fence status arrives ~270 ms late, so GPU time is a 1x1 `readPixels` after each
frame (it serializes CPU and GPU: a proxy, read it as relative). Thermal status 0 at the start, 1 from about 23:30.

- First picture, warm (n=5, s from navigation): A_4 gf first pass 1.62 (1.36-1.75), loader gone 1.82 (1.51-1.97);
  A_4 today 1.25 (1.23-1.32); daily gf 1.49 (1.47-1.67) / 1.66 (1.59-1.85); daily today 1.35 (1.29-1.36).
  gf compileFirstMs 19-28 ms warm. First load of tonight (state unknown, programs evidently cached): A_4 gf
  2.76 / 2.87, A_4 today 1.38, daily gf 1.61 / 1.79, daily today 1.20.
- Cold (no restart, no data clearing): every shader source salted with a never-taken branch inside `main()` (a
  `#define` salt does NOT miss: ANGLE's preprocessor drops it, c1-c4 were cache hits). A_4 gf (n=3): first pass
  3.35 (3.15-4.38) but loader gone 37.1 (36.7-54.3): one `getShaderParameter` on a 178-char fullscreen vertex
  shader blocked the main thread 23.3 s (the GPU process draining the queued gf compiles), ~32 s of sync GL
  waits in all. Daily gf (n=1) 3.14 / 34.5. Today cold: A_4 12.8, 11.2 (n=2), daily 10.3 (n=1); its waits 5.1 +
  3.4 s. Warm loads beside them (hot phone): gf 2.55-2.83, today 1.51-1.66.
- gf pass time, forced full pass every frame (continuous + redraw), ABBA: one pass (halves off) frame mean 51.6,
  51.6 ms vs two passes 54.6, 55.5 (rest); passes/s 18.7 vs 18.25 (n=4 each); serialized GPU block p50 57.3, 58.0
  vs 64.4, 65.4 ms rest, 59.6, 60.2 vs 66.1, 66.5 mid-drag. One pass is ~7 ms (~11%) cheaper per frame on the
  Pixel; frame pacing mid-drag is ~50 ms either way. CPU encode 0.1-0.4 ms. Today's renderer under the same
  forced redraw: 118 ms frames, block 129-132 ms.
- Drag rate (K1369 drag as CDP touch into my tab; grab confirmed by the 3rd move), interleaved, n=3: gf sim/wall
  0.35 (0.28-0.54), 20.4 fps, builds/s 8.3 (8.0-9.2), main 17.1 ms/f; today 0.28 (0.27-0.37), 8.4 fps,
  builds/s 8.1, main 42.2 ms/f. Both fell run by run with heat.
- Screenshot: `out/A4_gf_rest_1080x1977.png` (the capture was 1080x2125; the 148 rows past the viewport were a
  flat 250,250,248 strip, K514, cropped off).

Next: the coordinator files the findings (the cold gf main-thread block is the big one).
