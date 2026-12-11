# K1456 S21 step 1 under the perf lock: par21.mjs, two interleaved rounds (the second reversed), then 3 B on one
# shared context, then the summary (sumpar21.mjs).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S21' -What 'step 1 par' -Cmd "& '<this>'"
param([string]$Tag = 's1', [string]$Confs = 'B,BB,BBB,BBBBBB,ABC,A,C')
$S = $PSScriptRoot; $O = "$S\out"; New-Item -ItemType Directory $O -Force | Out-Null
$jl = "$O\$Tag.jsonl"
$c1 = $Confs -split ','
"cpu load at start: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average)%"
node "$S\par21.mjs" "$O\src" $jl ($c1 -join ',') sep *>> "$O\$Tag.log"; "round 1 exit $LASTEXITCODE"
[array]::Reverse($c1)
node "$S\par21.mjs" "$O\src" $jl ($c1 -join ',') sep *>> "$O\$Tag.log"; "round 2 exit $LASTEXITCODE"
node "$S\par21.mjs" "$O\src" $jl 'BBB' one *>> "$O\$Tag.log"; "one-context exit $LASTEXITCODE"
node "$S\sumpar21.mjs" $jl
exit 0
