import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { assertionsModule } from "./assertions.js";
import { unitTestsModule } from "./unit-tests.js";
import { whatToTestModule } from "./what-to-test.js";
import { whyTestModule } from "./why-test.js";

// Basic: steps 1–5. Why test?, Your first unit tests, Assertions and matchers, What to test: edges and shapes.
export const basic: LevelPlan = {
  outcome:
    "Explain why tests pay off, write unit tests with Vitest, pick the right matcher and test the edges, not only the happy path.",
  steps: [
    whyTestModule,
    unitTestsModule,
    assertionsModule,
    whatToTestModule,
    levelCheck("basic-check", "Basic check", [
      ["testing-basic-regression", "why-test"],
      ["testing-basic-pyramid", "why-test"],
      ["testing-basic-no-expect", "unit-tests"],
      ["testing-basic-first-expect", "unit-tests"],
      ["testing-basic-tobe-object", "assertions"],
      ["testing-basic-rejects-await", "assertions"],
      ["testing-basic-boundary", "what-to-test"],
      ["testing-basic-bug-first", "what-to-test"],
    ]),
  ],
};
