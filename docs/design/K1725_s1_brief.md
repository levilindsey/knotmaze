# K1725 stage 1: the page says which renderer draws, and why

Levi opened `https://levi.dev/knotmaze/?4.FGH1HtvQeDjm6e4BII&rp=gf` in the Claude Android app's in-app
browser (2026-12-07) and got today's renderer with its broken borders; the desktop draws gf. That view does
not appear in Chrome's DevTools, so `__knotGf.stats.fallback` cannot be read there. Nothing on the page says
whether gf is still compiling or gave up. Known paths (`src/render/gpu_field/gf_app.ts` `fallback(why)`;
`src/app/context_loss.ts` `GfLossGuard`, K1468): a failed shader compile, no WebGL2, a context lost twice
while gf compiled or first drew (gf off for the tab's session), worker failures.

## This stage

1. When `rp=gf` is asked for and gf is not drawing, the page says so where a person can read it and
   screenshot it, without DevTools: one short line with the state and the reason, e.g. "New renderer:
   compiling, 42 s" / "New renderer off: <reason>" (the reason is the `fallback(why)` text, plus the WebGL
   renderer string when one exists). Put it in the control panel next to the build line, and in the
   bottom-left stamp. Gone, or "New renderer: on", once gf draws. No change to what the canvas draws, and
   nothing shown when `rp=gf` was not asked for.
2. Check every path writes it: force each (a debug query flag or a unit seam, your choice; no new codec
   param) and show the line for: compiling, compile failed, no WebGL2, context lost twice, worker failed.
3. Read, do not change: is there any path where gf is asked for, is not drawing, and `fallback` is unset
   apart from compiling (a compile that never finishes, a WebView that kills the context once, a timeout)?
   List them with file and line.

**Done:** the line shows the right state on each forced path (one screenshot each, desktop Chrome, phone
width 412 px); gone or "on" when gf draws; 0 px on the canvas against master at rest on the A_4 link
(`PRELOAD=1`, page chrome masked); `npm test`, `npm run build` green; no golden or pin re-frozen beyond text
pins you name.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1725-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1725-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1725/`. Ports 5960 to 5964. Another agent (K1424 s6) edits
`src/render/gpu_field/gf_look.ts`: stay out of it.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a capture or a shader source whole. Read code ONLY through the shell; the Read tool only on
the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); refuse a busy port and check the listener is your
build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); pixel-exact captures
under the perf lock (`scripts/perf_lock.ps1`). Kill your servers and Chromes and delete your preview build
directories and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or
recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every milestone
(`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), the change, the screenshot paths, step 3's list, what is left; then
`Ledger items` and the handle fields.

## Handoff

2026-12-07, 18:44-19:58, branch `k1725-s1` (worktree `.claude/worktrees/k1725-s1`), commits 1960c0f45 and
b8f098c5b on 16758f9b6. Done holds: landable.

**The change.** `src/render/gpu_field/gf_status.ts` (new) holds the page's one status under rp=gf and its line:
"New renderer: loading, N s", "compiling, N s (r/i programs)", "ready, waiting for the reveal to end, N s",
"New renderer: on", "New renderer off: <fallback(why)> · <WebGL renderer>" (the reason capped at 220 chars, one
line). It exists only after `gfStatusStart`, which `src/app/frame_loop.ts` calls under rp=gf; a 1 s tick moves
the seconds until on or off. Writers: frame_loop (start, load, and a failed import of gf_app, which on master
only logged and stayed "loading" forever), gf_app.ts (compiling at create and per poll, waiting, on at the switch,
off in `fallback()`). Readers: `src/app/stamp.ts` (a second stamp line; the stamp shows with Stats readout on)
and the panel (`setRendererNote`, `div.kp-gf` under the build line, always shown under rp=gf).
`gfx=<fault>` (a debug flag read once at load, no param, no codec change) forces each path: compile (compilePoll
fails), nogl2 (`gl()` returns null), lost (the loss guard counts in a fake store at two losses), worker (fails at
the gf worker's hello: a page at rest may post no build, so the reply path never ran), load (the import
rejects), hang (canDraw stays false). `test/render/gf_status.test.ts`: 11 tests.

**Checks.** `npm test` 266 files / 3329 tests green, `npm run build` green on b8f098c5b. Step 2, 8/8 on
b8f098c5b (`.claude/probes/K1725/status_shots.mjs`, 412x915 DSF 2, desktop Chrome, D3D11, a fresh profile per
case; the panel line equals the stamp line in each): on (104 s, "New renderer: on"), hang (compiling, 12 s),
compile, nogl2, lost, worker (each "off: <reason> · ANGLE (AMD, ... D3D11)"), load (off, no GPU: gf never
loaded), none (no line without rp=gf). 0 px: A_4, rp=gf, PRELOAD=1, at rest, master 16758f9b6 vs 1960c0f45,
same state hash 92d5c758, px 0 over24 0 max 0, control master vs master 0 px (`stills_a4.mjs`, `batch.ps1`,
under the perf lock). b8f098c5b changes only the `gfx=worker` path after 1960c0f45, so the 0 px was not re-run
on it. No golden or pin re-frozen. Untracked outputs: `.claude/probes/K1725/out/` (shots1 = 1960c0f45, shots2 =
b8f098c5b; `stills.txt` holds the PAIR lines).

**Step 3: rp=gf asked for, gf not drawing, fallback unset (apart from compiling), b8f098c5b lines.**
1. `src/app/frame_loop.ts:262-266`, the gf_app import's `.catch`: on master it only logs, so gf never draws and
   nothing on the page says why; the branch now shows "off: failed (loading its code: ...)".
2. `gf_app.ts:1171, 1174`: early returns while there is no renderer, no packed scene or no samples (transient).
3. `gf_app.ts:1229` and `1431-1432`: programs ready, the switch held while the reveal or FX tail runs; a reveal
   that never ends gives no fallback. The branch shows "ready, waiting for the reveal to end, N s".
4. `gf_app.ts:696-699` `onGlLost`: one loss, or a late one, does not fall back; gf draws nothing while the
   context is lost, and `frame_loop.ts:514` re-creates it on restore. The line reads a stale "on" meanwhile.
5. `gf_app.ts:1576-1579` `dispose()` sets `off` with no fallback (called from `frame_loop.ts:238`, no renderer
   or a kind change, and `:514`, the restore); the line can read a stale "on" until the re-create.
Not counted, gf still draws: the compile worker's failure (`gf_app.ts:384, 393`) and the gf worker's start
failure (`:419`) continue in-thread. Compiling with no end: there is no compile timeout (`canDraw`, `:1137`;
compilePoll falls back only on errors), so a K1468 cold-load loop reads "compiling" for as long as it lasts.

**Left.** No compile timeout (item above); the stale "on" during a loss or dispose (items 4, 5); the stamp line
shows only with Stats readout on (the panel line always shows); the real in-page double loss is untested (gfx=lost
forces the guard's count, not two real losses); the "Link look ×" toast overlaps the panel's version span at 412
px (cosmetic; master not checked); the 0 px check was run on 1960c0f45, not on b8f098c5b.
