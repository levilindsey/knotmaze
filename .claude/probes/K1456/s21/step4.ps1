# K1456 S21 step 4 under the perf lock: interleaved cold loads (fresh profile each, WAITALL: until the worker's last
# link) of each link on each build (-Refs, built once into $env:TEMP\k1456s21-b), -Rounds rounds, the build order
# reversed every other round; -Warm 1 adds a second (warm) load on the profile of each build's first cold load.
# One line per load into out\<Tag>\loads.txt (cold21's line); tab21.mjs makes the table.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S21' -What 'step 4' -Cmd "& '<this>' -Refs 49b6274c4,<mine>"
param([string[]]$Refs, [int]$Port = 5981, [string]$Links = 'a4,dy', [string]$Tag = 's4', [int]$Rounds = 1, [int]$Warm = 0, [int]$Start = 1)
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s21-b'
$Refs = @($Refs | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$shas = @($Refs | ForEach-Object { (git -C $repo rev-parse --short $_).Trim() })
foreach ($sha in $shas) {
  if (-not (Test-Path "$root\$sha\index.html")) { & "$repo\scripts\preview.ps1" -Ref $sha -Root $root -BuildOnly *> "$O\build_$sha.log"; "build $sha exit $LASTEXITCODE" }
  if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
}
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@("$S\..\s1\serve_multi.mjs", "$Port", $root) + @($shas | ForEach-Object { "$_=$_" })) -PassThru -WindowStyle Hidden
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  for ($r = $Start; $r -lt $Start + $Rounds; $r++) {
    $order = if ($r % 2) { $shas } else { $shas[($shas.Count - 1)..0] }
    foreach ($l in ($Links -split ',')) {
      foreach ($sha in $order) {
        $id = "${l}_${sha}_r$r"
        $prof = Join-Path $env:TEMP "k1456s21-prof-$id"
        $env:WAITALL = "1"
        $line = node "$S\cold21.mjs" "http://localhost:$Port/$sha/$($LQ[$l])" $prof "$O\$id.json" 150 2>&1
        "$id cold : $line" | Tee-Object -FilePath "$O\loads.txt" -Append
        if ($Warm) {
          $env:WAITALL = "0"
          $line = node "$S\cold21.mjs" "http://localhost:$Port/$sha/$($LQ[$l])" $prof "$O\${id}_warm.json" 60 2>&1
          "$id warm : $line" | Tee-Object -FilePath "$O\loads.txt" -Append
        }
        $env:WAITALL = $null
        Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
      }
    }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
exit 0
