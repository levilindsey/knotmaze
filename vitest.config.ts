import { configDefaults, defineConfig } from "vitest/config";

// Agent worktrees live under .claude/worktrees/ INSIDE the repo; without
// an exclude, vitest's default glob sweeps every worktree's copy of the
// suite into one run (3x the files, failures from mid-work trees).
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "**/.claude/**"],
    // The suite is CPU-bound and CI's runner is slow and uneven: the plan
    // identity test ran in 2.6 s here, 4.1 s on one CI run and 7.7 s on
    // the next, past the 5 s default (the K108 deploy went red), and
    // several physics tests sit at 2-4 s there. Tests that need longer
    // still set their own timeout.
    testTimeout: 30000,
    // K1773: two projects. "wasm" is the whole suite with the WASM collision loaded, as the app runs once the
    // module is ready (test/collision_setup.ts); "js" reruns the pins and the physics tests on forces.ts's JS, the
    // app before the module is ready or without WebAssembly. Both must give the same bytes.
    projects: [
      { extends: true, test: { name: "wasm", setupFiles: ["./test/collision_setup.ts"] } },
      {
        extends: true,
        test: {
          name: "js",
          setupFiles: ["./test/collision_setup.ts"],
          env: { KNOT_COLLISION: "js" },
          include: [
            "test/physics/**/*.test.ts",
            "test/quiescence.regression.test.ts",
            "test/core/maze_plan_identity.test.ts",
            "test/core/deterministic_math.test.ts",
            "test/ui/daily_link.test.ts",
          ],
          // It compares the two itself.
          exclude: [...configDefaults.exclude, "**/.claude/**", "test/physics/collision_wasm.test.ts"],
        },
      },
    ],
  },
});
