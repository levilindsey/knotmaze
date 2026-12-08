# K1729 s1: the dsf8 stills step 1 and step 2 need, in one perf-lock sequence:
# master (5945) S7 + L, and A_4 on the two old refs (5946 = a3d23b7e4, before K1456 S1; 5947 = 834d93173, before K1701).
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1729 s1" -What "dsf8 stills" -Cmd "& '<this>' -Root <dir>"
param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
foreach ($port in 5945, 5946, 5947) {
  $c = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $c) { throw "nothing listens on $port" }
}
$env:DSF = '8'; $env:SIMT = '40'; $env:PRELOAD = '1'
$env:LINKS = 'S7,L'
node cap.mjs "$Root\find8" "$Root\prof_m" "m=http://127.0.0.1:5945"
$env:LINKS = 'A_4'
node cap.mjs "$Root\old8" "$Root\prof_a" "a=http://127.0.0.1:5946"
node cap.mjs "$Root\old8" "$Root\prof_b" "b=http://127.0.0.1:5947"
