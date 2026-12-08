# K1725 s1: the locked batch: the status shots on the branch build, then the A_4 0 px check (master, branch, master).
param([string]$Out = "$env:TEMP\k1725out")
$wt = "C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1725-s1"
Set-Location $wt
New-Item -ItemType Directory $Out -Force | Out-Null
node .claude/probes/K1725/status_shots.mjs http://localhost:5960 "$Out\shots" "$env:TEMP\k1725prof\shots" *> "$Out\shots.txt"
$env:LINKS = "A_4"; $env:RENDERERS = "gf"; $env:PRELOAD = "1"
node .claude/probes/K1725/stills_a4.mjs "$Out\stills" "$env:TEMP\k1725prof\stills" m=http://localhost:5961 b=http://localhost:5960 m2=http://localhost:5961 *> "$Out\stills.txt"
"done $(Get-Date -Format HH:mm:ss)" | Out-File "$Out\done.txt"