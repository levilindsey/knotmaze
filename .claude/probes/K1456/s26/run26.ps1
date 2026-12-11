# K1456 S26: S25's one-program compile timer (../s25/one25.mjs) under the perf lock, then ../s25/sum25.mjs.
#   pwsh run26.ps1 -Tag <name> -List 'A=path.frag,B=path.frag' [-Rounds 4] [-Vs <vs.glsl>] [-NoLock]
# Programs come from dump26.ts (out/src1: lookrev_{c,a,b}.frag = the block route, *_tex.frag = master's text).
param([Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$List, [int]$Rounds = 4, [string]$Vs = '', [switch]$NoLock,
  [int]$MaxWaitMin = 60)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$s25 = Join-Path $PSScriptRoot '..\s25'
$out = Join-Path $PSScriptRoot 'out'; New-Item -ItemType Directory $out -Force | Out-Null
if (-not $Vs) { $Vs = Join-Path $out 'src1\vs.glsl' }
$jl = Join-Path $out "$Tag.jsonl"
$one = Join-Path $s25 'one25.mjs'
$cmd = "node '$one' '$Vs' '$jl' $Rounds '$List' 2>&1 | Tee-Object -Append -FilePath '$out\$Tag.log'"
if ($NoLock) { Invoke-Expression $cmd }
else { pwsh -NoProfile -File (Join-Path $root 'scripts\perf_lock.ps1') -Owner 'claude K1456 S26' -What "one-program compiles $Tag" -Cmd $cmd -MaxWaitMin $MaxWaitMin }
node (Join-Path $s25 'sum25.mjs') $jl
