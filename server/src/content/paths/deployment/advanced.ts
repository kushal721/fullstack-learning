import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { monitoringModule } from "./monitoring.js";
import { rollbacksModule } from "./rollbacks.js";
import { scalingModule } from "./scaling.js";
import { zeroDowntimeModule } from "./zero-downtime.js";

// Advanced: steps 10–14. Monitoring, Rollbacks, Zero-downtime deploys, Scaling.
export const advanced: LevelPlan = {
  outcome:
    "Know when production is unhealthy, go back to a good release fast, deploy without downtime and grow with traffic.",
  steps: [
    monitoringModule,
    rollbacksModule,
    zeroDowntimeModule,
    scalingModule,
    levelCheck("advanced-check", "Advanced check", [
      ["deployment-advanced-outside-check", "monitoring"],
      ["deployment-advanced-error-release", "monitoring"],
      ["deployment-advanced-rollback-tag", "rollbacks"],
      ["deployment-advanced-feature-flag", "rollbacks"],
      ["deployment-advanced-readiness", "zero-downtime"],
      ["deployment-advanced-expand-contract", "zero-downtime"],
      ["deployment-advanced-stateless", "scaling"],
      ["deployment-advanced-pool-limit", "scaling"],
    ]),
  ],
};
