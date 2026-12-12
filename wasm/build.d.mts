// K1773: types for wasm/build.mjs (the tests import it).
export const SOURCE: string;
export const BINARY: string;
export function buildCollision(): Promise<{ binary: Uint8Array; text: string }>;
