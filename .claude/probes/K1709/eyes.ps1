# K1709: the KINK EYES census (fresh settle only) through scripts/fold_census.ts, sharded.
#   pwsh .claude/probes/K1709/eyes.ps1 -SrcRoot <checkout measured> -Tag <t> [-Jobs <json>] [-Par 8]
# Runs from this worktree (the fold/eye definition is this checkout's); writes out/eyes_<Tag>.jsonl.
# Summary: pwsh .claude/probes/K1709/eyes_sum.ps1 out/eyes_<a>.jsonl out/eyes_<b>.jsonl
param([string]$SrcRoot, [string]$Tag, [string]$Jobs = '', [int]$Par = 8)
$here = $PSScriptRoot; $out = Join-Path $here 'out'; New-Item -ItemType Directory $out -Force | Out-Null
if (-not $Jobs) { $Jobs = Join-Path $out 'eye_jobs.json' }
$wt = (Resolve-Path (Join-Path $here '..\..\..')).Path
$n = (Get-Content $Jobs -Raw | ConvertFrom-Json).Count
$tmp = Join-Path $env:TEMP "k1709_eyes_$Tag"; New-Item -ItemType Directory $tmp -Force | Out-Null
$t0 = Get-Date
$procs = @()
for ($s = 0; $s -lt $Par; $s++) {
  $from = [int][Math]::Floor($n * $s / $Par); $to = [int][Math]::Floor($n * ($s + 1) / $Par)
  if ($to -le $from) { continue }
  $o = Join-Path $tmp "shard$s.jsonl"; if (Test-Path $o) { [IO.File]::Delete($o) }
  $procs += Start-Process -FilePath node -ArgumentList @('scripts/run_node.mjs', 'scripts/fold_census.ts', $SrcRoot, $Jobs, $o, $from, $to) -WorkingDirectory $wt -RedirectStandardOutput (Join-Path $tmp "shard$s.out") -RedirectStandardError (Join-Path $tmp "shard$s.err") -NoNewWindow -PassThru
}
$procs | Wait-Process
$dst = Join-Path $out "eyes_$Tag.jsonl"
Get-ChildItem $tmp -Filter 'shard*.jsonl' | Sort-Object Name | ForEach-Object { Get-Content $_.FullName } | Set-Content -Encoding utf8 $dst
"eyes $Tag : $((Get-Content $dst).Count) rows in $([int]((Get-Date) - $t0).TotalSeconds) s -> $dst"
