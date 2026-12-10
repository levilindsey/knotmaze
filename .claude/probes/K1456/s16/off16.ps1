# K1456 S16: offline FXC table of the first picture's three programs (passes C, A', B) from THIS checkout's sources.
#   pwsh off16.ps1 -Tag <name> [-Reps 3] [-Progs 'lookrev_c,lookrev_a,lookrev_b'] [-Extra 'x.hlsl,...'] [-Lock]
# dump14.ts -> out/<tag>/src/*.frag, s7 hlsl.mjs -> *.frag.hlsl (ANGLE D3D11), copies r1..rN, then b14.ps1 at Par 2 on
# cores 1,7 (S14: 6 lanes gave false wins), under scripts/perf_lock.ps1 when -Lock. Prints the medians per program.
param([Parameter(Mandatory)][string]$Tag, [int]$Reps = 3, [string]$Progs = 'lookrev_c,lookrev_a,lookrev_b', [string]$Extra = '',
  [switch]$Lock, [switch]$NoDump)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$out = Join-Path $PSScriptRoot "out\$Tag"; $src = Join-Path $out 'src'
if (-not $NoDump) {
  New-Item -ItemType Directory $src -Force | Out-Null
  Push-Location $root
  try { node scripts/run_node.mjs .claude/probes/K1456/s14/dump14.ts $src | Out-File (Join-Path $out 'dump.txt') } finally { Pop-Location }
  $fr = @($Progs -split ',' | ForEach-Object { Join-Path $src "$_.frag" })
  node (Join-Path $PSScriptRoot '..\s7\hlsl.mjs') (Join-Path $src 'vs.glsl') @fr | Out-File (Join-Path $out 'hlsl.txt')
}
$list = @()
foreach ($p in ($Progs -split ',')) {
  $h = Join-Path $src "$p.frag.hlsl"; if (-not (Test-Path $h)) { throw "no $h" }
  for ($r = 1; $r -le $Reps; $r++) { $c = Join-Path $out "$p.r$r.hlsl"; Copy-Item $h $c -Force; $list += $c }
}
foreach ($e in ($Extra -split ',' | Where-Object { $_ })) { for ($r = 1; $r -le $Reps; $r++) { $c = Join-Path $out "$([IO.Path]::GetFileNameWithoutExtension($e)).r$r.hlsl"; Copy-Item $e $c -Force; $list += $c } }
# interleave reps so both lanes see every program
$ord = @(); for ($r = 1; $r -le $Reps; $r++) { $ord += @($list | Where-Object { $_ -like "*.r$r.hlsl" }) }
$log = Join-Path $out 'fxc.log'
$b14 = Join-Path $PSScriptRoot '..\s14\b14.ps1'
$cmd = "& '$b14' -Log '$log' -Par 2 -Cores '1,7' -List '$($ord -join ',')'"
if ($Lock) { pwsh -NoProfile -File (Join-Path $root 'scripts\perf_lock.ps1') -Owner 'claude K1456 S16' -What "offline fxc $Tag" -Cmd $cmd -MaxWaitMin 40 }
else { Invoke-Expression $cmd }
node (Join-Path $PSScriptRoot 'med16.mjs') $log
