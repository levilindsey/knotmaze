# K1456 s3: offline FXC (Chrome's own d3dcompiler_47.dll) of ANGLE's translated fragment HLSL (hlsl.mjs output),
# wrapped the way ANGLE's link wraps it (PS_INPUT/PS_OUTPUT, ANGLE_ENABLE_LOOP_FLATTEN), ps_5_0. One compile per
# process: run several processes side by side for a batch (each D3DCompile is single-threaded).
#   pwsh fxc.ps1 -Hlsl <x.frag.hlsl> [-Flags 0xC000] [-Out <x.json>] [-Asm <x.asm>]
# Flags: 0 = /O1, 0xC000 = /O2 (ANGLE's default, inferred), 0x8000 = /O3, 0x4 = skip optimization.
param([Parameter(Mandatory)][string]$Hlsl, [int]$Flags = 0xC000, [string]$Out = '', [string]$Asm = '')
$ErrorActionPreference = 'Stop'
$dll = Get-ChildItem 'C:\Program Files\Google\Chrome\Application\*\d3dcompiler_47.dll' | Sort-Object FullName -Descending | Select-Object -First 1
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public static class K1456Fxc {
  [DllImport("kernel32", SetLastError=true, CharSet=CharSet.Unicode)] static extern IntPtr LoadLibrary(string p);
  [DllImport("kernel32", SetLastError=true, CharSet=CharSet.Ansi)] static extern IntPtr GetProcAddress(IntPtr h, string n);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate int CompileFn(byte[] src, UIntPtr size, string name, IntPtr defs, IntPtr inc,
    [MarshalAs(UnmanagedType.LPStr)] string entry, [MarshalAs(UnmanagedType.LPStr)] string target, uint f1, uint f2, out IntPtr code, out IntPtr err);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate int DisFn(IntPtr src, UIntPtr size, uint flags, IntPtr comments, out IntPtr dis);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate IntPtr PtrFn(IntPtr self);
  [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate UIntPtr SizeFn(IntPtr self);
  static IntPtr Slot(IntPtr o, int i) { return Marshal.ReadIntPtr(Marshal.ReadIntPtr(o), i * IntPtr.Size); }
  public static IntPtr BufPtr(IntPtr b) { return ((PtrFn)Marshal.GetDelegateForFunctionPointer(Slot(b, 3), typeof(PtrFn)))(b); }
  public static int BufSize(IntPtr b) { return (int)((SizeFn)Marshal.GetDelegateForFunctionPointer(Slot(b, 4), typeof(SizeFn)))(b).ToUInt64(); }
  public static string Text(IntPtr b) { return b == IntPtr.Zero ? "" : Marshal.PtrToStringAnsi(BufPtr(b), BufSize(b)); }
  // K1456 S17: the compile's own thread CPU time (user + kernel), which time slicing by other processes does not add to
  [DllImport("kernel32")] static extern IntPtr GetCurrentThread();
  [DllImport("kernel32")] static extern bool GetThreadTimes(IntPtr t, out long c, out long x, out long k, out long u);
  static double ThreadMs() { long c, x, k, u; GetThreadTimes(GetCurrentThread(), out c, out x, out k, out u); return (k + u) / 10000.0; }
  public static double CpuMs;
  public static int Compile(string dll, string src, uint flags, out double ms, out int bytes, out string err, out string asm) {
    IntPtr h = LoadLibrary(dll);
    var c = (CompileFn)Marshal.GetDelegateForFunctionPointer(GetProcAddress(h, "D3DCompile"), typeof(CompileFn));
    var d = (DisFn)Marshal.GetDelegateForFunctionPointer(GetProcAddress(h, "D3DDisassemble"), typeof(DisFn));
    byte[] s = System.Text.Encoding.ASCII.GetBytes(src);
    IntPtr code, e; double t0 = ThreadMs(); var sw = System.Diagnostics.Stopwatch.StartNew();
    int hr = c(s, (UIntPtr)s.Length, "k1456", IntPtr.Zero, IntPtr.Zero, "main", "ps_5_0", flags, 0, out code, out e);
    ms = sw.Elapsed.TotalMilliseconds; CpuMs = ThreadMs() - t0; err = Text(e); bytes = 0; asm = "";
    if (code != IntPtr.Zero) { bytes = BufSize(code); IntPtr dis; if (d(BufPtr(code), (UIntPtr)bytes, 0, IntPtr.Zero, out dis) == 0) asm = Text(dis); }
    return hr;
  }
}
"@
$src = Get-Content -Raw $Hlsl
$src = "#define ANGLE_ENABLE_LOOP_FLATTEN 1`n" + $src
$src = $src.Replace('@@ PIXEL OUTPUT @@', @"
struct PS_INPUT { float4 dx_Position : SV_Position; float4 gl_Position : TEXCOORD0; };
struct PS_OUTPUT { uint4 oP : SV_Target0; };
PS_OUTPUT generateOutput() { PS_OUTPUT o; o.oP = out_oP; return o; }
"@).Replace('@@ PIXEL MAIN PARAMETERS @@', 'PS_INPUT input').Replace('@@ MAIN PROLOGUE @@',
  'gl_FragCoord.x = input.dx_Position.x - dx_FragCoordOffset.x; gl_FragCoord.y = input.dx_Position.y - dx_FragCoordOffset.y; gl_FragCoord.z = input.dx_Position.z; gl_FragCoord.w = rcp(input.gl_Position.w);')
$ms = 0.0; $bytes = 0; $err = ''; $asmText = ''
$hr = [K1456Fxc]::Compile($dll.FullName, $src, [uint32]$Flags, [ref]$ms, [ref]$bytes, [ref]$err, [ref]$asmText)
$slots = if ($asmText -match 'Approximately (\d+) instruction slots used') { [int]$Matches[1] } else { -1 }
$lines = ($asmText -split "`n").Count
$r = [ordered]@{ hlsl = (Split-Path $Hlsl -Leaf); flags = ('0x{0:X}' -f $Flags); hr = ('0x{0:X8}' -f $hr); ms = [math]::Round($ms); cpu = [math]::Round([K1456Fxc]::CpuMs); bytes = $bytes; slots = $slots; asmLines = $lines;
  loops = ([regex]::Matches($asmText, '(?m)^\s*loop\b')).Count; err = $err.Substring(0, [math]::Min(400, $err.Length)) }
$j = $r | ConvertTo-Json -Compress
if ($Out) { $j | Out-File -Encoding utf8 $Out }
if ($Asm) { $asmText | Out-File -Encoding utf8 $Asm }
$j
