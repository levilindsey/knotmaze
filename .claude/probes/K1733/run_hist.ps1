# K1733 s1 step 2's history: the hook (A_4, Levi's zoom) on master without gfh=1, and before K1701 (834d93173) with
# and without it. Run through scripts/perf_lock.ps1 -Cmd.   pwsh run_hist.ps1 <outRoot> <profM> <profB> <mBase> <bBase>
param([string]$O, [string]$PM, [string]$PB, [string]$M, [string]$B)
$ErrorActionPreference = "Continue"
$cap = Join-Path $PSScriptRoot "cap.mjs"
$env:PRELOAD = "1"; $env:LINKS = "A_4"; $env:ZOOM = "1115,250,2,-80"
$env:XQ = "&gsh=shadow"; node $cap "$O\h" $PM "m0=$M"
$env:XQ = "&gfh=1&gsh=shadow"; node $cap "$O\h" $PB "b1=$B"
$env:XQ = "&gsh=shadow"; node $cap "$O\h" $PB "b0=$B"
