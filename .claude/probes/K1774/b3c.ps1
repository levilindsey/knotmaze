# K1774 s3 batch B2 (under scripts/perf_lock.ps1): explore (A_4 &xp=threads, cap_a b/c/z), then fz74 frozen frames on
# A_4 (m = master, z = mine): mid-drag at 1.5 / 3 / 4.5 sim-s (out/fz3) and the pluck at 150 ms (out/fz), cmp74 sheets.
param([string]$Z = "eee2ea0bd", [string]$M = "c817a3186")
$here = $PSScriptRoot; $R = Join-Path $env:TEMP "k1774-sm"
$env:XQ = "&xp=threads"
& (Join-Path $here "..\K1745\a\cap_a.ps1") -Root $R -Tags "b=$M,c=$M,z=$Z" -Port 5972 -Links "A_4" -OutName k1774s3_x -CapMin 8 *> (Join-Path $env:TEMP "k1774s3_bx.txt")
$env:XQ = $null
Get-Content (Join-Path $env:TEMP "k1774s3_bx.txt") | Select-String -Pattern "px|MISSING|KILLED|refused|serves" | ForEach-Object { $_.Line.Substring(0, [Math]::Min(160, $_.Line.Length)) }
$q = "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none"
if (Get-NetTCPConnection -LocalPort 5973 -State Listen -ErrorAction SilentlyContinue) { "port 5973 busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "5973", $R, "m=$M", "z=$Z") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in "m", "z") { $dir = if ($t -eq "m") { $M } else { $Z }; $sl = (Get-ChildItem (Join-Path $R "$dir\assets") -Filter "gf_slice_worker-*.js").Name; node (Join-Path $here "sp74.mjs") "http://localhost:5973" $t $sl 8 6 2>&1 | Select-Object -Last 1 }
  $f3 = Join-Path $here "out\fz3"; $f = Join-Path $here "out\fz"; New-Item -ItemType Directory -Force $f3, $f | Out-Null
  foreach ($s in "1.5", "3", "4.5") { foreach ($t in "m", "z") {
    "$(Get-Date -Format HH:mm:ss) fz $t $s"; node (Join-Path $here "fz74.mjs") "http://localhost:5973" $t $q $s (Join-Path $f3 "$t-$s") 2>&1 | Select-Object -Last 1 } 
    node (Join-Path $here "cmp74.mjs") (Join-Path $f3 "m-$s") (Join-Path $f3 "z-$s") (Join-Path $f3 "side_$s.png") 2>&1 | Select-Object -Last 1 }
  foreach ($t in "m", "z") { "$(Get-Date -Format HH:mm:ss) fz $t p150"; node (Join-Path $here "fz74.mjs") "http://localhost:5973" $t $q "p150" (Join-Path $f "$t-p150") 2>&1 | Select-Object -Last 1 }
  node (Join-Path $here "cmp74.mjs") (Join-Path $f "m-p150") (Join-Path $f "z-p150") (Join-Path $f "side_pluck.png") 2>&1 | Select-Object -Last 1
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
"$(Get-Date -Format HH:mm:ss) done"
