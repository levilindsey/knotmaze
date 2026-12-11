# K1456 S22: the picture captures in one perf-lock hold, each through cap22.ps1 (its own server, profile and log):
#   pics: the quick tier held, then the full look of the same frozen state (QPAIR), A_4 and the daily;
#   on:   switch on (gfx=quick, qwarm -1 so the reload still shows the quick tier) after the swap, against master;
#   off:  switch off, the change's build against master, with a master control.
#   & .\lockb22.ps1 -Base <sha> -Mine <sha> [-Parts pics,on,off]
param([Parameter(Mandatory)][string]$Base, [Parameter(Mandatory)][string]$Mine, [string]$Parts = 'pics,on,off')
$here = $PSScriptRoot; $root = Join-Path $env:TEMP 'k1456s22-b'; $cap = Join-Path $here 'cap22.ps1'
foreach ($p in ($Parts -split '[, ]' | Where-Object { $_ })) {
  $t0 = Get-Date
  switch ($p) {
    'build' { foreach ($ref in @($Base, $Mine)) { if (-not (Test-Path "$root\$ref\index.html")) { & "$here\..\..\..\..\scripts\preview.ps1" -Ref $ref -Root $root -BuildOnly *> (Join-Path $here "out\build_$ref.txt") } ; "build $ref $(Test-Path "$root\$ref\index.html")" } }
    'checks' { & (Join-Path $here 'check22.ps1') -Mine $Mine -Port 5982 *> (Join-Path $here 'out\checks_run.txt') }
    'test' { Push-Location "$here\..\..\..\.."; npm.cmd test *> (Join-Path $here 'out\npm_test.txt'); "npm test exit $LASTEXITCODE"; Pop-Location }
    'pics' { & $cap -Root $root -Tags "q=$Mine" -Port 5980 -Links 'A_4,daily' -Qpair 1 -Opts '{"qhold":true,"qwarm":-1}' -Xq '&gfx=quick' -Views 'pre,full' -OutName pics *> (Join-Path $here 'out\pics_run.txt') }
    'on' { & $cap -Root $root -Tags "m=$Base,q=$Mine" -Port 5983 -Links 'A_4,daily' -Opts '{"qwarm":-1}' -Xq '&gfx=quick' -OutName on *> (Join-Path $here 'out\on_run.txt') }
    'off' { & $cap -Root $root -Tags "m=$Base,m2=$Base,o=$Mine" -Port 5984 -Links 'A_4,daily' -OutName off *> (Join-Path $here 'out\off_run.txt') }
  }
  "$p done in $([int]((Get-Date) - $t0).TotalSeconds) s"
}
exit 0
