# K1643 s11: settled screenshots of A and D, master (5850) twice (the control) and the candidate (5851) once, through
# scripts/diag_screenshot.mjs (headed, real GPU, real time, a throwaway profile per run), then the pixel differences
# (pixdiff.ps1): candidate vs master, and master vs master. In-thread physics (phw=0: one state per load), flow off,
# no sound. Needs serve.ps1's two servers up; run under the perf lock (drags.ps1 calls it before it stops them).
#   pwsh shots.ps1 [-SettleA 90000] [-SettleD 45000]
# phw=0's settle budget runs A's sim at ~0.11x wall while it settles (sim 2.2 s at 20 s wall; A sleeps at sim 6.9).
param([int]$SettleA = 90000, [int]$SettleD = 45000, [string]$Out = (Join-Path $PSScriptRoot 'out\shots'))
$settle = @{ A = $SettleA; D = $SettleD }
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
New-Item -ItemType Directory -Force $Out | Out-Null
$links = [ordered]@{
  A = '?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&phw=0&fw=0&snd=none'
  D = '?196lh5l&am=instant&phw=0&fw=0&snd=none'
}
foreach ($mz in $links.Keys) {
  foreach ($shot in @(@('m1', 5850), @('c', 5851), @('m2', 5850))) {
    $name = "$mz`_$($shot[0])"
    $png = Join-Path $Out "$name.png"
    node (Join-Path $repo 'scripts\diag_screenshot.mjs') "http://localhost:$($shot[1])/$($links[$mz])" $png $settle[$mz] *> (Join-Path $Out "$name.json")
    $j = Get-Content (Join-Path $Out "$name.json") -Raw
    $asleep = [regex]::Match($j, '"asleep":\s*(\w+)').Groups[1].Value
    $sim = [regex]::Match($j, '"sim":\s*([\d.]+|null)').Groups[1].Value
    $stamp = [regex]::Match($j, '"stamp":\s*"([^"]*)"').Groups[1].Value
    "$name :$($shot[1]) asleep $asleep sim $sim | $stamp"
  }
  & pwsh -NoProfile -File (Join-Path $here 'pixdiff.ps1') -A (Join-Path $Out "$mz`_m1.png") -B (Join-Path $Out "$mz`_c.png") -Diff (Join-Path $Out "$mz`_diff_c.png")
  & pwsh -NoProfile -File (Join-Path $here 'pixdiff.ps1') -A (Join-Path $Out "$mz`_m1.png") -B (Join-Path $Out "$mz`_m2.png") -Diff (Join-Path $Out "$mz`_diff_ctl.png")
}
