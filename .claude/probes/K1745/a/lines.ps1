# Replace 1-based lines [From..To] of File with the contents of NewFile, after checking the first and last lines' starts.
param([string]$File, [int]$From, [int]$To, [string]$FirstStarts, [string]$LastStarts, [string]$NewFile)
$t = [IO.File]::ReadAllText($File); $nl = if ($t.Contains("`r`n")) { "`r`n" } else { "`n" }
$lines = [System.Collections.Generic.List[string]]($t -split "\r?\n")
if (-not $lines[$From - 1].StartsWith($FirstStarts)) { Write-Error "first line mismatch: $($lines[$From-1])"; exit 1 }
if (-not $lines[$To - 1].StartsWith($LastStarts)) { Write-Error "last line mismatch: $($lines[$To-1])"; exit 1 }
$new = (Get-Content $NewFile -Raw) -split "\r?\n"
if ($new[-1] -eq "") { $new = $new[0..($new.Count - 2)] }
$lines.RemoveRange($From - 1, $To - $From + 1); $lines.InsertRange($From - 1, [string[]]$new)
[IO.File]::WriteAllText($File, ($lines -join $nl)); "ok: $($To - $From + 1) -> $($new.Count) lines"
