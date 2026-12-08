import type { Scene, TopicPath } from "@fsl/shared";
import { advanced } from "./advanced.js";
import { basic } from "./basic.js";
import { intermediate } from "./intermediate.js";

const shipScene: Scene = {
  id: "code-to-live",
  title: "Code → image → live site",
  actors: [
    { id: "github", label: "GitHub", sub: "main branch" },
    { id: "ci", label: "CI", sub: "Actions runner" },
    { id: "registry", label: "Registry", sub: "Images" },
    { id: "host", label: "The host", sub: "Runs containers" },
    { id: "users", label: "Users", sub: "Browsers" },
  ],
  steps: [
    {
      from: "github",
      to: "ci",
      message: "push to main",
      caption:
        "A pull request is merged. CI starts on a clean machine with the new code.",
      detail: "Nothing on your laptop is involved any more.",
    },
    {
      from: "ci",
      to: "ci",
      message: "npm ci, test, build",
      caption:
        "It installs exactly the locked packages, runs every test and builds. Any failure stops here.",
      detail: "A red pipeline never reaches users.",
    },
    {
      from: "ci",
      to: "registry",
      message: "push notes-api:sha-3f9a1c",
      caption:
        "It builds a Docker image from the Dockerfile and pushes it, tagged with the commit.",
      detail: "One image, built once, used everywhere.",
    },
    {
      from: "ci",
      to: "host",
      message: "deploy sha-3f9a1c",
      caption:
        "It tells the host which image to run. The host pulls it and starts a new container.",
      detail: "Settings like DATABASE_URL come from the host, not the image.",
    },
    {
      from: "host",
      to: "host",
      message: "GET /api/health",
      caption:
        "The host waits for the new container to answer its health check before sending it traffic.",
      detail: "Old container keeps serving until then.",
    },
    {
      from: "users",
      to: "host",
      message: "https://notes.example.com",
      caption:
        "Traffic moves to the new version, over HTTPS, at your own domain. Nobody noticed a gap.",
      detail: "The old image is kept, ready for a rollback.",
    },
  ],
};

// Deployment: every step is a module. Counts and numbering are in the level
// files.
export const deploymentPath: TopicPath = {
  topicId: "deployment",
  summary: {
    what: "Deployment is getting your app from your laptop onto computers on the internet, and keeping it running there.",
    does: "It turns the Notes App into a real site at its own address that anyone can use, and lets you ship changes safely.",
    how: "Build for production, package the app as an image, let CI test and ship every merge to a host, then watch it and roll back if something breaks.",
  },
  overviewSceneId: "code-to-live",
  scenes: [shipScene],
  levels: { basic, intermediate, advanced },
};
