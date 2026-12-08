# K1733 s1: every still of the stage in one perf-lock hold (run it through scripts/perf_lock.ps1 -Cmd).
#   pwsh run_all.ps1 <outRoot> <profM> <profF> <mBase> <dBase> <fBase>
# zoomed A_4 at the hook (Levi's view: ZOOM=1115,250,2,-80) for d and f, then A_4, S7 and L unzoomed for m, d and f.
param([string]$O, [string]$PM, [string]$PF, [string]$M, [string]$D, [string]$F)
$ErrorActionPreference = "Continue"
$cap = Join-Path $PSScriptRoot "cap.mjs"
$env:PRELOAD = "1"
$env:LINKS = "A_4"; $env:ZOOM = "1115,250,2,-80"
node $cap "$O\z1" $PF "d=$D" "f=$F"
Remove-Item Env:ZOOM
$env:LINKS = "A_4,S7,L"
node $cap "$O\u" $PM "m=$M"
node $cap "$O\u" $PF "d=$D" "f=$F"
