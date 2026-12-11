# K1774 s3 batch B1b (under scripts/perf_lock.ps1): what the 18- and 8-minute caps of b3b and b3c cut off. Explore
# (A_4 &xp=threads) of mine (z) with master (b) as the reference, then the daily: master twice (b, c: the control)
# and mine (z). cap_a stills: pre, on = after the walk, nogold.
param([string]$Z = "1e1b9f86a", [string]$M = "c817a3186", [int]$XMin = 7, [int]$DMin = 12)
$R = Join-Path $env:TEMP "k1774-sm"; $cap = Join-Path $PSScriptRoot "..\K1745\a\cap_a.ps1"
$env:XQ = "&xp=threads"
& $cap -Root $R -Tags "b=$M,z=$Z" -Port 5972 -Links "A_4" -OutName k1774s3_x2 -CapMin $XMin *> (Join-Path $env:TEMP "k1774s3_bx2.txt")
$env:XQ = $null
Get-Content (Join-Path $env:TEMP "k1774s3_bx2.txt") | Select-String -Pattern "px|MISSING|KILLED|refused|serves" | ForEach-Object { "x " + $_.Line.Substring(0, [Math]::Min(160, $_.Line.Length)) }
& $cap -Root $R -Tags "b=$M,c=$M,z=$Z" -Port 5972 -Links "daily" -OutName k1774s3_d -CapMin $DMin *> (Join-Path $env:TEMP "k1774s3_bd.txt")
Get-Content (Join-Path $env:TEMP "k1774s3_bd.txt") | Select-String -Pattern "px|MISSING|KILLED|refused|serves" | ForEach-Object { "d " + $_.Line.Substring(0, [Math]::Min(160, $_.Line.Length)) }
