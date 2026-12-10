# K1456 S17 (from S16 off16): offline FXC table of the first picture's three programs (passes C, A', B) from THIS checkout's sources.
#   pwsh off16.ps1 -Tag <name> [-Reps 3] [-Progs 'lookrev_c,lookrev_a,lookrev_b'] [-Extra 'x.hlsl,...'] [-Lock]
# dump14.ts -> out/<tag>/src/*.frag, s7 hlsl.mjs -> *.frag.hlsl (ANGLE D3D11), copies r1..rN, then b14.ps1 at Par 2 on
# cores 1,7 (S14: 6 lanes gave false wins), under scripts/perf_lock.ps1 when -Lock. Prints the medians per program, then (s7 fxc.ps1's cpu field, S17)
# each program's median and min of wall ms and of the compile thread's CPU ms (load elsewhere adds wall time, little CPU).
param([Parameter(Mandatory)][string]$Tag, [int]$Reps = 3, [string]$Progs = 'lookrev_c,lookrev_a,lookrev_b', [string]$Extra = '',
  [switch]$Lock, [switch]$NoDump, [switch]$DumpOnly, [int]$QuietMin = 10)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$out = Join-Path $PSScriptRoot "out\$Tag"; $src = Join-Path $out 'src'; New-Item -ItemType Directory $out -Force | Out-Null
if (-not $NoDump) {
  New-Item -ItemType Directory $src -Force | Out-Null
  Push-Location $root
  try { node scripts/run_node.mjs .claude/probes/K1456/s14/dump14.ts $src | Out-File (Join-Path $out 'dump.txt') } finally { Pop-Location }
  $fr = @($Progs -split ',' | ForEach-Object { Join-Path $src "$_.frag" })
  node (Join-Path $PSScriptRoot '..\s7\hlsl.mjs') (Join-Path $src 'vs.glsl') @fr | Out-File (Join-Path $out 'hlsl.txt')
}
if ($DumpOnly) { Get-ChildItem $src -Filter '*.hlsl' | ForEach-Object { "$($_.Name) $($_.Length)" }; return }
$list = @()
foreach ($p in ($Progs -split ',' | Where-Object { $_ })) {
  $h = Join-Path $src "$p.frag.hlsl"; if (-not (Test-Path $h)) { throw "no $h" }
  for ($r = 1; $r -le $Reps; $r++) { $c = Join-Path $out "$p.r$r.hlsl"; Copy-Item $h $c -Force; $list += $c }
}
foreach ($e in ($Extra -split ',' | Where-Object { $_ })) { for ($r = 1; $r -le $Reps; $r++) { $c = Join-Path $out "$([IO.Path]::GetFileNameWithoutExtension($e)).r$r.hlsl"; Copy-Item $e $c -Force; $list += $c } }
# interleave reps so both lanes see every program
$ord = @(); for ($r = 1; $r -le $Reps; $r++) { $ord += @($list | Where-Object { $_ -like "*.r$r.hlsl" }) }
$log = Join-Path $out 'fxc.log'
$b14 = Join-Path $PSScriptRoot '..\s14\b14.ps1'
# wait (inside the lock) for a quiet machine: an unlocked probe elsewhere doubled a run (S17 t1: base A 16.8-50 s)
$quiet = "`$q0 = Get-Date; `$ok = 0; while (`$ok -lt 3 -and ((Get-Date) - `$q0).TotalMinutes -lt $QuietMin) { `$l = (Get-CimInstance Win32_Processor).LoadPercentage; if (`$l -lt 20) { `$ok++ } else { `$ok = 0 }; Start-Sleep 2 }; 'quiet wait ' + [int]((Get-Date) - `$q0).TotalSeconds + ' s, ok ' + `$ok | Out-File -Append '$log'; "
$cmd = $quiet + "& '$b14' -Log '$log' -Par 2 -Cores '1,7' -List '$($ord -join ',')'"
if ($Lock) { pwsh -NoProfile -File (Join-Path $root 'scripts\perf_lock.ps1') -Owner 'claude K1456 S19' -What "offline fxc $Tag" -Cmd $cmd -MaxWaitMin 40 }
else { Invoke-Expression $cmd }
node (Join-Path $PSScriptRoot '..\s16\med16.mjs') $log
$rows = Get-Content $log | Where-Object { $_ -like '{*' } | ForEach-Object { $_ | ConvertFrom-Json }
$rows | Group-Object { $_.hlsl -replace '\.r\d+\.hlsl$', '' } | ForEach-Object {
  $w = @($_.Group.ms | Sort-Object); $c = @($_.Group | Where-Object { $null -ne $_.cpu } | ForEach-Object cpu | Sort-Object)
  $med = { param($a) if ($a.Count) { $a[[int][math]::Floor(($a.Count - 1) / 2)] } else { -1 } }
  '  {0,-10} wall med {1,6} min {2,6} | cpu med {3,6} min {4,6} | cpu [{5}]' -f $_.Name, (& $med $w), $w[0], (& $med $c), $(if ($c.Count) { $c[0] } else { -1 }), ($_.Group.cpu -join ' ')
}
