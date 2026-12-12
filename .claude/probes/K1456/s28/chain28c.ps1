# K1456 S28 step 3, one hold of the perf lock: (1) fl28.mjs reads the scene flags each test link writes (served
# master build); (2) S25's one25.mjs times pass B specialized to those flags (sp28.mjs variants), 4 rounds.
#   pwsh chain28c.ps1 [-Rounds 4] [-Port 5988]
param([int]$Rounds = 4, [int]$Port = 5988, [string]$Sha = 'be2c4e032')
$S = $PSScriptRoot; $K = "$S\.."; $root = (Resolve-Path "$S\..\..\..\..").Path; $O = "$S\out"
$lock = "$root\scripts\perf_lock.ps1"
$c0 = "node '$S\sp28.mjs' '$O\b_pp.frag' '$O\spB'; "
$prof = Join-Path $env:TEMP 'k1456s28-prof-fl'
$broot = Join-Path $env:TEMP 'k1456s27-b'
$qs = "'?4.FGH1HtvQeDjm6e4BII&snd=none' '?1&tlk=border&snd=none' '?3.FCBQ1H6L4-6NPbeg8HHN09w&snd=none' '?daily=1&snd=none'"
$c1 = "`$srv = Start-Process node -ArgumentList @('$K\s1\serve_multi.mjs', '$Port', '$broot', '$Sha=$Sha') -PassThru -WindowStyle Hidden; Start-Sleep 2; " +
  "try { node '$S\fl28.mjs' 'http://localhost:$Port/$Sha/' '$prof' $qs *> '$O\flags.txt' } finally { Stop-Process -Id `$srv.Id -ErrorAction SilentlyContinue }; "
$l = (('base', 'noInh', 'noEx', 'noInhEx', 'noGw') | ForEach-Object { "$_=$O\spB\$_.frag" }) -join ','
$c2 = "node '$K\s25\one25.mjs' '$O\app\vs.glsl' '$O\spB.jsonl' $Rounds '$l' *>> '$O\spB.log'"
pwsh -NoProfile -File $lock -Owner 'claude K1456 S28' -What 'step 3 flags + specialized B' -Cmd ($c0 + $c1 + $c2) -MaxWaitMin 60
node "$K\s25\sum25.mjs" "$O\spB.jsonl"
exit 0
