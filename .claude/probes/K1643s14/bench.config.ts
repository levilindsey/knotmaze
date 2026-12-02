// K1643 s14 microbench config: `npx vitest run --config .claude/probes/K1643s14/bench.config.ts`
// (the repo's config excludes .claude/**).
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    root: "../../..",
    include: [".claude/probes/K1643s14/bench.test.ts"],
    exclude: [],
    testTimeout: 600_000,
  },
});
