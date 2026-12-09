// K1456 S6: runs this folder's dump tests (the repo config excludes .claude/).
import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: [".claude/probes/K1456/s6/*.test.ts"], exclude: [] } });
