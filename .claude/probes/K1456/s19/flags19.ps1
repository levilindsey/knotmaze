# K1456 S19: FXC's own phases on one program, by compile flag (b14.ps1 -Flags), Par 2 on cores 1,7, -Reps copies.
# Call through scripts/perf_lock.ps1. 0xC000 = /O2 (ANGLE's), 0x4 = skip optimization, 0x4000 = /O0, 0x0 = /O1,
# 0x8000 = /O3, 0xC400 = /O2 + prefer flow control, 0xC200 = /O2 + avoid flow control.
#   pwsh flags19.ps1 -Hlsl <x.frag.hlsl> -Tag <name> [-Reps 2] [-FlagList '0xC000,0x4,...']
param([Parameter(Mandatory)][string]$Hlsl, [Parameter(Mandatory)][string]$Tag, [int]$Reps = 2,
  [string]$FlagList = '0xC000,0x4,0x4000,0x0,0x8000,0xC400,0xC200')
$out = Join-Path $PSScriptRoot "out\$Tag"; New-Item -ItemType Directory $out -Force | Out-Null
$b14 = Join-Path $PSScriptRoot '..\s14\b14.ps1'
$files = @(for ($r = 1; $r -le $Reps; $r++) { $c = Join-Path $out "prog.r$r.hlsl"; Copy-Item $Hlsl $c -Force; $c })
foreach ($fl in ($FlagList -split ',')) {
  $log = Join-Path $out "fxc_$fl.log"; if (Test-Path $log) { Remove-Item -LiteralPath $log }
  & $b14 -Log $log -Par 2 -Cores '1,7' -Flags ([Convert]::ToInt32($fl, 16)) -List ($files -join ',') | Out-Null
  $rows = @(Get-Content $log | Where-Object { $_ -like '{*' } | ForEach-Object { $_ | ConvertFrom-Json })
  '{0,-7} cpu [{1}] wall [{2}] hr {3} slots {4} loops {5}' -f $fl, ($rows.cpu -join ' '), ($rows.ms -join ' '), ($rows.hr | Select-Object -First 1), ($rows.slots | Select-Object -First 1), ($rows.loops | Select-Object -First 1)
}
