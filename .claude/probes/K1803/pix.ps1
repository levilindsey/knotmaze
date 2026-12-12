# K1803 (pix.ps1): the stage's 0 px checks in one perf-lock hold, K1456 S29's pix29.ps1 (k1456-s31) cut to the brief's
# links: two lanes (each its own hidden pwsh and port), A_4 then L, and D_1 then the daily, each stream its own profile
# (k1803-prof-pix-<stream>), cap.ps1 with tags o, o2 = master and s = the change. Logs in out\pix.log, out\pix-<stream>.log;
# captures in out\cap-<stream>.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1803' -What 'pix' -Cmd "& '<this>' -Base 134ad0dbe -Chg 49697f3b4"
param([Parameter(Mandatory)][string]$Chg, [string]$Base = '134ad0dbe', [int]$CapMin = 22, [string]$Stream = '', [int]$Port = 0)
$K = $PSScriptRoot; $O = "$K\out"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1803-b"; $log = "$O\pix.log"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Out-File -Append $log }
$tags = "o=$Base,o2=$Base,s=$Chg"
if ($Stream) {
  foreach ($one in ($Stream -split ';')) {
    $prof = "$env:TEMP\k1803-prof-pix-$one"
    Log "stream $one start"
    & "$K\cap.ps1" -Root $B -Tags $tags -Port $Port -Links $one -CapMin $CapMin -Prof $prof -OutName "cap-$one" *> "$O\pix-$one.log"
    if ($prof -like '*k1803-prof-pix-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
    Log "stream $one end"
  }
  exit 0
}
$streams = @(@{ s = 'A_4;L'; p = 5980 }, @{ s = 'D_1;daily'; p = 5981 })
$procs = foreach ($x in $streams) {
  Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-File', $PSCommandPath, '-Chg', $Chg, '-Base', $Base,
    '-CapMin', $CapMin, '-Stream', $x.s, '-Port', $x.p }
Log "started $($procs.Count) streams"
foreach ($p in $procs) { $p.WaitForExit() }
Log "all streams done"
"all done"
exit 0