# K1803 (cr.ps1): S32's cr32.ps1 (k1456-s32) with profiles k1803-prof-*, builds in $env:TEMP\k1803-b, outputs in K1803\out\<Tag>.
# K1456 S32 (cr32.ps1): S31's cr31.ps1 with profiles k1803-prof-*, outputs in s32\out\<Tag>, -Pre <ms> for every variant
# (a variant's own PRE from -Extra wins) and -Trace (env TRACE per load: <OutDir>\<id>.trace.json, for tl32.mjs).
# K1456 S31 (cr31.ps1): a copy of S30's cr30.ps1 (names, outputs and profiles moved to s31).
# K1456 S30 (cr31.ps1): a copy of S29's cr29.ps1 (names, outputs and profiles moved to s30).
# K1456 S29 (cr31.ps1): S28's cr28.ps1 on ../s28/cold28.mjs, outputs in s29\out\<Tag>, profiles k1803-prof-*.
# K1456 S28 (cr28.ps1): S27's st27.ps1 on cold28.mjs, with a 4th -Extra field: PRE ms (wait between launch and navigation).
# K1456 S27: S24's st24.ps1 for any number of builds and the three test links. Interleaved cold loads (fresh profile
# each) of each link in each variant, -Rounds rounds, the variant order reversed every other round. One line per load
# into out\<Tag>\loads.txt (cold27's line: pass1, quick, full, the first set, full0/full1/full2 done/own seconds).
# -Builds 'm=<ref>,b=<ref>,s=<ref>': each built once into $env:TEMP\k1456s27-b\<sha> (scripts/preview.ps1 -BuildOnly).
# Variants (-Kinds): a build key alone (m, b, s: that build, no quick); w = m + gfx=quick; sq = s + gfx=quick;
# cq = m + gfx=quick + __knotGfOpts {"cap":20} (S24's c1); extra: -Extra '<k>=<build key>|<query>|<opts json>;...'.
# -WarmKinds 'm,s': those kinds also load a second time on the same profile (logged "<id> warm :").
# Links (-Links): a4 = A_4, dy = the daily, l = L (all with snd=none).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S27' -What 'cold' -Cmd "& '<this>' -Builds 'm=df505a87a,b=792fe3276' -Kinds b,m"
param([string]$Builds, [string]$Kinds = 'm', [int]$Port = 5971, [string]$Links = 'a4,dy,l', [string]$Tag = 'cold',
  [int]$Rounds = 1, [int]$Start = 1, [string]$Wait = '2', [int]$Cap = 100, [string]$Extra = '', [int]$BuildOnly = 0,
  [int]$QuietPct = 10, [double]$QuietMax = 3, [string]$WarmKinds = '', [string]$Pre = '', [switch]$Trace)
function Wait-Quiet {
  $t0 = Get-Date
  while ($true) {
    # 06:14: one sample threw "a counter with a negative denominator value" and ended the run (round 3): sample again
    try { $v = (Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 3 -MaxSamples 1 -ErrorAction Stop).CounterSamples[0].CookedValue }
    catch { $v = 100 }
    $el = [int]((Get-Date) - $t0).TotalSeconds
    if ($v -le $QuietPct) { return "quiet $([int]$v)% +${el}s" }
    if ($el -ge $QuietMax * 60) { return "NOTQUIET $([int]$v)% +${el}s" }
  }
}
$Kit = $PSScriptRoot; $OutDir = "$Kit\out\$Tag"; New-Item -ItemType Directory $OutDir -Force | Out-Null
$repo = (Resolve-Path "$Kit\..\..\..").Path
$root = Join-Path $env:TEMP 'k1803-b'
$B = [ordered]@{}
foreach ($e in ($Builds -split ',' | Where-Object { $_ })) { $k, $ref = $e -split '=', 2; $B[$k] = (git -C $repo rev-parse --short $ref).Trim() }
foreach ($sha in @($B.Values | Select-Object -Unique)) {
  if (-not (Test-Path "$root\$sha\index.html")) { & "$repo\scripts\preview.ps1" -Ref $sha -Root $root -BuildOnly *> "$OutDir\build_$sha.log"; "build $sha exit $LASTEXITCODE" }
  if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
}
"builds: $(($B.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join ' ')" | Tee-Object -FilePath "$OutDir\loads.txt" -Append
if ($BuildOnly) { exit 0 }
$V = @{}
foreach ($k in $B.Keys) { $V[$k] = @{ sha = $B[$k]; q = ''; opts = '' } }
if ($B.Contains('m')) {
  $V['w'] = @{ sha = $B['m']; q = '&gfx=quick'; opts = '' }
  $V['cq'] = @{ sha = $B['m']; q = '&gfx=quick'; opts = '{"cap":20}' }
}
if ($B.Contains('s')) { $V['sq'] = @{ sha = $B['s']; q = '&gfx=quick'; opts = '' } }
foreach ($e in ($Extra -split ';' | Where-Object { $_ })) {
  $k, $rest = $e -split '=', 2; $pp = $rest -split '\|', 4
  $V[$k] = @{ sha = $B[$pp[0]]; q = $pp[1]; opts = $pp[2]; pre = $(if ($pp.Count -gt 3) { $pp[3] } else { '' }) }
}
$kl = @($Kinds -split '[, ]' | Where-Object { $_ })
foreach ($k in $kl) { if (-not $V.Contains($k)) { "unknown kind $k"; exit 2 } }
$wk = @($WarmKinds -split '[, ]' | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srvArgs = @("$Kit\..\K1456\s1\serve_multi.mjs", "$Port", $root) + @($B.Values | Select-Object -Unique | ForEach-Object { "$_=$_" })
$srv = Start-Process node -ArgumentList $srvArgs -PassThru -WindowStyle Hidden
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none'; l = '?3.FCBQ1H6L4-6NPbeg8HHN09w&snd=none' }
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  for ($r = $Start; $r -lt $Start + $Rounds; $r++) {
    $order = if ($r % 2) { $kl } else { $kl[($kl.Count - 1)..0] }
    foreach ($l in ($Links -split '[, ]' | Where-Object { $_ })) {
      foreach ($k in $order) {
        $vr = $V[$k]; $id = "${l}_${k}_r$r"
        $prof = Join-Path $env:TEMP "k1803-prof-$id"
        $env:WAITALL = $Wait; $env:OPTS = $vr.opts; $env:PRE = $(if ($vr.pre) { $vr.pre } elseif ($Pre) { $Pre } else { $null }); $env:TRACE = $(if ($Trace) { "$OutDir\$id.trace.json" } else { $null })
        $qg = Wait-Quiet
        $smp = Start-Job { Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 90 | % { [double]$_.CounterSamples[0].CookedValue } }
        $line = node "$Kit\..\K1456\s28\cold28.mjs" "http://localhost:$Port/$($vr.sha)/$($LQ[$l])$($vr.q)" $prof "$OutDir\$id.json" $Cap 2>&1
        Stop-Job $smp; $cs = @(Receive-Job $smp -ErrorAction SilentlyContinue | Where-Object { $_ -is [double] }); Remove-Job $smp -Force
        $cm = if ($cs.Count) { [int](($cs | Measure-Object -Average).Average) } else { -1 }
        "$id cold : $line | $qg cpu $cm" | Tee-Object -FilePath "$OutDir\loads.txt" -Append
        if ($wk -contains $k) {
          $line = node "$Kit\..\K1456\s28\cold28.mjs" "http://localhost:$Port/$($vr.sha)/$($LQ[$l])$($vr.q)" $prof "$OutDir\${id}_warm.json" 60 2>&1
          "$id warm : $line" | Tee-Object -FilePath "$OutDir\loads.txt" -Append
        }
        $env:WAITALL = $null; $env:OPTS = $null; $env:PRE = $null; $env:TRACE = $null
        if ($prof -like '*k1803-prof-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
      }
    }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
exit 0


