# diag1206 lane D: does `?2gozcj&am=instant` reach its first sleep from load at a given commit?
# Exports each commit's src/ (git archive) under out/bis/<sha>/ (inside the worktree, so imports
# resolve through its node_modules junction) and runs K372's drag.ts in wake mode with firstMax 20.
#   pwsh bisect_load.ps1 -Shas <sha,sha,...> [-Query '?2gozcj&am=instant'] [-FirstMax 20]
param([string]$Shas, [string]$Query = '?2gozcj&am=instant', [int]$FirstMax = 20)
$repo = (Resolve-Path "$PSScriptRoot/../../../..").Path
$drag = 'C:\Users\lsl\Repositories\knotmaze\.claude\probes\K372\drag.ts'
$procs = foreach ($sha in ($Shas -split ',')) {
  $dir = Join-Path $PSScriptRoot "out/bis/$sha"
  New-Item -ItemType Directory $dir -Force | Out-Null
  if (-not (Test-Path "$dir/src")) {
    git -C $repo archive -o "$dir/src.tar" $sha src
    tar -xf "$dir/src.tar" -C $dir
  }
  $jobs = Join-Path $dir 'jobs.json'
  Set-Content $jobs -Encoding utf8 -Value ('[{"id":"' + $sha + '","query":"' + $Query + '","mode":"wake","firstMax":' + $FirstMax + ',"maxSim":3}]')
  $cmd = "Set-Location '$repo'; node scripts/run_node.mjs '$drag' '$dir' '$jobs' '$dir/out.jsonl'"
  Start-Process pwsh -ArgumentList @('-NoProfile', '-Command', $cmd) -RedirectStandardOutput "$dir/run.out" -RedirectStandardError "$dir/run.err" -NoNewWindow -PassThru
}
$procs | Wait-Process
foreach ($sha in ($Shas -split ',')) {
  $f = Join-Path $PSScriptRoot "out/bis/$sha/out.jsonl"
  if (Test-Path $f) { $r = Get-Content $f -TotalCount 1 | ConvertFrom-Json; "$sha firstSleep=$($r.firstSleep) mvAtEnd=$($r.mvAtEnd)" }
  else { "$sha ERR " + (Get-Content (Join-Path $PSScriptRoot "out/bis/$sha/run.err") -TotalCount 3) }
}
