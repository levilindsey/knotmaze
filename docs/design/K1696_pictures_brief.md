# K1696: the owed pictures, captured on today's master (capture only)

Mechanical capture work, rp=gf. **No src edits, no diagnosis, no fixes.** Levi is asked about looks only with
pictures; these places have waited for theirs. Master has moved since each was recorded (K1636 moved mazes,
K1604 s17, K1688 shadow gaps, K1687), so each may have moved or gone: say so plainly, never guess.

Tools: `.claude/probes/K1687/s1/` (`cap.ps1`, `crop.py`, `scene_at.py`) and `.claude/probes/K1688/s2/`
(`cap.ps1`, `sheet2.py`) on master; the maze names (A_3, A_4, A_6 ...) and their links are in those tools.

## Places (capture pixels as recorded; device scale 2)

1. K1646: A_6 (2153,676), "a small closed ring alone inside a thread".
2. K1646: A_3 (875,614), "a stray speck inside a thread".
3. K1640: A_4 (1838,661), junction j120, "a 1 px spike about 4 px long past a tight corner".
4. K1641: A_4 (1075,1437), crossing q48, "one stroke-edge column softens".
5. K1626: A_6 junction J12 (find its pixel from the scene: `scene_at.py` or the junction list), "the one
   place the arm rule visibly worsens".
6. K1646 (K1586): the two small eye loops with a short missing border: A_4 crossing x190 and A_3 crossing x14
   (find their pixels from the scene).

## This stage

1. Capture A_3, A_4 and A_6 on today's master, default settings (shadow gap), frozen as the tools do
   (`&snd=none`, wait for `__knotGf.stats.passes > 0`), each under the perf lock.
2. For each place: a x3 crop (about 144 px of capture) and a x8 crop (about 56 px), the x8 window marked on
   the x3 by a thin red square, composed side by side into one PNG per place:
   `.claude/probes/K1696/out/place<N>.png` (untracked). If the recorded pixel shows nothing of the described
   kind, look within 60 px for it (the maze may have shifted a little) and say what you did; if the maze has
   moved wholly (a different layout there), say "moved" and capture the pixel anyway.
3. View every picture yourself. For each write one line: the pixel used, and what the picture shows in plain
   words (present as described / not visible / moved), observed only.
4. **Done:** eight pictures (place 6 is two) and their lines in `.claude/probes/K1696/notes.md`.

## Done report

A table: place, item, pixel used, present / not visible / moved, one plain sentence. The folder's path. Then a
`Ledger items` list.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1696-pics C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1696-pics origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/K1696/`. Another agent works on
`src/render/gpu_field/tables.ts` at the same time (ports 5870 to 5874): yours are ports 5860 to 5864, and
every capture goes under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's lock).

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; Get-Content ranges of at most 60 lines; never read a json, a log or a capture whole (crops only).
Read code ONLY through the shell (Select-String, Get-Content ranges).

Real-time Chrome only (never `--virtual-time-budget`); refuse a busy port and check the listener is your
build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and
Chromes and delete your preview build directories under `$env:TEMP` before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit your tools
and notes (`git add -f` for probe tools, never their outputs), the first commit within 30 minutes. Never push,
never bare `git stash`, never edit LEDGER.md, never touch the phone.

## Stop rule

Stop when Done holds or after 1 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit, and report as under Done report.
