import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { browserTestsModule } from "./browser-tests.js";
import { mocksModule } from "./mocks.js";
import { testingTheApiModule } from "./testing-the-api.js";

// Intermediate: steps 6–9. Testing the API, Mocks, stubs and spies, Browser tests.
export const intermediate: LevelPlan = {
  outcome:
    "Test the API through real requests and a test database, replace slow or unpredictable parts with mocks, and drive the app in a real browser.",
  steps: [
    testingTheApiModule,
    mocksModule,
    browserTestsModule,
    levelCheck("intermediate-check", "Intermediate check", [
      ["testing-intermediate-reset-each-test", "testing-the-api"],
      ["testing-intermediate-pool-end", "testing-the-api"],
      ["testing-intermediate-stub-or-spy", "mocks"],
      ["testing-intermediate-fake-timers", "mocks"],
      ["testing-intermediate-no-sleep", "browser-tests"],
      ["testing-intermediate-locator", "browser-tests"],
    ]),
  ],
};
