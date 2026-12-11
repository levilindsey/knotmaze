# K1777 s1: drag77.mjs on builds under $env:TEMP\k1777-prev\<sha> (serve_multi on -Port), one fresh profile per load,
# each link of -Links, ANGLE/SALT as given. Lines into out\<Tag>\drag.txt. Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1777 s1' -What 'drag' -Cmd "& '<this>' -Shas <sha>"
param([string]$Shas, [string]$Q = '&gfx=nokhr', [string]$Links = 'a4,dy', [int]$Port = 5962, [string]$Tag = 'drag',
  [string]$Angle = 'vulkan', [int]$Salt = 1)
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
  foreach ($l in ($Links -split '[, ]' | Where-Object { $_ })) {
    foreach ($sha in $sl) {
      $id = "${l}_${sha}"
      $prof = Join-Path $env:TEMP "k1777-prof-drag-$id"
      $line = node "$S\drag77.mjs" "http://localhost:$Port/$sha/$($LQ[$l])$Q" $prof $O $id 2>&1
      "$line" | Tee-Object -FilePath "$O\drag.txt" -Append
      Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
exit 0
