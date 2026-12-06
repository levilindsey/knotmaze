# diag1206 lane D: K372's drag.ts (the main checkout's untracked .claude/probes/K372/) on THIS
# worktree's src, a jobs file split into $Par shards, with the throwaway hooks set by env through
# the setdiag.mjs preload. Shard outputs stay in out/k372_shards/<Tag>/ (untracked).
#   pwsh run_k372.ps1 -Jobs <jobs.json> -Tag <name> [-Anneal 2:6] [-Skip 3] [-Par 2]
param([string]$Jobs, [string]$Tag, [string]$Anneal = '', [string]$Skip = '', [int]$Par = 2)
$wt = (Resolve-Path "$PSScriptRoot/../../../..").Path
$pre = 'file:///' + ((Join-Path $PSScriptRoot 'setdiag.mjs') -replace '\\', '/')
$drag = 'C:\Users\lsl\Repositories\knotmaze\.claude\probes\K372\drag.ts'
$jobsAbs = (Resolve-Path $Jobs).Path
$n = (Get-Content $jobsAbs -Raw | ConvertFrom-Json).Count; $per = [Math]::Ceiling($n / $Par)
$dir = Join-Path $PSScriptRoot "out/k372_shards/$Tag"; New-Item -ItemType Directory $dir -Force | Out-Null
$procs = for ($s = 0; $s -lt $Par; $s++) {
  $from = $s * $per; $to = [Math]::Min($n, $from + $per); if ($from -ge $to) { continue }
  $cmd = "Set-Location '$wt'; `$env:NODE_OPTIONS='--import=$pre'; " +
    $(if ($Anneal) { "`$env:DIAG_ANNEAL='$Anneal'; " } else { '' }) +
    $(if ($Skip) { "`$env:DIAG_SKIP='$Skip'; " } else { '' }) +
    "node scripts/run_node.mjs '$drag' '$wt' '$jobsAbs' '$dir/$s.jsonl' $from $to"
  Start-Process pwsh -ArgumentList @('-NoProfile', '-Command', $cmd) -RedirectStandardOutput "$dir/$s.out" -RedirectStandardError "$dir/$s.err" -NoNewWindow -PassThru
}
$procs | Wait-Process
$merged = Join-Path $PSScriptRoot "out/k372_$Tag.jsonl"
Set-Content $merged -Value $null -Encoding utf8
for ($s = 0; $s -lt $Par; $s++) { if (Test-Path "$dir/$s.jsonl") { Get-Content "$dir/$s.jsonl" | Add-Content $merged -Encoding utf8 } }
