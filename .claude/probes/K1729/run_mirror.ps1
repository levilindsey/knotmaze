# K1729 s1: the CPU mirror's whole thread area for one link and one membership mode, then its free-end census.
#   pwsh run_mirror.ps1 -Cap <capDir>\<name> -Tag <tag> -Out <dir> [-HomeOn] [-KRetry] [-Up 4]
# -HomeOn = gfh=1's membership (scan.mts HOME_ON=1), -KRetry = its corner retry (tables.ts GF_KRETRY; gfh=1 turns it
# on unless gfk=0). Writes <Out>\<tag>_<i>.bin (dsf8 strips 380..2880 x 1700..4300), <Out>\mir_<tag>.png and
# <Out>\ends_<tag>.json/.txt (ends.py, minlen 8, the same box as step 1's mirror census).
param([Parameter(Mandatory)][string]$Cap, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Out,
      [switch]$HomeOn, [switch]$KRetry, [int]$Up = 1)
# -Up 4: a dsf2 capture scanned at dsf8 (scan.mts UP, ends.py CS)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:HOME_ON = if ($HomeOn) { '1' } else { '0' }
$env:GF_KRETRY = if ($KRetry) { '1' } else { '0' }
$env:UP = "$Up"; $env:CS = "$Up"
$bins = @()
foreach ($i in 0..3) {
  $y0 = 1700 + 650 * $i
  $f = Join-Path $Out "$($Tag)_$i.bin"
  node --experimental-transform-types --no-warnings --import ./ts_hook.mjs scan.mts $Cap 380 $y0 2880 ($y0 + 650) $f
  if ($LASTEXITCODE -ne 0) { throw "scan $i failed" }
  $bins += $f
}
python inkpng.py (Join-Path $Out "mir_$Tag.png") @bins
python ends.py (Join-Path $Out "mir_$Tag.png") "$Cap.json" (Join-Path $Out "ends_$Tag.json") 380 1700 2880 4300 100 8 > (Join-Path $Out "ends_$Tag.txt")
exit 0
