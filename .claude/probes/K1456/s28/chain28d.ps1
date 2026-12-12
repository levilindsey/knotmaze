# K1456 S28 step 3, one hold of the perf lock: passes A and C specialized to the test links' scene flags (sp28.mjs
# variants of out\app\lookrev_a.frag and lookrev_c.frag, as the app links them), timed alone by S25's one25.mjs.
#   pwsh chain28d.ps1 [-Rounds 4]
param([int]$Rounds = 4)
$S = $PSScriptRoot; $K = "$S\.."; $root = (Resolve-Path "$S\..\..\..\..").Path; $O = "$S\out"
$lock = "$root\scripts\perf_lock.ps1"
$c0 = "node '$S\sp28.mjs' '$O\app\lookrev_a.frag' '$O\spA'; node '$S\sp28.mjs' '$O\app\lookrev_c.frag' '$O\spC'; "
$names = 'base', 'noInh', 'noEx', 'noInhEx'
$l = (@($names | ForEach-Object { "a_$_=$O\spA\$_.frag" }) + @($names | ForEach-Object { "c_$_=$O\spC\$_.frag" })) -join ','
$c2 = "node '$K\s25\one25.mjs' '$O\app\vs.glsl' '$O\spAC.jsonl' $Rounds '$l' *>> '$O\spAC.log'"
pwsh -NoProfile -File $lock -Owner 'claude K1456 S28' -What 'step 3 specialized A and C' -Cmd ($c0 + $c2) -MaxWaitMin 30
node "$K\s25\sum25.mjs" "$O\spAC.jsonl"
exit 0
