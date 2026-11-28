# K1604 s13: compile an HLSL file (a trace13/tr13 dump of what ANGLE handed D3DCompile) offline with the system's
# d3dcompiler_47.dll, the way ANGLE's D3D11 renderer does: entry main, ps_5_0 (vs_5_0 for a VS_INPUT file), the
# ANGLE_ENABLE_LOOP_FLATTEN macro, then each of its fallback configs (default, skip validation, skip optimization).
# Prints per config: ok or the HRESULT, the ms, and the compiler's messages. CPU only; run it under the perf lock.
#   pwsh fxc13.ps1 -File <hlsl> [-Flags <uint>] [-NoMacro] [-Configs default,skipval,skipopt]
param([Parameter(Mandatory)][string]$File, [uint32]$Flags = 0, [switch]$NoMacro, [string[]]$Configs = @('default', 'skipval', 'skipopt'))
if (-not ('Fxc13' -as [type])) {
  Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class Fxc13 {
  [StructLayout(LayoutKind.Sequential)] public struct Macro { public IntPtr Name; public IntPtr Def; }
  [DllImport("d3dcompiler_47.dll", CallingConvention = CallingConvention.StdCall)]
  static extern int D3DCompile(byte[] src, UIntPtr len, string name, Macro[] defines, IntPtr include, string entry, string target, uint f1, uint f2, out IntPtr code, out IntPtr errs);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate IntPtr PtrFn(IntPtr self);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate UIntPtr SizeFn(IntPtr self);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate uint RelFn(IntPtr self);
  static Delegate V(IntPtr blob, int slot, Type t) { IntPtr vt = Marshal.ReadIntPtr(blob); return Marshal.GetDelegateForFunctionPointer(Marshal.ReadIntPtr(vt, slot * IntPtr.Size), t); }
  static string Text(IntPtr blob) {
    if (blob == IntPtr.Zero) return "";
    IntPtr p = ((PtrFn)V(blob, 3, typeof(PtrFn)))(blob); long n = (long)((SizeFn)V(blob, 4, typeof(SizeFn)))(blob).ToUInt64();
    byte[] b = new byte[n]; Marshal.Copy(p, b, 0, (int)n); ((RelFn)V(blob, 2, typeof(RelFn)))(blob); return Encoding.ASCII.GetString(b).TrimEnd('\0');
  }
  public static string Run(string hlsl, string target, uint flags, bool macro, out int hr, out long size) {
    byte[] src = Encoding.ASCII.GetBytes(hlsl); Macro[] defs = null;
    if (macro) defs = new Macro[] { new Macro { Name = Marshal.StringToHGlobalAnsi("ANGLE_ENABLE_LOOP_FLATTEN"), Def = Marshal.StringToHGlobalAnsi("1") }, new Macro() };
    IntPtr code, errs; hr = D3DCompile(src, (UIntPtr)src.Length, "angle", defs, IntPtr.Zero, "main", target, flags, 0, out code, out errs);
    size = 0; if (code != IntPtr.Zero) { size = (long)((SizeFn)V(code, 4, typeof(SizeFn)))(code).ToUInt64(); ((RelFn)V(code, 2, typeof(RelFn)))(code); }
    return Text(errs);
  }
}
'@
}
$hlsl = [IO.File]::ReadAllText((Resolve-Path $File))
$target = if ($hlsl -match 'struct VS_INPUT|VS_OUTPUT main') { 'vs_5_0' } else { 'ps_5_0' }
$cfg = @{ default = 0; skipval = 2; skipopt = 4 }   # D3DCOMPILE_SKIP_VALIDATION = 2, D3DCOMPILE_SKIP_OPTIMIZATION = 4
foreach ($c in $Configs) {
  $f = $Flags -bor [uint32]$cfg[$c]; $sw = [Diagnostics.Stopwatch]::StartNew()
  $hr = 0; $size = 0; $msg = [Fxc13]::Run($hlsl, $target, $f, -not $NoMacro, [ref]$hr, [ref]$size)
  $res = if ($hr -eq 0) { "ok ($size B)" } else { 'HRESULT 0x{0:X8}' -f $hr }
  "$c flags 0x$('{0:X}' -f $f) $target $res $($sw.ElapsedMilliseconds) ms"
  if ($msg) { ($msg -split "`n" | Where-Object { $_.Trim() } | Select-Object -First 12 | ForEach-Object { "   $($_.Trim())" }) -join "`n" }
}
