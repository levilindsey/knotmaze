// K1805 s3: vite_plugin.ts's virtual module: the GLSL text's SHA-256 (hex) -> its WGSL entry's URL.
declare module "virtual:gf-wgsl" {
  const table: Record<string, string>;
  export default table;
}
