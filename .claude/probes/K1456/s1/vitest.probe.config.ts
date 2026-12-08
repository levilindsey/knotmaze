import { configDefaults, defineConfig } from "vitest/config";
import { resolve } from "node:path";
export default defineConfig({ root: resolve(__dirname, "../../../.."), test: { include: [".claude/probes/K1456/s1/*.ptest.ts"], exclude: [...configDefaults.exclude], testTimeout: 60000 } });
