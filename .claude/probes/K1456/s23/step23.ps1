# K1456 S23 (S22's step22.ps1, its own root and profiles; m = -Base + &gfx=quick, d = -Mine as is) under the perf lock (S21's step4 with variants): interleaved cold loads (fresh profile each, WAITALL: until
# the worker's last link and the quick tier's swap) of each link in each variant, -Rounds rounds, the variant order
# reversed every other round; -Warm 1 adds a second (warm) load on the profile of each variant's cold load.
# Variants (-Kinds): m = -Base as is; q = -Mine + &gfx=quick (the quick program first and alone); w = -Mine +
# &gfx=quick with cquick "with" (beside the first picture's full programs); o = -Mine as is (switch off).
# One line per load into out\<Tag>\loads.txt (cold22's line).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S23' -What 'cold table' -Cmd "& '<this>' -Base c9864e3d4 -Mine <sha>"
param([string]$Base, [string]$Mine, [string]$Kinds = 'm,q', [int]$Port = 5942, [string]$Links = 'a4,dy', [string]$Tag = 'cold',
  [int]$Rounds = 1, [int]$Warm = 0, [int]$Start = 1, [int]$BuildOnly = 0, [string]$Wait = '2', [int]$Cap = 100)
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s23-b'
$bs = (git -C $repo rev-parse --short $Base).Trim(); $ms = (git -C $repo rev-parse --short $Mine).Trim()
foreach ($sha in @($bs, $ms)) {
  if (-not (Test-Path "$root\$sha\index.html")) { & "$repo\scripts\preview.ps1" -Ref $sha -Root $root -BuildOnly *> "$O\build_$sha.log"; "build $sha exit $LASTEXITCODE" }
  if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
}
if ($BuildOnly) { exit 0 }
$V = @{
  m = @{ sha = $bs; q = '&gfx=quick'; opts = '' }
  d = @{ sha = $ms; q = ''; opts = '' }
  q = @{ sha = $ms; q = '&gfx=quick'; opts = '' }
  w = @{ sha = $ms; q = '&gfx=quick'; opts = '{"cquick":"with"}' }
  o = @{ sha = $ms; q = ''; opts = '' }
  n = @{ sha = $ms; q = '&gfx=quick'; opts = '{"qwarm":1000000000}' }
  g = @{ sha = $ms; q = '&gfx=quick'; opts = '{"qform":{"cut":"gap"}}' }
  s = @{ sha = $ms; q = '&gfx=quick'; opts = '{"qform":{"cut":"sec"}}' }
  x = @{ sha = $ms; q = '&gfx=quick'; opts = '{"qform":{"cut":"sec,gap"}}' }
  e = @{ sha = $ms; q = '&gfx=quick'; opts = '{"qform":{"cut":"oe"}}' }
  f = @{ sha = $ms; q = '&gfx=full'; opts = '' }
}
$kl = @($Kinds -split '[, ]' | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "$bs=$bs", "$ms=$ms") -PassThru -WindowStyle Hidden
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  for ($r = $Start; $r -lt $Start + $Rounds; $r++) {
    $order = if ($r % 2) { $kl } else { $kl[($kl.Count - 1)..0] }
    foreach ($l in ($Links -split '[, ]' | Where-Object { $_ })) {
      foreach ($k in $order) {
        $vr = $V[$k]; $id = "${l}_${k}_r$r"
        $prof = Join-Path $env:TEMP "k1456s23-prof-$id"
        $env:WAITALL = $Wait; $env:OPTS = $vr.opts
        $line = node "$S\..\s22\cold22.mjs" "http://localhost:$Port/$($vr.sha)/$($LQ[$l])$($vr.q)" $prof "$O\$id.json" $Cap 2>&1
        "$id cold : $line" | Tee-Object -FilePath "$O\loads.txt" -Append
        if ($Warm) {
          $env:WAITALL = $Wait
          $line = node "$S\..\s22\cold22.mjs" "http://localhost:$Port/$($vr.sha)/$($LQ[$l])$($vr.q)" $prof "$O\${id}_warm.json" 60 2>&1
          "$id warm : $line" | Tee-Object -FilePath "$O\loads.txt" -Append
        }
        $env:WAITALL = $null; $env:OPTS = $null
        Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
      }
    }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
exit 0
