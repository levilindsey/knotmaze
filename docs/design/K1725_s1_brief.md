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
