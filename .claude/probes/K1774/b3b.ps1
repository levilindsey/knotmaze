# K1774 s3 batch B1 (under scripts/perf_lock.ps1): cap_a stills (pre, on = after a 22-move walk, nogold) of L, D_1 and
# the daily: master twice (b, c: the control) and mine (z). Out: K1745/a/out/k1774s3_1 (untracked).
param([string]$Z = "eee2ea0bd", [string]$M = "c817a3186")
$R = Join-Path $env:TEMP "k1774-sm"
& (Join-Path $PSScriptRoot "..\K1745\a\cap_a.ps1") -Root $R -Tags "b=$M,c=$M,z=$Z" -Port 5972 -Links "L,D_1,daily" -OutName k1774s3_1 -CapMin 18 *> (Join-Path $env:TEMP "k1774s3_b1.txt")
Get-Content (Join-Path $env:TEMP "k1774s3_b1.txt") | Select-String -Pattern "px|MISSING|KILLED|refused|serves" | ForEach-Object { $_.Line.Substring(0, [Math]::Min(160, $_.Line.Length)) }
