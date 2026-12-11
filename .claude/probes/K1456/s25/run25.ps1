# K1456 S25: one25.mjs under the perf lock (scripts/perf_lock.ps1), then sum25.mjs over its jsonl.
#   pwsh run25.ps1 -Tag <name> -List 'A=path.frag,B=path.frag' [-Rounds 4] [-Vs <vs.glsl>] [-NoLock]
param([Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$List, [int]$Rounds = 4, [string]$Vs = '', [switch]$NoLock,
  [int]$MaxWaitMin = 60)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$out = Join-Path $PSScriptRoot 'out'; New-Item -ItemType Directory $out -Force | Out-Null
if (-not $Vs) { $Vs = Join-Path $out 'src0\vs.glsl' }
$jl = Join-Path $out "$Tag.jsonl"
$one = Join-Path $PSScriptRoot 'one25.mjs'
$cmd = "node '$one' '$Vs' '$jl' $Rounds '$List' 2>&1 | Tee-Object -Append -FilePath '$out\$Tag.log'"
if ($NoLock) { Invoke-Expression $cmd }
else { pwsh -NoProfile -File (Join-Path $root 'scripts\perf_lock.ps1') -Owner 'claude K1456 S25' -What "one-program compiles $Tag" -Cmd $cmd -MaxWaitMin $MaxWaitMin }
node (Join-Path $PSScriptRoot 'sum25.mjs') $jl
