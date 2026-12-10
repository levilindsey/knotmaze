# K1456 S16 follow-up, one lock hold of at most -BudgetMin: runs the next unfinished steps in priority order
# (builds, drag on A_4, D_1's two missing captures, cold a4 pairs, cold dy pairs), starting a step only when its
# estimate fits the budget. A step's marker in out\h11-done\ skips it on the next hold. Re-run under the lock until "all done".
param([int]$BudgetMin = 19, [switch]$NoDaily, [string]$EndAt = "")  # -EndAt yyyy-MM-ddTHH:mm: start no step that would end after it
$t0 = Get-Date
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16'; $B = 'C:\Users\lsl\AppData\Local\Temp\k1456s16-b'; $O = "$W\.claude\probes\K1456\s16\out"; $D = "$O\h11-done"
New-Item -ItemType Directory $D -Force | Out-Null
function Log($m) { "$(Get-Date -Format HH:mm:ss) +$([int]((Get-Date) - $t0).TotalSeconds) s $m" | Out-File -Append "$O\h11.log" }
$cold = { param($lk, $i, $pair) & "$W\.claude\probes\K1456\s11\r11.ps1" -Root $B -Port 5962 -Tags 'm=3430eaa95,s=19b132b54' -Runs $pair -Out "$O\cold11-$lk-$i" -Cap 120 -Stamp 'm=3430eaa,s=19b132b' *> "$O\h11-cold-$lk-$i.log" }
$steps = @(
  @{ id = 'build'; est = 1; run = { foreach ($ref in '3430eaa95', '19b132b54') { if (-not (Test-Path "$B\$ref\index.html")) { pwsh -NoProfile -File "$W\scripts\preview.ps1" -Ref $ref -Root $B -BuildOnly *> "$O\h11-build-$ref.log" } } } },
  @{ id = 'drag'; est = 12; run = { & "$W\.claude\probes\K1456\s10\drag10.ps1" -Root $B -Tags 'm=3430eaa95,s=19b132b54' -Out "$O\drag11" -Port 5961 -Rounds 3 -WarmCapS 150 -Prof "$env:TEMP\k1456s16-prof-drag" *> "$O\h11-drag.log" } },
  @{ id = 'd1'; est = 8; run = { & "$W\.claude\probes\K1456\s13\cap13.ps1" -Root $B -Tags 'm2=3430eaa95,r=19b132b54' -Port 5960 -Links 'D_1' -CapMin 8 -OutName s16LD *> "$O\h11-d1.log" } },
  @{ id = 'a4-0'; est = 3; run = { & $cold 'a4' 0 'm:a4,s:a4' } },
  @{ id = 'a4-1'; est = 3; run = { & $cold 'a4' 1 's:a4,m:a4' } },
  @{ id = 'a4-2'; est = 3; run = { & $cold 'a4' 2 'm:a4,s:a4' } },
  @{ id = 'dy-0'; est = 3; run = { & $cold 'dy' 0 'm:dy,s:dy' } },
  @{ id = 'dy-1'; est = 3; run = { & $cold 'dy' 1 's:dy,m:dy' } },
  @{ id = 'dy-2'; est = 3; run = { & $cold 'dy' 2 'm:dy,s:dy' } }
)
foreach ($s in $steps) {
  if (Test-Path "$D\$($s.id)") { continue }
  if ($NoDaily -and $s.id -like 'dy-*') { Log "$($s.id) dropped (-NoDaily)"; continue }
  if ((((Get-Date) - $t0).TotalMinutes + $s.est -gt $BudgetMin) -or ($EndAt -and (Get-Date).AddMinutes($s.est) -gt [datetime]$EndAt)) { Log "$($s.id) deferred: budget"; "deferred"; exit 0 }
  Log "$($s.id) start"; & $s.run; Log "$($s.id) done"; New-Item -ItemType File "$D\$($s.id)" -Force | Out-Null
}
Log "all done"; "all done"
