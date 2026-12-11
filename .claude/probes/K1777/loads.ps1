# K1777 s1: cold (fresh profile) loads of builds under $env:TEMP\k1777-prev\<sha>, served by K1456's serve_multi on -Port,
# interleaved: for each round, each link, each build (order reversed every other round). One line per load (k1777.mjs's)
# into out\<Tag>\loads.txt, the whole record in out\<Tag>\<id>.json. -Q appends to every link (e.g. '&gfx=nokhr').
# -Trace 1 records a Chrome trace of each load (out\<Tag>\<id>.trace.json). -Warm 1 adds a warm load on the same profile.
# Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1777 s1' -What 'cold loads' -Cmd "& '<this>' -Shas 753865dc3,<mine> -Q '&gfx=nokhr'"
param([string]$Shas, [string]$Q = '&gfx=nokhr', [string]$Links = 'a4,dy', [int]$Rounds = 1, [int]$Port = 5960, [string]$Tag = 'cold',
  [int]$Trace = 0, [int]$Warm = 0, [int]$Cap = 120, [string]$Angle = 'd3d11', [int]$Salt = 0, [int]$WarmCap = 60)
$env:ANGLE = $Angle; $env:SALT = "$Salt"
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$root = Join-Path $env:TEMP 'k1777-prev'
$sl = @($Shas -split '[, ]' | Where-Object { $_ })
foreach ($sha in $sl) { if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 } }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@("$S\..\K1456\s1\serve_multi.mjs", "$Port", $root) + ($sl | ForEach-Object { "$_=$_" })) -PassThru -WindowStyle Hidden
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  for ($r = 1; $r -le $Rounds; $r++) {
    $order = if ($r % 2) { $sl } else { $sl[($sl.Count - 1)..0] }
    foreach ($l in ($Links -split '[, ]' | Where-Object { $_ })) {
      foreach ($sha in $order) {
        $id = "${l}_${sha}_r$r"
        $prof = Join-Path $env:TEMP "k1777-prof-$id"
        if ($Trace) { $env:TRACE = "$O\$id.trace.json" }
        $line = node "$S\k1777.mjs" "http://localhost:$Port/$sha/$($LQ[$l])$Q" $prof "$O\$id.json" $Cap 2>&1
        $env:TRACE = $null
        "$id cold : $line" | Tee-Object -FilePath "$O\loads.txt" -Append
        if ($Warm) {
          $line = node "$S\k1777.mjs" "http://localhost:$Port/$sha/$($LQ[$l])$Q" $prof "$O\${id}_warm.json" $WarmCap 2>&1
          "$id warm : $line" | Tee-Object -FilePath "$O\loads.txt" -Append
        }
        Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
      }
    }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue; $env:TRACE = $null }
exit 0
