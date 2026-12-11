# K1456 S21: sample the CPU time of one Chrome's processes (the browser pid and its descendants) every -Ms ms until
# the stop file exists. Lines: epochMs,pid,type,cpuMs (type from the command line: browser, gpu-process, renderer,
# utility...). Started by par21.mjs / cold21.mjs, which write the stop file when done.
#   pwsh cpu21.ps1 -BrowserPid <pid> -Out <csv> -Stop <file> [-Ms 250]
param([Parameter(Mandatory)][int]$BrowserPid, [Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Stop, [int]$Ms = 250)
$types = @{}
# the whole machine too (pid 0, type "system": busy ms of all logical processors, kernel + user - idle)
Add-Type -Namespace S21 -Name Sys -MemberDefinition '[DllImport("kernel32.dll")] public static extern bool GetSystemTimes(out long idle, out long kernel, out long user);' -ErrorAction SilentlyContinue
$sw = [IO.StreamWriter]::new($Out, $false)
$lastScan = [datetime]::MinValue
try {
  while (-not (Test-Path $Stop)) {
    if (((Get-Date) - $lastScan).TotalMilliseconds -gt 1000) {
      $lastScan = Get-Date
      $all = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" -ErrorAction SilentlyContinue
      $kids = @{ $BrowserPid = $true }
      for ($k = 0; $k -lt 4; $k++) { foreach ($p in $all) { if ($kids.ContainsKey([int]$p.ParentProcessId)) { $kids[[int]$p.ProcessId] = $true } } }
      foreach ($p in $all) {
        $id = [int]$p.ProcessId
        if (-not $kids.ContainsKey($id) -or $types.ContainsKey($id)) { continue }
        $m = [regex]::Match([string]$p.CommandLine, '--type=([a-z-]+)')
        $ty = if ($id -eq $BrowserPid) { 'browser' } elseif ($m.Success) { $m.Groups[1].Value } else { 'other' }
        if ($ty -eq 'utility' -and $p.CommandLine -match 'utility-sub-type=([\w.]+)') { $ty = "utility/$($Matches[1])" }
        $types[$id] = $ty
      }
    }
    $t = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $si = 0L; $sk = 0L; $su = 0L
    if ([S21.Sys]::GetSystemTimes([ref]$si, [ref]$sk, [ref]$su)) { $sw.WriteLine("$t,0,system,$([math]::Round(($sk + $su - $si) / 10000))") }
    foreach ($id in @($types.Keys)) {
      try {
        $pr = [Diagnostics.Process]::GetProcessById($id)
        $sw.WriteLine("$t,$id,$($types[$id]),$([math]::Round($pr.TotalProcessorTime.TotalMilliseconds))")
        # the GPU process and the renderers: per thread too (how many threads burn CPU at once)
        if ($types[$id] -eq 'gpu-process' -or $types[$id] -eq 'renderer') {
          foreach ($th in $pr.Threads) { try { $sw.WriteLine("$t,$id,$($types[$id]):$($th.Id),$([math]::Round($th.TotalProcessorTime.TotalMilliseconds))") } catch { } }
        }
      } catch { }
    }
    $sw.Flush()
    Start-Sleep -Milliseconds $Ms
  }
} finally { $sw.Dispose() }
