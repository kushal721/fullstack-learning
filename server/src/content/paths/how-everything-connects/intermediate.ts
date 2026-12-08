import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { findingTheLayerModule } from "./finding-the-layer.js";
import { fixingAndProvingModule } from "./fixing-and-proving.js";
import { tracingARequestModule } from "./tracing-a-request.js";

// Intermediate: steps 6–9. Which layer is it?, Tracing a request, Fixing it and proving it.
export const intermediate: LevelPlan = {
  outcome:
    "Trace a bug from its symptom to the layer that causes it, fix it there and add a test so it never returns.",
  steps: [
    findingTheLayerModule,
    tracingARequestModule,
    fixingAndProvingModule,
    levelCheck("intermediate-check", "Intermediate check", [
      ["connects-intermediate-look-first", "finding-the-layer"],
      ["connects-intermediate-who-wrote-it", "finding-the-layer"],
      ["connects-intermediate-stored-not-sent", "tracing-a-request"],
      ["connects-intermediate-500-details", "tracing-a-request"],
      ["connects-intermediate-red-first", "fixing-and-proving"],
      ["connects-intermediate-lowest-test", "fixing-and-proving"],
    ]),
  ],
};
