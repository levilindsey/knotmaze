# K1762 s2: the checks hold (keep it under 20 min): the -Tags previews missing under $env:TEMP\k1762s2-prev; offline
# FXC of the three first programs, m (stage 1's out\fxc\m dump, copied to out\fxc\m: today's master has the same shader
# sources) against n (out\fxc\n, dump14.ts at the step 2 commit), via K1456 S7's hlsl.mjs and S14's b14.ps1 (6 lanes,
# 4 rounds, swapped per round); the 0 px captures, six run_cap.ps1 batches in parallel, each on its own copy of the
# warmed k1762s2-prof (run hold.ps1's drag first: it warms both builds), builds m, n and the control m2 (= m again):
# A_4 zoomed on spot 3 (z, sim 40), A_4 at rest (a), L (l), D_1 (d), daily 1 (y), seed 7 (s); then npm test and
# npm run build in this worktree (keep its tree clean: they test the commit).
#   pwsh hold2.ps1 [-Tags 'm=<sha>,n=<sha>'] [-MaxWait <min>]
#   node ..\pdiff.mjs ..\out\s2\<dir>\<link>_m ..\out\s2\<dir>\<link>_n 0 4    (and _m against _m2: the control)
#   step 3: a third tag t=<sha> (the sag cap, k1762-s2-t3) is built, served and captured in the a and s batches
#   (A_4 at rest, L, seed 7), for the sheet of every corner it changes (ksag_cmp.txt).
param([int]$MaxWait = 300, [string]$Tags = 'm=692347c52,n=0e10cba93,t=03afa5396')
$here = $PSScriptRoot
$k62 = (Resolve-Path (Join-Path $here '..')).Path
$wt = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
$od = Join-Path $here 'out'
$lock = Join-Path $here 'perf_lock2.ps1'  # scripts/perf_lock.ps1 with a 2 s poll
$k56 = Join-Path $wt '.claude\probes\K1456'
$root = Join-Path $env:TEMP 'k1762s2-prev'
$log = Join-Path $od 'hold2.log'
$tm = @($Tags -split ',')
$refs = $tm | ForEach-Object { ($_ -split '=', 2)[1] }
$build = ($refs | ForEach-Object { "if (-not (Test-Path '$root\$_\index.html')) { & pwsh '$wt\scripts\preview.ps1' -Ref $_ -Root '$root' -BuildOnly *>> '$od\build_$_.log'; ""built $_ exit `$LASTEXITCODE"" | Out-File -Append '$log' }" }) -join "`n"
$m = Join-Path $od 'fxc\m'; $n = Join-Path $od 'fxc\n'
$r1 = @("$m\lookrev_c.frag", "$n\lookrev_c.frag", "$m\lookrev_a.frag", "$n\lookrev_a.frag", "$m\lookrev_b.frag", "$n\lookrev_b.frag")
$r2 = @("$n\lookrev_c.frag", "$m\lookrev_c.frag", "$n\lookrev_a.frag", "$m\lookrev_a.frag", "$n\lookrev_b.frag", "$m\lookrev_b.frag")
$list = (@($r1 + $r2 + $r1 + $r2) | ForEach-Object { "$_.hlsl" }) -join ','
$frags = (@($r1) | ForEach-Object { "'$_'" }) -join ' '
$caps = @(
  @{ d = 'z'; l = 'A_4'; x = "'-Zoom','351.7,313.5,4,-50'" }, @{ d = 'a'; l = 'A_4'; x = "'-Rest'"; t = 1 },
  @{ d = 'l'; l = 'L'; x = ''; t = 1 }, @{ d = 'd'; l = 'D_1'; x = '' }, @{ d = 'y'; l = 'dy'; x = '' }, @{ d = 's'; l = 'S7'; x = ''; t = 1 })
$tUrl = if ($tm.Count -gt 2) { ",t=http://localhost:5990/t" } else { '' }
$capCmd = ($caps | ForEach-Object {
    $p = "$env:TEMP\k1762s2-prof-$($_.d)"
    $xx = if ($_.x) { ",$($_.x)" } else { '' }
    $tb = if ($_.t) { $tUrl } else { '' }
    "if (Test-Path '$env:TEMP\k1762s2-prof') { Copy-Item -Recurse -Force '$env:TEMP\k1762s2-prof' '$p' } else { New-Item -ItemType Directory -Force '$p' | Out-Null }`n" +
    "`$jobs += Start-Process pwsh -ArgumentList @('-NoProfile','-File','$k62\run_cap.ps1','-Dir','s2\$($_.d)','-Links','$($_.l)','-Builds','m=http://localhost:5990/m,n=http://localhost:5990/n,m2=http://localhost:5990/m$tb','-Profile','$p'$xx) -PassThru -WindowStyle Hidden"
  }) -join "`n"
$cmd = @"
`$t0 = Get-Date
"hold start `$(Get-Date -Format HH:mm:ss)" | Out-File -Append '$log'
$build
Push-Location '$wt'
node '$k56\s7\hlsl.mjs' '$m\vs.glsl' $frags *> '$od\fxc\hlsl.log'
Pop-Location
& '$k56\s14\b14.ps1' -Log '$od\fxc\fxc.log' -List '$list' -Par 6 *> '$od\fxc\b14.log'
"fxc done at `$([int]((Get-Date) - `$t0).TotalSeconds) s" | Out-File -Append '$log'
`$srv = Start-Process node -ArgumentList @('$k56\s1\serve_multi.mjs', '5990', '$root', $(($tm | ForEach-Object { "'$_'" }) -join ', ')) -PassThru -WindowStyle Hidden
Start-Sleep 3
`$jobs = @()
$capCmd
`$jobs | ForEach-Object { `$_.WaitForExit(900000) | Out-Null; "cap pid `$(`$_.Id) exit `$(`$_.ExitCode)" | Out-File -Append '$log' }
Stop-Process -Id `$srv.Id -Force -ErrorAction SilentlyContinue
"caps done at `$([int]((Get-Date) - `$t0).TotalSeconds) s" | Out-File -Append '$log'
Push-Location '$wt'
npm test *> '$od\test.log'; "npm test exit `$LASTEXITCODE" | Out-File -Append '$od\test.log'
npm run build *> '$od\build.log'; "npm run build exit `$LASTEXITCODE" | Out-File -Append '$od\build.log'
Pop-Location
"tests done at `$([int]((Get-Date) - `$t0).TotalSeconds) s" | Out-File -Append '$log'
"@
& pwsh $lock -Owner 'claude K1762 s2' -What 'FXC m vs n, 0 px captures (6 batches), npm test, build' -MaxWaitMin $MaxWait -Cmd $cmd *> (Join-Path $od 'lock_C.log')
"lock exit $LASTEXITCODE" | Out-File -Append $log
