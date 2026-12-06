// diag1206 lane D: preload (NODE_OPTIONS=--import) that sets the throwaway src hooks from env:
// DIAG_SKIP=<n> (same-chain collision skip), DIAG_ANNEAL=<t0>:<t1> (post-release weld floor).
globalThis.__diag = {};
if (process.env.DIAG_SKIP) globalThis.__diag.skip = +process.env.DIAG_SKIP;
if (process.env.DIAG_ANNEAL) globalThis.__diag.anneal = process.env.DIAG_ANNEAL.split(":").map(Number);
