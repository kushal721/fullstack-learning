import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { coverageModule } from "./coverage.js";
import { flakyTestsModule } from "./flaky-tests.js";
import { testsInCiModule } from "./tests-in-ci.js";

// Advanced: steps 10–13. Code coverage, Tests in CI, Flaky tests.
export const advanced: LevelPlan = {
  outcome:
    "Read coverage without being fooled by it, make tests guard every pull request in CI, and find and fix flaky tests.",
  steps: [
    coverageModule,
    testsInCiModule,
    flakyTestsModule,
    levelCheck("advanced-check", "Advanced check", [
      ["testing-advanced-coverage-no-expect", "coverage"],
      ["testing-advanced-branch-coverage", "coverage"],
      ["testing-advanced-required-check", "tests-in-ci"],
      ["testing-advanced-sharding", "tests-in-ci"],
      ["testing-advanced-flaky-order", "flaky-tests"],
      ["testing-advanced-retry", "flaky-tests"],
    ]),
  ],
};
