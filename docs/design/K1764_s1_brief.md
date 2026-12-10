# K1764 stage 1: the Pixel's cold gf load (37 s with the main thread frozen; the old renderer took 10 to 13 s)

gf is now the only renderer (K1745 a, landed 2026-12-10). On the Pixel with a cold shader cache K1740 measured:
first gf pass at 3.3 s, but the loader goes at 37 s (34 to 54), and right after the first pass one program
status check blocks the main thread for 23 s (about 32 s of such waits per load). The phone's Chrome has no
`KHR_parallel_shader_compile` and the compile worker fails there, so all 12 gf programs compile on the main
thread. Levi: "We really need to improve this"; his target for a cold load is 12 s. Read
`docs/design/K1740_phone_brief.md` with its Handoff first (the numbers, how the cold cache was forced without
restarting Chrome, the probe `.claude/probes/K1740/k1740.mjs`), then how `src/render/gpu_field/gf_app.ts`
queues, links and polls its programs and what holds the loader (`src/ui/loader.ts`, `src/app/chrome_gate.ts`,
`gf_hold_note.ts`).

## This stage

1. From the phone's own marks (add marks if needed; on a preview build, not the live site), say which calls
   block and for how long: which program, which GL call (`getProgramParameter`, `getShaderParameter`,
   `useProgram`, the first draw), and why the loader waits 34 s after a first pass at 3.3 s. Observed, per call.
2. Fix it for a context without the parallel-compile extension, so that the maze shows as soon as the programs
   the first picture needs are ready, and the rest compile later without freezing input: for example submit and
   link only the first picture's programs before showing; the others one at a time in idle slots, or on first
   need; never ask a status that blocks while the player is looking at a live maze unless that program is
   needed now. The technique is yours. With the extension present (desktop) behaviour must not change.
3. If the first picture's own programs are what costs the time on the phone, say so with numbers and stop
   there: that is shader cost (K1456), not this stage.

**Checks:** on the Pixel, cold (K1740's method), A_4 and the daily, three loads each, before and after: time to
loader gone, the longest main-thread block after the maze shows (target: none over 1 s), time until every
program is ready; warm loads not slower (five each); a drag right after the maze shows responds (the kit's
drag). On the desktop: 0 px at rest against master on A_4 and L (K1745's `cap_a.mjs` in
`.claude/probes/K1745/a/`), cold first picture not slower (three fresh profiles each, under the perf lock), one
load with the extension hidden (`gfx=` fault or a flag you add) showing the new path draws every mode's
programs when first needed (explore, fire, the path highlight, pluck) with nothing blank; `npm test` (only
under the perf lock) and `npm run build` green; pins moved named.

**Done:** the Pixel's cold load shows the maze without a multi-second freeze after it, with the numbers above.

## The phone

Levi left it unlocked on its charger for the night. `pwsh scripts/phone.ps1 -Wireless` tunnels Chrome DevTools
and your preview ports (see its header; a tunnel may already be up: check first). Drive it ONLY through DevTools
on ONE tab you open yourself, closed when done; leave Levi's tabs alone. **Never wake, unlock, or send device
input, never restart or force-stop Chrome, never change a setting or clear data.** Scripted drags go through the
page's own hooks. If Chrome does not answer or the screen is off, do the desktop part with the extension hidden,
report the phone part as unrun, and stop. Keep device serials, IPs and Tailscale names out of tracked files and
out of your report. Phone timings do not need the desktop perf lock, but do not run them while your own desktop
build or test is running.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1764-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1764-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1764/`. Ports 5960 to 5964. Other agents are editing `gf_glsl.ts`, `gf_halves.ts`,
`gf_look.ts`, `eval.ts`, `tables.ts` (shader sources): do not touch those.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command for as long as
it takes (a busy lock is a wait, never a reason to skip a check).

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a fresh
`--user-data-dir` per cold desktop load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview builds and profiles
under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a folder that holds
a `node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at every milestone, the
first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never
outputs). Never push, never bare `git stash`, never edit LEDGER.md. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first; keep the last 40 minutes for the checks. A
compaction is not a stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here,
commit, and report in under 45 lines: verdict first (landable, yes or no, which commit), which calls blocked and
for how long, the fix, the phone table before and after, the desktop checks, pins moved, what is left; then
`Ledger items` and the handle fields.