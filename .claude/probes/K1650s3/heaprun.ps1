# K1650 s3 part 2: the A-asleep heap series on master (5853) and branch (5854) side by side, 10 min each,
# then (optional) npm run build in the worktree while they run. Run under scripts/perf_lock.ps1.
param([int]$Min = 10, [string]$Tag = "s3", [switch]$Build)
$dir = $PSScriptRoot; $wt = (Resolve-Path (Join-Path $dir "..\..\..")).Path
$q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none&fw=0"
$jobs = foreach ($s in @(@("m", 5853), @("b", 5854))) {
  $name = "heapA_$($s[0])_$Tag"
  Start-Job -ArgumentList $dir, $s[0], $s[1], $name, $q, $Min -ScriptBlock {
    param($dir, $who, $port, $name, $q, $min)
    $env:MIN = "$min"; $env:EVERY_S = "30"; $env:SNAPS = ""; $env:PROFILE = (Join-Path $dir "out\profH_$who")
    & node (Join-Path $dir "heap.mjs") "http://[::1]:$port" $q (Join-Path $dir "out\$name.json") 2>&1 | Out-File -Encoding utf8 (Join-Path $dir "out\$name.log")
  }
}
Write-Output "heap jobs started $(Get-Date -Format HH:mm:ss)"
if ($Build) {
  Push-Location $wt
  & npm.cmd run build 2>&1 | Out-File -Encoding utf8 (Join-Path $dir "out\npm_build.txt")
  Write-Output "npm run build exit $LASTEXITCODE $(Get-Date -Format HH:mm:ss)"
  Pop-Location
}
$jobs | Wait-Job | Out-Null; $jobs | Receive-Job; $jobs | Remove-Job
Write-Output "heap jobs done $(Get-Date -Format HH:mm:ss)"
