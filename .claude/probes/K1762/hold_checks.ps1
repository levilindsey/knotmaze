# K1762 s1: the checks, two perf-lock holds (each under 20 min). Hold A: gf pass time at rest and mid-drag on A_4
# (K1456 S10's drag10.ps1 as S13's hold5 ran it, three rounds, master m against the fix f, one kept profile), then
# npm test. Hold B: offline FXC of the three first programs (K1456 S14's dump14 output under out\fxc\<m|f>,
# translated by S7's hlsl.mjs, compiled by S14's b14.ps1 in 6 lanes, 4 rounds, m and f swapped per round so each lane
# compiles both).
#   pwsh hold_checks.ps1 [-Hold A|B|AB] [-MaxWait <min>]   (hold B also runs npm test and npm run build after FXC;
#   hold A is the drag alone; -Hold AB runs B first)
param([string]$Hold = 'AB', [int]$MaxWait = 60, [string]$Tags = 'm=5d85c4425,f=91cf94517', [string]$CapDir = '')
# -Hold C -CapDir <dir>: A_4 whole at rest, m against f (the -Tags builds under $env:TEMP\k1762-prev, served from one
# serve_multi port 5990 for the hold), into out\<dir> - the 0 px check (pdiff.mjs out\<dir>\A_4_m out\<dir>\A_4_f 0 4)
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..')).Path
$out = Join-Path $here 'out'
$lock = Join-Path $wt 'scripts\perf_lock.ps1'
$k56 = Join-Path $wt '.claude\probes\K1456'
if ($Hold -match 'C' -and $CapDir) {
  $tm = @($Tags -split ',' | ForEach-Object { $k, $v = $_ -split '=', 2; "$k=$v" })
  $cmdC = @"
`$srv = Start-Process node -ArgumentList @('$k56\s1\serve_multi.mjs', '5990', '$env:TEMP\k1762-prev', '$($tm[0])', '$($tm[1])') -PassThru -WindowStyle Hidden
Start-Sleep 3
& '$here\run_cap.ps1' -Dir $CapDir -Links A_4 -Builds 'm=http://localhost:5990/m','f=http://localhost:5990/f' -Rest
Stop-Process -Id `$srv.Id -Force -ErrorAction SilentlyContinue
"@
  & pwsh $lock -Owner 'claude K1762 s1' -What 'A_4 at rest m vs fix, 0 px check' -MaxWaitMin $MaxWait -Cmd $cmdC *> (Join-Path $out 'lockC.log')
}
if ($Hold -match 'A') {
  $cmdA = @"
`$t0 = Get-Date
& '$k56\s10\drag10.ps1' -Root '$env:TEMP\k1762-prev' -Tags '$Tags' -Out '$out\drag' -Port 5993 -Rounds 3 -Prof '$env:TEMP\k1762-prof' *> '$out\drag.log'
"drag done at `$([int]((Get-Date) - `$t0).TotalMinutes) min" | Out-File -Append '$out\drag.log'
"@
  & pwsh $lock -Owner 'claude K1762 s1' -What 'gf rest+drag A_4 m vs fix' -MaxWaitMin $MaxWait -Cmd $cmdA *> (Join-Path $out 'lockA.log')
}
if ($Hold -match 'B') {
  $m = Join-Path $out 'fxc\m'; $f = Join-Path $out 'fxc\f'
  $r1 = @("$m\lookrev_c.frag", "$f\lookrev_c.frag", "$m\lookrev_a.frag", "$f\lookrev_a.frag", "$m\lookrev_b.frag", "$f\lookrev_b.frag")
  $r2 = @("$f\lookrev_c.frag", "$m\lookrev_c.frag", "$f\lookrev_a.frag", "$m\lookrev_a.frag", "$f\lookrev_b.frag", "$m\lookrev_b.frag")
  $list = (@($r1 + $r2 + $r1 + $r2) | ForEach-Object { "$_.hlsl" }) -join ','
  $frags = (@($r1) | ForEach-Object { "'$_'" }) -join ' '
  $cmdB = @"
Push-Location '$wt'
node '$k56\s7\hlsl.mjs' '$m\vs.glsl' $frags *> '$out\fxc\hlsl.log'
Pop-Location
& '$k56\s14\b14.ps1' -Log '$out\fxc\fxc.log' -List '$list' -Par 6
"@
  $cmdB += @"

Push-Location '$wt'; npm test *> '$out\test.log'; "npm test exit `$LASTEXITCODE" | Out-File -Append '$out\test.log'; npm run build *> '$out\build.log'; "npm run build exit `$LASTEXITCODE" | Out-File -Append '$out\build.log'; Pop-Location
"@
  & pwsh $lock -Owner 'claude K1762 s1' -What 'offline FXC of the first programs m vs fix, npm test, build' -MaxWaitMin $MaxWait -Cmd $cmdB *> (Join-Path $out 'lockB.log')
}
