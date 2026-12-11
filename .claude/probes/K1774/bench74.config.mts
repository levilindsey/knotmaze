// K1774 s3: vitest config for the probe benches here (the repo's config excludes .claude/**).
//   npx vitest run --config .claude/probes/K1774/bench74.config.mts
import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: [".claude/probes/K1774/*.bench74.test.ts"], root: process.cwd() } });
