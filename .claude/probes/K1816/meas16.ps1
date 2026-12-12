# K1816: the stage's measurement, each part its own perf-lock hold (each under 25 min):
#   1. A_4 drag, 2. L drag (t16.ps1: interleaved rounds on the kept profile after a warm-up load per build),
#   3. cold first picture (run16.ps1 -What cold: a fresh profile per load), 4. 0 px at rest (run16.ps1 -What rest).
# Builds in $env:TEMP\k1816-prev, mapped by -Map (e.g. m=m0,h=w1,w=w2). Outputs under -Out (untracked).
#   pwsh -File meas16.ps1 -Out <dir> -Map m=m0,w=w2 [-Parts drag-a4,drag-l,cold,rest] [-Rounds 3] [-Port 5961]
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Map, [string[]]$Parts = @("drag-a4", "drag-l", "cold", "rest"),
  [int]$Rounds = 3, [int]$Port = 5961)
$kit = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $kit "..\..\..")).Path
$lock = Join-Path $repo "scripts\perf_lock.ps1"
$restMap = (($Map -split ",") | Where-Object { $_ -match "^(m|w)=" }) -join ","
foreach ($part in @($Parts | ForEach-Object { $_ -split "," } | Where-Object { $_ })) {
  $o = Join-Path $Out $part
  $cmd = switch ($part) {
    "drag-a4" { "& '$kit\t16.ps1' -Out '$o' -Map '$Map' -Rounds $Rounds -Warm -Port $Port" }
    "drag-l" { "& '$kit\t16.ps1' -Out '$o' -Map '$Map' -Rounds $Rounds -Warm -Port $Port -Query '3.FCBQ1H6L4-6NPbeg8HHN09w'" }
    "cold" { "& '$kit\run16.ps1' -What cold -Out '$o' -Map '$restMap' -Rounds $Rounds -Port $Port" }
    "rest" { "& '$kit\run16.ps1' -What rest -Out '$o' -Map '$restMap' -Rounds $Rounds -Port $Port" }
  }
  "=== $part $(Get-Date -Format HH:mm:ss)"
  pwsh -NoProfile -File $lock -Owner "claude K1816 agent" -What "K1816 $part ($Map)" -MaxWaitMin 90 -Cmd $cmd 2>&1
}
"=== done $(Get-Date -Format HH:mm:ss)"
