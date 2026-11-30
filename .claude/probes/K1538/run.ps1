# K1538 s1: one build's pluck captures (link A: two threads; A_4: one), each load's whole output in a log.
#   pwsh .claude/probes/K1538/run.ps1 -Port 5820 -Tag m [-Extra NOPL,OLD] [-Suffix "&pgh=0&psh=0"] [-Only A]
# Out: .claude/probes/K1538/out/<Tag>_A/c<chain>k<ctrl>/, <Tag>_A4/..., logs beside them. Run it under the perf lock.
# -Extra OLD shoots today's renderer (pluckshot GF=0); -Suffix appends link keys (pgh=0&psh=0: no ghost, no sheen).
param([int]$Port = 5820, [string]$Tag = "m", [string]$Extra = "", [string]$Profile = "$env:TEMP\k1538-prof-a",
  [string]$PlucksA = "0:10,3:6", [string]$PlucksA4 = "1:8", [string]$Phases = "0.08/0.35", [string]$Suffix = "",
  [string]$Only = "")
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
Set-Location $root
$out = Join-Path $PSScriptRoot "out"
$env:PHASES = $Phases
if ($Extra -match "NOPL") { $env:NOPL = "1" } else { Remove-Item Env:NOPL -ErrorAction SilentlyContinue }
if ($Extra -match "OLD") { $env:GF = "0" } else { Remove-Item Env:GF -ErrorAction SilentlyContinue }
$fail = 0
foreach ($r in @(@("A", "3.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1$Suffix", $PlucksA), @("A4", "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1$Suffix", $PlucksA4))) {
  if ($Only -and $r[0] -ne $Only) { continue }
  $env:PLUCKS = $r[2]
  $dir = Join-Path $out "$($Tag)_$($r[0])"
  $log = "$dir.log"
  "$(Get-Date -Format T) $Tag $($r[0]) plucks $($r[2])"
  node (Join-Path $PSScriptRoot "pluckshot.mjs") "http://localhost:$Port" $dir $Profile $r[1] *> $log
  if ($LASTEXITCODE -ne 0) { $fail++; "FAIL $($r[0]): $(Get-Content $log -Tail 5 | Out-String)" } else { Get-Content $log | Select-String "hash|pluck |stamp" | ForEach-Object { "  $_" } }
}
exit $fail
