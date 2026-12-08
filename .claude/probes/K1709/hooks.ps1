# K1709 stage 3: put s3.ts's throwaway S3HOOK lines into src/physics/forces.ts (-On) or take them out (-Off).
#   pwsh .claude/probes/K1709/hooks.ps1 -Root <worktree> -On|-Off
# The hooks: __s3.skip (whole pair, kind -1; floor 0; capsule 1), __s3.coll (collector decisions),
# __s3.log (every floor / capsule push). The ownership switch (__s3own, OWN0 in s3.ts and torn.ts) is
# a line in atPass. Never commit forces.ts with them in: -Off, then `Select-String S3HOOK` must find nothing.
param([string]$Root = (Get-Location).Path, [switch]$On, [switch]$Off)
$f = Join-Path $Root 'src/physics/forces.ts'
$t = [IO.File]::ReadAllText($f)
$nl = "`r`n"
if ($On) {
  if ($t.Contains('S3HOOK')) { 'hooks already in'; exit 0 }
  $reps = @(
    @("$nl$nl          // Closest points between segment (i -> next[i]) and$nl",
      "$nl          // S3HOOK (throwaway, never committed)$nl          // eslint-disable-next-line @typescript-eslint/no-explicit-any$nl          const __h = (globalThis as any).__s3; // S3HOOK$nl          if (__h !== undefined && __h.skip !== undefined && __h.skip(i, j, -1)) continue; // S3HOOK$nl$nl          // Closest points between segment (i -> next[i]) and$nl"),
    @("$nl              if (!nearRegistered) {$nl",
      "$nl              if (__h !== undefined && __h.coll !== undefined) __h.coll(i, j, properU, properV, nearRegistered); // S3HOOK$nl              if (!nearRegistered) {$nl"),
    @("                px /= d2d;$nl                py /= d2d;$nl",
      "                px /= d2d;$nl                py /= d2d;$nl                if (__h !== undefined) { if (__h.skip !== undefined && __h.skip(i, j, 0)) push2 = 0; if (__h.log !== undefined) __h.log(i, i2, j, j2, 0, px * push2, py * push2, s, t, hardDef, d2d); } // S3HOOK$nl"),
    @("          const push = (minDist - dist) * stiffness * 0.5;$nl",
      "          let push = (minDist - dist) * stiffness * 0.5; // S3HOOK const$nl          if (__h !== undefined) { if (__h.skip !== undefined && __h.skip(i, j, 1)) push = 0; if (__h.log !== undefined) __h.log(i, i2, j, j2, 1, nx * push, ny * push, s, t, minDist - dist, dist); } // S3HOOK$nl"),
    @("  if (cp === undefined || cc * 6 + 5 >= cp.length) return 3;$nl",
      "  if (cp === undefined || cc * 4 + 3 >= cp.length) return 3;$nl  if ((globalThis as any).__s3own === false || ((globalThis as any).__s3own === undefined && process.env.OWN0E)) return 3; // S3HOOK$nl")
  )
  foreach ($r in $reps) {
    $c = ([regex]::Matches($t, [regex]::Escape($r[0]))).Count
    if ($c -ne 1) { "anchor found $c times: $($r[0].Trim().Substring(0, [Math]::Min(60, $r[0].Trim().Length)))"; exit 1 }
    $t = $t.Replace($r[0], $r[1])
  }
  # the floor's push2 must be mutable
  $t = [regex]::Replace($t, '(\s)const push2 =', '$1let push2 = /* S3HOOK const */')
} elseif ($Off) {
  $lines = $t -split "`r?`n"
  $keep = foreach ($ln in $lines) {
    if ($ln -match '// S3HOOK \(throwaway' -or $ln -match '__h !== undefined' -or $ln -match 'const __h = ' -or $ln -match '__s3own') { continue }
    $ln = $ln.Replace('let push2 = /* S3HOOK const */', 'const push2 =').Replace('let push = (minDist - dist) * stiffness * 0.5; // S3HOOK const', 'const push = (minDist - dist) * stiffness * 0.5;')
    $ln
  }
  # drop the eslint comment the -On block put before `const __h`
  $out = New-Object System.Collections.Generic.List[string]
  for ($k = 0; $k -lt $keep.Count; $k++) {
    if ($keep[$k] -match '^\s+// eslint-disable-next-line @typescript-eslint/no-explicit-any$' -and $k + 1 -lt $keep.Count -and $keep[$k + 1].Trim() -eq '' ) { continue }
    $out.Add($keep[$k])
  }
  $t = $out -join $nl
}
[IO.File]::WriteAllText($f, $t)
# particle_system.ts: the SLOT4 cap in updatePassCover's mark (__s3lim, the `slots` switch in s3.ts)
$g = Join-Path $Root 'src/physics/particle_system.ts'
$u = [IO.File]::ReadAllText($g)
$plain = "      for (let u = 0; u < PASS_COVER_SLOTS; u++) {$nl"
# Env OWN0E=1 / SLOT4E=1: the ownership test off / 4 slots for a whole run, for runners that set no global (fold_census).
$hooked = "      const __lim = (globalThis as any).__s3lim ?? (process.env.SLOT4E ? 4 : PASS_COVER_SLOTS); // S3HOOK$nl      for (let u = 0; u < __lim; u++) {$nl"
if ($On -and -not $u.Contains('S3HOOK')) { $u = $u.Replace("      const s = pp * PASS_COVER_SLOTS;$nl$plain", "      const s = pp * PASS_COVER_SLOTS;$nl$hooked") }
if ($Off) { $u = $u.Replace($hooked, $plain) }
# the cover hold's length (__s3hold, the `hold` switch / HOLD0 in s3.ts and torn.ts)
$hplain = "      if (age > EMERGENT_HOLD) continue;$nl"
# Env HOLDOFF=<t> / HOLDON=<t>: the hold off from sim t / off until sim t (for runners that set no global, e.g. fold_census).
$hhooked = "      if (age > ((globalThis as any).__s3hold ?? ((process.env.HOLDOFF !== undefined && this.simTime >= +process.env.HOLDOFF) || (process.env.HOLDON !== undefined && this.simTime < +process.env.HOLDON) ? 0 : EMERGENT_HOLD))) continue; // S3HOOK$nl"
if ($On) { $u = $u.Replace($hplain, $hhooked) }
if ($Off) { $u = $u.Replace($hhooked, $hplain) }
# K1709 s3b: a per-row cover switch (__s3row(ca, ka, cb, kb, simTime, ps) true = that emergent or held row adds no PassCover windows)
$rplain = "      addWindow(ca, ka, (eBase + k) * 2);$nl      addWindow(cb, kb, (eBase + k) * 2 + 1);$nl"
$rhooked = "      if (!(globalThis as any).__s3row?.(ca, ka, cb, kb, this.simTime, this)) { addWindow(ca, ka, (eBase + k) * 2); addWindow(cb, kb, (eBase + k) * 2 + 1); } // S3HOOK$nl"
$hrplain = "      addWindow(ca, ka, id * 2);$nl      addWindow(cb, kb, id * 2 + 1);$nl"
$hrhooked = "      if (!(globalThis as any).__s3row?.(ca, ka, cb, kb, this.simTime, this)) { addWindow(ca, ka, id * 2); addWindow(cb, kb, id * 2 + 1); } // S3HOOK$nl"
if ($On) { $u = $u.Replace($rplain, $rhooked).Replace($hrplain, $hrhooked) }
if ($Off) { $u = $u.Replace($rhooked, $rplain).Replace($hrhooked, $hrplain) }
# K1709 s3b: the clamp-lag reach switch (__s3lag false = reach CONTACT_OWN_CTRL alone; LAGONAT in e64.ts). -On never adds it (it was hand-placed after the contactPass fill); -Off drops it.
if ($Off) { $u = (($u -split "`r`n") | Where-Object { $_ -notmatch '__s3lag' }) -join "`r`n" }
[IO.File]::WriteAllText($g, $u)
"S3HOOK lines now: $(([regex]::Matches($t, 'S3HOOK')).Count) + $(([regex]::Matches($u, 'S3HOOK')).Count)"
