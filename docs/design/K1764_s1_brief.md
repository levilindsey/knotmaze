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
## Handoff

K1764 s1, 2026-12-10, a Claude subagent (Opus). Branch `k1764-s1`, worktree `.claude/worktrees/k1764-s1`; the
fix is ff6be2026 (on 6412dfb90); the commits after it are probe tools only. Probes and rows: `.claude/probes/K1764/`
(`k1764.mjs` phone driver, `batch.ps1`, `desk.ps1`, `nokhr_modes.mjs`; rows in `out/rows.jsonl`, untracked).

**What blocks (Pixel, cold, no KHR_parallel_shader_compile).** The PowerVR driver compiles a program at its FIRST
DRAW; the next synchronous query waits for it, so the time lands on whichever status read comes next. Timed with
getError around each program's first draw (finish() is only a flush in Chrome and read 0), cold A_4: f134556
15.7 s at 2.8 s, f133790 13.8 s at 18.5 s, f38677 2.7 s at 32.3 s, every other program under 0.05 s (about 32 s
in all, every one of them before the maze showed at 36.1 s: these are the first picture's own programs; that row's
getError brackets serialise the costs, so its shown is later than the plain rows'). On master the victim is getShaderParameter(v178, COMPILE_STATUS) at 2-3 s (15-24 s), all 12 programs are
ready at shown, and the rest set's first draw after the reveal freezes the page again (17.5 s at 31.4 s, drag row).
On the change the victims are getProgramParameter(f38677, LINK_STATUS) at about 2.2 s (16-29 s) and f1645's (2-3 s),
both before the maze shows.

**The fix (gf_pass.ts, gf_app.ts; only when the context has no KHR, or `gfx=nokhr`).** The queue compiles the
routed set's full programs, then the tier its cells want, and nothing else until a set is routed (12 programs to 2
on a plain load). After the first draw a program not needed now waits for an idle slot (no input for 2 s) and is
issued behind a fence and a flush. A drawn reveal form stands in for its rest form (with no reveal running it draws
the rest picture), so the rest set never compiles on a plain load: that removed the post-reveal freeze. The compile
worker is skipped without KHR. `gfx=nokhr` forces the path on the desktop. With KHR nothing changes (every new
branch is `khr === false`).

**Phone (Pixel, cold per K1740: salted sources; times from navigation).**
Before = 93422ebc5+ (master plus the compile marks), after = ff6be2026. Interleaved rows (B, C, B, C...) share
the phone's heat; the separate batches climbed 20 -> 35 s within each batch on either build.

| | before | after |
|---|---|---|
| cold A_4, interleaved: loader gone | 20.3 / 21.9 / 30.7 s | 19.7 / 27.0 / 29.1 s |
| cold A_4 and daily, separate batches | A_4 26.4 / 20.7 / 20.7, daily 20.6 / 20.8 / 21.2 (first, cool) | A_4 23.6 / 34.1 / 31.3, daily 29.2 / 32.5 / 29.7 |
| longest block after shown | 17.5 s at 31.4 s (the rest set's first draw after the reveal, drag row) | 0.12-0.30 s on every row, drag included |
| every program ready | 12/12 at shown (20.8-30.8 s) | the 2 the picture needs at shown; others compile when wanted |
| warm A_4, interleaved x5: shown / pass1 | 2.11-2.66 / 1.86-2.19 s | 2.10-2.43 / 1.98-2.26 s |
| warm daily, interleaved x5: shown | 1.56-1.78 s | 1.48-1.55 s |
| drag right after shown (cold A_4) | a 17.5 s freeze at 31.4 s | grabbed at moves 3 and 30, max gap 0.30 s |

**Desktop (one perf-lock hold, 03:06-03:18; the lock was busy 02:00-03:06).** `npm test` green (265 files,
3347 tests) and `npm run build` green on ff6be2026's tree. cap_a against master 78dd71d1a: A_4 0 px in all three
views (pre, on, nogold; masked and unmasked). L: master captured, the change's L hit cap_a's 8-minute cap: UNRUN.
UNRUN for time: the cold first picture (r11, three fresh profiles each) and the `gfx=nokhr` modes load
(`nokhr_modes.mjs`: look, explore, fire, khr, committed, no result recorded). Rerun them with
`desk.ps1 -Part cold|modes` (builds named by SHA under one -Root; serve the change on 5962 for modes).

**Pins moved.** `test/render/gf_status.test.ts`: the fault list gained `nokhr`.

**Left.** (1) The first picture's own programs cost the cold load: f134556, f133790 and f38677 take 15.7, 13.8
and 2.7 s at first draw on the Pixel, so the loader goes at 20-30 s. That is K1456's (cheaper first programs),
not the queue's. (2) A mode the player switches to later (explore, fire, the rest set after a
link change) compiles when wanted: its first draw blocks on the Pixel for seconds (allowed by the brief: needed
now; not measured on the phone). (3) Pending err1282 (INVALID_OPERATION) before the first draws of f1678,
f134556, f1645 and f460, not attributed. (4) Phone heat climbs within a batch (shown 20 -> 30 s over three cold
loads on either build); compare only interleaved rows.

### Second round (2026-12-10, 03:20-04:35): the desktop checks left unrun

Rebased onto origin/master 692347c52 (K1424 s7; no overlap). The fix is now e127d462b; the branch's src equals it.
Tool: `.claude/probes/K1764/s2hold.ps1 -Hold A|B` (two perf-lock holds; outputs in `out/s2/`, untracked).
- npm test on the rebased branch: 265 files, 3347 tests passed; npm run build green.
- cap_a on L, master 692347c52 vs e127d462b: 0 px in pre, on and nogold, masked and plain (A_4 was 0 px in
  round one). Desktop with KHR is unchanged.
- Cold first picture with KHR (r11, fresh profile per load, interleaved), shown: master 21.43 / 21.27 / 18.99 s,
  change 20.50 / 21.15 / 19.69 s. Not slower.
- `gfx=nokhr` modes load (nokhr_modes.mjs, change on 5962): look (the path highlight after four moves, a pluck),
  explore (the thread reveal after a walk, a pluck) and fire (walk, wait) all draw, nothing blank. I looked at each
  still (`out/s2/modes/*.jpg`, `sheet.jpg`). The probe's one FAIL is look/rest "+0 passes": the on-demand loop
  draws nothing at rest, and the probe's ready wait read the removed loader as "none" and ran to its 180 s cap. The
  still is drawn. Without KHR each mode compiles only its routed set (l1 for look, l0 for explore and fire, 4 programs).
  With KHR all 16 programs compile, as on master.
- err1282: errscan.mjs (KHR hidden, a real getError after every WebGL call, A_4 cold) finds 0 GL errors on master
  (28,756 calls) and on the change (18,953 calls). So the Pixel's pending INVALID_OPERATION comes from its driver
  and does not reproduce on the desktop. Whether master has it on the Pixel was not run; it stays a residual.
