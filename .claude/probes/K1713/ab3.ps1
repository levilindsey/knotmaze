# K1713 s1 follow-up: q3 (per-second builds, bakes, pulses, asleep) on A_4 border, master 5961 / fix 5962 alternating x2,
# into q3_ab_<port>_<n>.log. Run under scripts/perf_lock.ps1.
$d = $PSScriptRoot
Set-Location $d
$n = 0
foreach ($pt in 5961, 5962, 5961, 5962) { $n++; node q3.mjs $pt "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&tlk=border&rp=gf" *> "$d\q3_ab_${pt}_$n.log"; "port $pt run $n exit $LASTEXITCODE $(Get-Date -Format HH:mm:ss)" }
