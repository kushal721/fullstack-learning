import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { buildingASliceModule } from "./building-a-slice.js";
import { designingAFeatureModule } from "./designing-a-feature.js";

// Advanced: steps 10–12. Designing your next feature, Building it through every layer.
export const advanced: LevelPlan = {
  outcome:
    "Plan a new feature across every layer and build it as one thin slice, from the table to the screen and out to production.",
  steps: [
    designingAFeatureModule,
    buildingASliceModule,
    levelCheck("advanced-check", "Advanced check", [
      ["connects-advanced-criteria", "designing-a-feature"],
      ["connects-advanced-pin-owner", "designing-a-feature"],
      ["connects-advanced-slice", "designing-a-feature"],
      ["connects-advanced-deploy-order", "building-a-slice"],
      ["connects-advanced-returning", "building-a-slice"],
      ["connects-advanced-done", "building-a-slice"],
    ]),
  ],
};
