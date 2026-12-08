# K1456 S1e hold 4 (call under scripts/perf_lock.ps1): the A_4 move with the pulse lit (mv.mjs, PRELOAD), the floor
# pass-time A/B (pt.mjs, two alternations), then, if the hold has room, A_4 fill with c2 loaded first (does c2's
# program stay in the profile cache across Chromes? in every run so far master's did and c2's did not).
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Prof, [int]$HoldMin = 24)
$t0 = Get-Date; $here = $PSScriptRoot; $m = "http://localhost:5970/m"; $c = "http://localhost:5970/c2"
$env:PRELOAD = "1"
& (Join-Path $here "s1d_px.ps1") -Part mv -Out (Join-Path $Out "mv") -Prof $Prof -M $m -B $c
& (Join-Path $here "s1d_pt.ps1") -Out (Join-Path $Out "pt") -Prof $Prof -Warm 0 -Reps 2 -M $m -C $c -CapMin 12
if (((Get-Date) - $t0).TotalMinutes -lt $HoldMin - 6) {
  & (Join-Path $here "s1e_run.ps1") -Out (Join-Path $Out "order") -Prof $Prof -Link A_4 -Look fill -Builds "c2=$c", "m=$m" -CapMin 6
  Get-Content (Join-Path $Out "order\A_4_fill.log") | Where-Object { $_ -match 'preload gf pass' } | ForEach-Object { "  " + $_.Trim() }
} else { "$(Get-Date -Format HH:mm:ss) SKIP order check" }
$global:LASTEXITCODE = 0
