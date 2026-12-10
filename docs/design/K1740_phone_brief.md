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
