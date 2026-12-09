# K1749 stage 1: the loader blinks off and on during a cold load

K1456 S8 (branch `k1456-s8`, handoff in `docs/design/K1456_S8_brief.md` there; tools
`.claude/probes/K1456/s8/`: `fc8.mjs`, `run8.ps1`, `blink.ps1`, `sheet.mjs`) found, on master and on the
compile-gate branch alike: on a cold load `beginSettle`'s `loader.hide()` (`src/app/lifecycle.ts`, about
line 328) tears down the boot loader at 0.66 to 1.0 s and the lifecycle shows it again about 300 ms later.
When the boot loader's worker has already drawn its first frame this is a visible blink of 140 to 410 ms
(8 of 18 cold A_4 loads under `rp=gf`). Sheets: `.claude/worktrees/k1456-s8/.claude/probes/K1456/s8/out/sheets/`
(`a3_early.png`, `b3m_blink.png`).

## This stage

Confirm the cause from the code and one capture, then fix it: from the boot loader's first frame until the
first picture of the maze, the loader is never hidden and shown again (one continuous loader, its
animation not restarted). Cover `rp=gf` and the default renderer, a cold and a warm load, the daily (bare
URL has an intro: read `.claude/rules/probes.md`) and a design link.

**Checks:** 12 cold loads under `rp=gf` on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and 6 without `rp=gf`,
frame capture from load to the first picture: 0 blinks, no blank frame after the loader's first frame, the
trefoil's motion continuous (view the frames yourself); the first picture no later than master (median,
same hour); warm return no slower; the loader still hides normally once the picture is up, and still shows
for a rebuild (a seed change in the panel); `npm test` and `npm run build` green; pins moved named.

**Done:** the checks hold. Otherwise report what failed; nothing lands.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1749-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1749-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Copy
the S8 tools you need from branch `k1456-s8` (`git show k1456-s8:<path>`) into `.claude/probes/K1749/`.
Ports 5985 to 5989. Another agent (K1456 S9) is editing `src/render/gpu_field/`: stay in `src/app/`,
`src/ui/loader.ts` and `main.ts`.

**The perf lock is shared and goes stale at 30 minutes:** hold it at most 20 minutes at a time
(`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never delete
another owner's lock. `npm test` runs outside the lock only while you hold no timing batch.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace or capture whole. Read
code ONLY through the shell; the Read tool only just before an Edit, and for images. Wait for a batch
inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit
WIP at every milestone, the first within 30 minutes (`git add -f` for probe tools, never outputs). Never
push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical
work only.

## Stop rule

Stop when Done holds or after 1.5 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 40
lines: verdict first, the cause, the change, each check's numbers, the frame paths, pins moved; then
`Ledger items` and the handle fields.
