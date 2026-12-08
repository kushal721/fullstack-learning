import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { ciCdModule } from "./ci-cd.js";
import { containersModule } from "./containers.js";
import { imagesModule } from "./images.js";

// Intermediate: steps 6–9. Containers, Building images, CI/CD: from merge to live.
export const intermediate: LevelPlan = {
  outcome:
    "Run the Notes App in containers, write small, cache-friendly images and let a pipeline test, build and deploy every merge.",
  steps: [
    containersModule,
    imagesModule,
    ciCdModule,
    levelCheck("intermediate-check", "Intermediate check", [
      ["deployment-intermediate-localhost-in-container", "containers"],
      ["deployment-intermediate-port-mapping", "containers"],
      ["deployment-intermediate-layer-cache", "images"],
      ["deployment-intermediate-commit-tag", "images"],
      ["deployment-intermediate-build-once", "ci-cd"],
      ["deployment-intermediate-deploy-hook", "ci-cd"],
    ]),
  ],
};
