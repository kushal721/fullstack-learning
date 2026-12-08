import {
  anatomy,
  code,
  diagram,
  explain,
  inTheNotesApp,
  keyPoints,
  mistake,
  moduleLesson,
  part,
  quickCheck,
  reference,
  trace,
  yourTurn,
} from "../blocks.js";

// Building images: a Dockerfile line by line, choosing a base image,
// layers and the build cache, what rebuilds step by step, .dockerignore,
// multi-stage builds, names and tags taken apart, registries, the Notes
// App's image, mistakes, practice and a recap.
export const imagesModule = moduleLesson(
  "images",
  "Building images",
  45,
  [
    "Read and write a Dockerfile for a Node API, instruction by instruction.",
    "Pick a small, pinned base image and order the steps so the build cache works.",
    "Keep node_modules, .env and tests out of the image with .dockerignore.",
    "Build a frontend with a multi-stage build so the final image holds only what runs.",
    "Tag images by commit and push them to a container registry.",
  ],

  part(
    "dockerfile",
    "A Dockerfile, line by line",
    explain(
      "A [[dockerfile|Dockerfile]] is the recipe for an image. Docker reads it top to bottom: start from an image, add files, run commands, say how to start. `docker build -t notes-api ./backend` runs it in the `backend` folder. Here is the Notes App's, without its health check.",
    ),
    code(
      "bash",
      "backend/Dockerfile",
      [
        "FROM node:22-alpine",
        "WORKDIR /app",
        "ENV NODE_ENV=production",
        "COPY package.json package-lock.json ./",
        "RUN npm ci --omit=dev",
        "COPY src ./src",
        "USER node",
        "EXPOSE 3000",
        'CMD ["node", "src/server.js"]',
      ],
      {
        1: "start from Node 22 on a tiny Linux",
        2: "the folder every later step works in",
        3: "the app runs in production mode",
        5: "install exactly the lockfile, no dev tools",
        7: "don't run as root",
        8: "documents the port; -p still publishes it",
        9: "runs when a container starts",
      },
    ),
    inTheNotesApp(
      "The real file, with comments and a `HEALTHCHECK` that calls `/api/health`.",
      { fileId: "backend/Dockerfile" },
    ),
  ),

  part(
    "base-image",
    "Choosing a base image",
    explain(
      "`FROM` names the [[base-image|base image]]: the operating system and Node your app sits on. Use an official image and pin the major version, so a rebuild next month gets the same Node. Smaller is better: less to download and fewer programs an attacker could use. Rebuild regularly so you get its security fixes.",
    ),
    reference("Node base images", [
      ["node:22", "Full Debian with build tools. About 1 GB.", "FROM node:22"],
      [
        "node:22-slim",
        "Debian without extras. About 200 MB.",
        "FROM node:22-slim",
      ],
      [
        "node:22-alpine",
        "Alpine Linux. About 150 MB. The Notes App uses it.",
        "FROM node:22-alpine",
      ],
      [
        "node:latest",
        "Whatever is newest today. Avoid: it changes under you.",
        "FROM node:latest",
      ],
    ]),
  ),

  part(
    "layers",
    "Layers and the build cache",
    explain(
      "Each instruction saves its result as a [[image-layer|layer]]. On the next build Docker reuses a layer if the instruction and the files it copies haven't changed. Once one step changes, every step after it runs again. So put what changes rarely first: copy the package files and run `npm ci`, and only then copy `src`, which changes all the time.",
    ),
    diagram([
      ["FROM", "cached"],
      ["COPY package files", "cached"],
      ["RUN npm ci", "cached"],
      ["COPY src", "rebuilt"],
    ]),
    keyPoints(
      "A code change reruns only COPY src and what follows.",
      "A new package reruns npm ci and everything after it.",
      "COPY . . before npm ci means reinstalling on every change.",
      "Cached builds take seconds instead of minutes.",
    ),
  ),

  part(
    "cache-trace",
    "What rebuilds, step by step",
    explain(
      "Here is the cache rule as code. `rebuilt(changedAt)` gets the index of the first step whose input changed, and lists every step that has to run again. First you edit `src/app.js`; then you add a package.",
    ),
    trace(
      "Which steps run again?",
      [
        'const steps = ["FROM", "COPY package*",',
        '  "RUN npm ci", "COPY src", "CMD"];',
        "function rebuilt(changedAt) {",
        "  const out = [];",
        "  for (let i = 0; i < steps.length; i++) {",
        "    if (i >= changedAt) out.push(steps[i]);",
        "  }",
        "  return out;",
        "}",
        "const a = rebuilt(3);",
        "const b = rebuilt(1);",
        "console.log(a.length, b.length);",
      ],
      [
        {
          line: 10,
          note: "You edited src/app.js, so step 3, COPY src, is the first one with a changed input.",
          vars: [
            [
              "steps",
              '["FROM", "COPY package*", "RUN npm ci", "COPY src", "CMD"]',
            ],
            ["rebuilt", "ƒ rebuilt(changedAt)"],
          ],
        },
        {
          line: 6,
          note: "i is 0: FROM comes before the change, so Docker reuses its layer.",
          vars: [
            ["changedAt", "3"],
            ["out", "[]"],
            ["i", "0"],
          ],
          stack: ["rebuilt"],
        },
        {
          line: 6,
          note: "i is 3: COPY src is at or after the change, so it runs again. So does CMD after it.",
          vars: [
            ["changedAt", "3"],
            ["out", "[]"],
            ["i", "3"],
          ],
          stack: ["rebuilt"],
        },
        {
          line: 8,
          note: "Only two cheap steps rebuild. npm ci is reused.",
          vars: [
            ["changedAt", "3"],
            ["out", '["COPY src", "CMD"]'],
          ],
          stack: ["rebuilt"],
        },
        {
          line: 11,
          note: "Now you add a package: package.json changed, which is step 1.",
          vars: [
            [
              "steps",
              '["FROM", "COPY package*", "RUN npm ci", "COPY src", "CMD"]',
            ],
            ["rebuilt", "ƒ rebuilt(changedAt)"],
            ["a", '["COPY src", "CMD"]'],
          ],
        },
        {
          line: 12,
          note: "Four steps rerun, including the slow npm ci. That's expected: the packages really changed.",
          vars: [
            [
              "steps",
              '["FROM", "COPY package*", "RUN npm ci", "COPY src", "CMD"]',
            ],
            ["rebuilt", "ƒ rebuilt(changedAt)"],
            ["a", '["COPY src", "CMD"]'],
            ["b", '["COPY package*", "RUN npm ci", "COPY src", "CMD"]'],
          ],
          output: "2 4",
        },
      ],
    ),
  ),

  part(
    "dockerignore",
    ".dockerignore",
    explain(
      "`docker build ./backend` first sends the whole folder to Docker: the build context. A [[dockerignore|.dockerignore]] file lists what to leave out. Your `node_modules` is big and built for your laptop (bcrypt is compiled for macOS, not Linux), `.env` holds your secrets, and tests aren't needed to run. Leave them all out; `npm ci` installs fresh packages inside the image.",
    ),
    code(
      "bash",
      "backend/.dockerignore",
      ["node_modules", ".env", "*.test.js"],
      {
        1: "installed inside the image instead",
        2: "secrets never end up in an image",
        3: "tests don't run in production",
      },
    ),
    inTheNotesApp("The Notes App's API leaves out exactly these three.", {
      fileId: "backend/.dockerignore",
    }),
  ),

  part(
    "multi-stage",
    "Multi-stage builds",
    explain(
      "The frontend needs Vite and its dev packages to build, but only the `dist` files to run. A [[multi-stage-build|multi-stage build]] has several `FROM`s. The first stage installs everything and builds; the last stage starts fresh and copies just the results. Everything else from the first stage is left behind, so the final image is small.",
    ),
    code(
      "bash",
      "frontend/Dockerfile (not in the Notes App)",
      [
        "FROM node:22-alpine AS build",
        "WORKDIR /app",
        "COPY package.json package-lock.json ./",
        "RUN npm ci",
        "COPY . .",
        "RUN npm run build",
        "",
        "FROM nginx:1.27-alpine",
        "COPY --from=build /app/dist \\",
        "  /usr/share/nginx/html",
      ],
      {
        4: "dev packages too: Vite is one",
        6: "vite build writes dist/",
        8: "a fresh, small web server image",
        9: "only the built files cross over",
      },
    ),
    anatomy(
      "The two stages taken apart",
      [
        "FROM node:22-alpine AS build",
        "FROM nginx:1.27-alpine",
        "COPY --from=build /app/dist \\",
        "  /usr/share/nginx/html",
      ],
      [
        [
          "AS build",
          "stage name",
          "Names the first stage so a later one can copy from it.",
        ],
        [
          "FROM nginx:1.27-alpine",
          "final stage",
          "The last FROM is the image you get. No Node, no node_modules.",
        ],
        [
          "--from=build",
          "from a stage",
          "Copy from the build stage, not from your folder.",
        ],
        ["/app/dist", "what", "The finished files from vite build."],
        [
          "/usr/share/nginx/html",
          "where",
          "The folder nginx serves by default.",
        ],
      ],
    ),
    keyPoints(
      "nginx here only serves files: /api still needs a decision.",
      "Either nginx also proxies /api, or the API serves dist itself.",
      "This site does the second: one Node process, three stages.",
    ),
  ),

  part(
    "tags",
    "Names and tags",
    explain(
      "An image's full name says where it lives and which version it is. The part after the colon is the [[image-tag|tag]]. Leave it out and you get `latest`, which is just a tag that moves to whatever was pushed last. For deploys, tag each image with the commit it was built from: then you always know what's running and can go back to an older one.",
    ),
    anatomy(
      "A full image name",
      ["ghcr.io/you/notes-api:sha-3f9a1c2"],
      [
        [
          "ghcr.io",
          "registry",
          "Which registry stores it. Docker Hub if left out.",
        ],
        ["you", "owner", "Your user or organisation on that registry."],
        [
          "notes-api",
          "repository",
          "The image's name: every version of the API.",
        ],
        [
          "sha-3f9a1c2",
          "tag",
          "This version: built from commit 3f9a1c2. Never moves.",
        ],
      ],
    ),
    quickCheck(
      "Production runs `notes-api:latest` and something breaks. Why is that tag a problem?",
      [
        "latest images are slower",
        "You can't tell which commit is running, or name the previous one",
        "Hosts can't pull latest",
      ],
      1,
      "latest moves with every push, so it names no particular build. A commit tag like sha-3f9a1c2 tells you exactly what runs and which image to go back to.",
    ),
  ),

  part(
    "registry",
    "Pushing to a registry",
    explain(
      "Your host can't see images on your laptop. A [[container-registry|container registry]] such as Docker Hub or GitHub Container Registry (`ghcr.io`) stores them: you push, the host pulls. Usually CI does the pushing. This site's release workflow builds an image after CI passes on `main` and pushes it to ghcr.io tagged `sha-<short commit>` and `latest`.",
    ),
    code(
      "bash",
      "Build, tag and push by hand",
      [
        "docker build -t notes-api ./backend",
        "docker tag notes-api \\",
        "  ghcr.io/you/notes-api:sha-3f9a1c2",
        "docker login ghcr.io",
        "docker push \\",
        "  ghcr.io/you/notes-api:sha-3f9a1c2",
      ],
      {
        2: "give the local image its full name",
        4: "a token with permission to write packages",
        5: "upload: only layers the registry lacks",
      },
    ),
  ),

  part(
    "notes-app",
    "The Notes App's image",
    explain(
      "The Notes App's `backend/Dockerfile` already follows the rules here: a pinned Alpine base, package files before `src`, `npm ci --omit=dev`, `USER node` and a [[health-check|health check]] that uses Node's own `fetch`, so the image needs no curl. Secrets aren't in it: `server.js` stops at once if `DATABASE_URL` or `JWT_SECRET` isn't passed in. There's no frontend image yet.",
    ),
    inTheNotesApp(
      "The `HEALTHCHECK` asks `/api/health` every 30 seconds; three failures mark the container unhealthy.",
      { fileId: "backend/Dockerfile" },
    ),
    inTheNotesApp(
      "Run the image without `-e DATABASE_URL` and this check stops it with a clear message.",
      { fileId: "backend/src/server.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Copying everything before npm ci",
      language: "bash",
      wrong: ["COPY . .", "RUN npm ci --omit=dev"],
      problem:
        "Every code change changes the COPY layer, so npm ci runs again on every build: minutes instead of seconds.",
      right: [
        "COPY package.json package-lock.json ./",
        "RUN npm ci --omit=dev",
        "COPY src ./src",
      ],
      why: "Package files change rarely, so the install layer stays cached while src changes.",
    }),
    mistake({
      title: "No .dockerignore",
      language: "bash",
      wrong: ["# backend/ has no .dockerignore", "COPY . ."],
      problem:
        "Your .env with JWT_SECRET is baked into the image, and anyone who can pull it can read it. macOS node_modules may break too.",
      right: ["# backend/.dockerignore", "node_modules", ".env"],
      why: "Secrets come in at run time with -e or the host's settings, never inside the image.",
    }),
    mistake({
      title: "Deploying latest",
      language: "bash",
      wrong: ["docker push ghcr.io/you/notes-api:latest"],
      problem:
        "Production and staging may run different builds under the same name, and there is no older tag to roll back to.",
      right: ["docker push ghcr.io/you/notes-api:sha-3f9a1c2"],
      why: "A tag tied to a commit never moves, so you know what runs and which image came before.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Split an image name",
      task: 'Write `parseImage(ref)`. Return `{ name, tag }`. The tag is after the last colon, but only if that colon comes after the last `/` (a colon before it is a registry port, as in `localhost:5000/api`). No tag means `"latest"`.',
      starter: [
        "function parseImage(ref) {",
        '  const [name, tag] = ref.split(":");',
        "  return { name, tag };",
        "}",
      ],
      tests: [
        [
          'parseImage("notes-api:1.4.0")',
          '{ name: "notes-api", tag: "1.4.0" }',
        ],
        ['parseImage("postgres")', '{ name: "postgres", tag: "latest" }'],
        [
          'parseImage("ghcr.io/you/api:sha-3f9a1c2")',
          '{ name: "ghcr.io/you/api", tag: "sha-3f9a1c2" }',
        ],
        [
          'parseImage("localhost:5000/api")',
          '{ name: "localhost:5000/api", tag: "latest" }',
        ],
      ],
      hint: 'Compare `ref.lastIndexOf(":")` with `ref.lastIndexOf("/")`. If the colon is later, `slice` around it.',
      solution: [
        "function parseImage(ref) {",
        '  const colon = ref.lastIndexOf(":");',
        '  if (colon > ref.lastIndexOf("/")) {',
        "    return {",
        "      name: ref.slice(0, colon),",
        "      tag: ref.slice(colon + 1),",
        "    };",
        "  }",
        '  return { name: ref, tag: "latest" };',
        "}",
      ],
    }),
    yourTurn({
      title: "How many layers are cached?",
      task: "Write `cached(steps, changed)`. Each step is the list of files it copies (`[]` for steps that copy nothing). `changed` lists files you edited. Return how many steps, from the top, Docker can reuse: everything before the first step that copies a changed file.",
      starter: [
        "function cached(steps, changed) {",
        "  return steps.length;",
        "}",
      ],
      tests: [
        [
          'cached([[], ["package.json"], [], ["src/app.js"]], ["src/app.js"])',
          "3",
        ],
        [
          'cached([[], ["package.json"], [], ["src/app.js"]], ["package.json"])',
          "1",
        ],
        [
          'cached([[], ["package.json"], [], ["src/app.js"]], ["README.md"])',
          "4",
        ],
        [
          'cached([[], ["package.json", "src/app.js"], []], ["src/app.js"])',
          "1",
        ],
      ],
      hint: "Use `findIndex` to find the first step where `files.some((f) => changed.includes(f))`. If there is none, every step is cached.",
      solution: [
        "function cached(steps, changed) {",
        "  const first = steps.findIndex((files) =>",
        "    files.some((f) => changed.includes(f)),",
        "  );",
        "  return first === -1 ? steps.length : first;",
        "}",
      ],
    }),
    yourTurn({
      title: "Is it ignored?",
      task: "Write `ignored(path, patterns)`, a tiny `.dockerignore`. A pattern starting with `*` matches any file name ending with the rest (`*.test.js`). Any other pattern matches that exact path, or anything inside it as a folder (`node_modules` matches `node_modules/pg/index.js`).",
      starter: [
        "function ignored(path, patterns) {",
        "  return patterns.includes(path);",
        "}",
      ],
      tests: [
        ['ignored(".env", ["node_modules", ".env", "*.test.js"])', "true"],
        [
          'ignored("node_modules/pg/index.js", ["node_modules", ".env", "*.test.js"])',
          "true",
        ],
        [
          'ignored("src/routes/notes.test.js", ["node_modules", ".env", "*.test.js"])',
          "true",
        ],
        [
          'ignored("src/app.js", ["node_modules", ".env", "*.test.js"])',
          "false",
        ],
        ['ignored(".env.example", ["node_modules", ".env"])', "false"],
      ],
      hint: 'For `*` patterns use `path.endsWith(p.slice(1))`. Otherwise check `path === p || path.startsWith(p + "/")`.',
      solution: [
        "function ignored(path, patterns) {",
        "  return patterns.some((p) =>",
        '    p.startsWith("*")',
        "      ? path.endsWith(p.slice(1))",
        '      : path === p || path.startsWith(p + "/"),',
        "  );",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Dockerfile cheat sheet", [
      [
        "FROM",
        "The base image. Small, official, pinned.",
        "FROM node:22-alpine",
      ],
      ["WORKDIR", "The folder later steps run in.", "WORKDIR /app"],
      [
        "COPY",
        "Add files. Package files first, src later.",
        "COPY package.json package-lock.json ./",
      ],
      ["RUN", "Run a command while building.", "RUN npm ci --omit=dev"],
      ["ENV", "A setting baked in. Never a secret.", "ENV NODE_ENV=production"],
      ["USER", "Run the app without root.", "USER node"],
      ["CMD", "How a container starts.", 'CMD ["node", "src/server.js"]'],
      [
        "Multi-stage",
        "Build in one stage, copy results to the next.",
        "COPY --from=build /app/dist ./dist",
      ],
      [
        ".dockerignore",
        "Keep files out of the build context.",
        "node_modules\n.env",
      ],
      [
        "Tag and push",
        "Name by commit, upload to a registry.",
        "docker push ghcr.io/you/api:sha-3f9a1c2",
      ],
    ]),
    quickCheck(
      "You only changed `src/routes/notes.js`. With the Notes App's Dockerfile, which steps run again?",
      [
        "All of them, starting from FROM",
        "COPY src ./src and the steps after it",
        "Only RUN npm ci",
      ],
      1,
      "Package files and npm ci come before COPY src, and their inputs didn't change, so those layers are reused. Only COPY src and what follows run again.",
    ),
  ),
);
