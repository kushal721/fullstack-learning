import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { buildingForProductionModule } from "./building-for-production.js";
import { environmentSettingsModule } from "./environment-settings.js";
import { hostingAndDomainsModule } from "./hosting-and-domains.js";
import { whatProductionMeansModule } from "./what-production-means.js";

// Basic: steps 1–5. What “production” means, Building for production, Environment settings, Hosting and domains.
export const basic: LevelPlan = {
  outcome:
    "Explain what changes in production, build the front end for it, give each environment its own settings and put the app on a host with its own domain.",
  steps: [
    whatProductionMeansModule,
    buildingForProductionModule,
    environmentSettingsModule,
    hostingAndDomainsModule,
    levelCheck("basic-check", "Basic check", [
      ["deployment-basic-staging-db", "what-production-means"],
      ["deployment-basic-smoke-test", "what-production-means"],
      ["deployment-basic-cache-index", "building-for-production"],
      ["deployment-basic-source-map", "building-for-production"],
      ["deployment-basic-vite-rebuild", "environment-settings"],
      ["deployment-basic-missing-secret", "environment-settings"],
      ["deployment-basic-paas-for-api", "hosting-and-domains"],
      ["deployment-basic-cname", "hosting-and-domains"],
    ]),
  ],
};
