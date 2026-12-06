# K1684 phone sitting (k1684_phone.ps1, from K1369 s4's k1369s4_phone.ps1): one blocking call. The kit's read-only
# readiness check (waits up to -WaitReady min; never wakes, unlocks, rotates or touches the phone), the phone lock
# (waits inside this call), the K156 pass started A/A on one build (built once into out/pass/builds/<sha>),
# k1684_phone.mjs on the cells, then the pass's cleanup and the lock's release whatever happened.
#   pwsh -NoProfile -File .claude/probes/K1684/k1684_phone.ps1 -Sha <commit> -Label s1 [-Reps 3] [-WaitReady 30]
#     [-Cells "cold,A4:today,A4:gf4,A4:gf0,L:today,L:gf4,L:gf0"]   (see k1684_phone.mjs's header)
# Output: .claude/probes/K1684/out/k1684_<label>.json (untracked) and the console lines.
param([Parameter(Mandatory = $true)][string]$Sha, [Parameter(Mandatory = $true)][string]$Label, [int]$Reps = 3,
  [string]$Cells = "cold,A4:today,A4:gf4,A4:gf0,L:today,L:gf4,L:gf0", [int]$WaitReady = 30, [int]$MaxWaitMin = 20)
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$lockDir = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\agents"   # the main checkout's lock scripts (run, never written)
$owner = "K1684 phone agent (claude session 09c7a672)"
$out = Join-Path $PSScriptRoot "out\pass"
$pass = Join-Path $repo "scripts\phone_pass.ps1"
function Say($m) { Write-Host "$(Get-Date -Format HH:mm:ss) $m" }
& pwsh -NoProfile -File $pass -Phase check -AllowChrome -WaitReady $WaitReady
if ($LASTEXITCODE -ne 0) { Say "phone not ready (check exit $LASTEXITCODE); no run"; exit 3 }
& pwsh -NoProfile -File (Join-Path $lockDir "phone_lock_take.ps1") -Owner $owner -What "K1684 phone sitting (K1369 drag, K1684 chanPool, K1689 rest, K1456 cold)" -MaxWaitMin $MaxWaitMin
if ($LASTEXITCODE -ne 0) { Say "no phone lock; no run"; exit 4 }
$code = 0
try {
  & pwsh -NoProfile -File $pass -Phase start -Base $Sha -Head $Sha -Out $out -AllowChrome -PortRange "5481-5489" -Reps 1 -WaitReady $WaitReady
  if ($LASTEXITCODE -ne 0) { Say "pass start failed (exit $LASTEXITCODE); see $out\logs"; $code = $LASTEXITCODE }
  else {
    & node (Join-Path $PSScriptRoot "k1684_phone.mjs") (Join-Path $out "config.json") $Label $Cells $Reps $owner
    Say "probe exit $LASTEXITCODE"
  }
} finally {
  & pwsh -NoProfile -File $pass -Phase cleanup -Out $out
  Say "cleanup exit $LASTEXITCODE"
  & pwsh -NoProfile -File (Join-Path $lockDir "phone_lock_release.ps1") -Owner $owner
}
exit $code
