import {
  analogy,
  anatomy,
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

// What “production” means: your laptop versus the internet, the pieces of
// the Notes App when it's live, what changes in production, NODE_ENV taken
// apart, development, staging and production, dev–prod parity, the road to
// going live, smoke tests step by step, the Notes App today, mistakes,
// practice and a recap.
export const whatProductionMeansModule = moduleLesson(
  "what-production-means",
  "What “production” means",
  40,
  [
    "Say what changes when the Notes App moves from your laptop to production.",
    "Name the live pieces: database, API, built front end, HTTPS and a domain.",
    "Explain why development, staging and production exist, and why they should stay alike.",
    "Read how NODE_ENV switches behaviour, such as the login cookie's secure flag.",
    "Run a smoke test after a deploy and say whether the release works.",
  ],

  part(
    "laptop-vs-live",
    "Your laptop versus the internet",
    explain(
      "So far the Notes App has only run on your laptop: `npm run dev` in two terminals, a local PostgreSQL, and `http://localhost`. Nobody else can reach it, and it stops when you close the lid. **Production** is the copy real users use: running all day on computers on the internet. [[deploying-a-full-stack-app|Deploying]] is getting it there, and keeping it healthy there.",
    ),
    analogy(
      "Cooking at home versus running a restaurant: same recipes, but now it must be ready on time, every day, for strangers, and a mistake reaches many plates.",
    ),
    keyPoints(
      "Development: your laptop, fast reloads, your test notes.",
      "Production: always on, real users, real notes.",
      "Deploying: putting a new version into production.",
      "A broken deploy affects everyone, so it needs care.",
    ),
  ),

  part(
    "pieces",
    "The pieces of a live app",
    explain(
      "Live, the Notes App is the same three pieces as on your laptop, each running somewhere on the internet: PostgreSQL with the users and notes, the Express API, and the React front end as finished files. A domain like `notes.example.com` and HTTPS sit in front, so a browser can find it and talk to it safely.",
    ),
    diagram([
      ["Browser", "notes.example.com"],
      ["Front end", "built files"],
      ["API", "Express, /api"],
      ["PostgreSQL", "users, notes"],
    ]),
    keyPoints(
      "The database must exist before the API can start.",
      "The API needs its settings: DATABASE_URL, JWT_SECRET.",
      "The front end is built once, then just files.",
      "Browsers must reach /api from the same site.",
    ),
  ),

  part(
    "what-changes",
    "What changes in production",
    explain(
      "The code stays the same. What changes is everything around it: how the front end is served, where settings come from, which database it talks to, and who is watching. Each row below is a later step of this path.",
    ),
    reference("Development versus production", [
      [
        "Front end",
        "Vite dev server, rebuilt on every save.",
        "npm run build, then serve dist/",
      ],
      [
        "/api",
        "Vite's dev proxy forwards it to port 3000.",
        "The server or host must route it",
      ],
      ["Settings", "A .env file on your laptop.", "The host's settings page"],
      ["Database", "Local PostgreSQL, test notes.", "A hosted one, real notes"],
      ["Address", "http://localhost:5173", "https://notes.example.com"],
      ["NODE_ENV", "Unset or development.", "NODE_ENV=production"],
      ["Mistakes", "You see the error at once.", "Users see it first"],
    ]),
  ),

  part(
    "node-env",
    "NODE_ENV taken apart",
    explain(
      "Many tools look at one [[environment-variables|environment variable]], `NODE_ENV`, to know where they run. Express hides error details when it is `production`. The Notes App uses it for the login cookie: browsers only send a `secure` cookie over HTTPS, so it is turned on in production and off on your `http://localhost`.",
    ),
    anatomy(
      "The login cookie's secure flag",
      ["secure:", "  process.env.NODE_ENV", '  === "production",'],
      [
        [
          "secure:",
          "the option",
          "When true, the browser only sends the cookie over HTTPS.",
        ],
        [
          "process.env.NODE_ENV",
          "where it runs",
          "Read from the environment, not the code, so one copy of the code works in both places.",
        ],
        [
          '=== "production"',
          "the switch",
          "true on the live site, false on localhost, where HTTPS isn't used.",
        ],
      ],
    ),
    inTheNotesApp(
      "The cookie options set `secure` from `NODE_ENV`, with a comment saying why.",
      { fileId: "backend/src/controllers/authController.js" },
    ),
  ),

  part(
    "environments",
    "Development, staging and production",
    explain(
      "Most teams run the app in three places. **Development** is your laptop. **Production** is the real one. In between, a [[staging-environment|staging]] copy runs the exact release you're about to ship, with its own database full of test notes. You try the release there first; if it breaks, no real user noticed.",
    ),
    diagram([
      ["Development", "your laptop"],
      ["Staging", "test notes"],
      ["Production", "real users"],
    ]),
    keyPoints(
      "Same code and build in all three; only settings differ.",
      "Staging has its own database, never production's.",
      "A release moves forward only after it works on staging.",
      "Small projects may skip staging, but not testing.",
    ),
    quickCheck(
      "You want to try a new release with test data before real users get it. Where do you deploy it first?",
      ["Production, late at night", "Staging", "Your laptop's dev server"],
      1,
      "Staging is a copy of production with test data. The release runs there exactly as it will live, so problems show up before any real user meets them.",
    ),
  ),

  part(
    "parity",
    "Keep the places alike",
    explain(
      "“It works on my machine” almost always means the machines differ. [[dev-prod-parity|Dev–prod parity]] means keeping them alike: the same Node version, the same database, the same build steps. Every difference is a place for a bug that only appears live, where it's hardest to debug.",
    ),
    reference("Differences that cause “only in production” bugs", [
      ["Node version", "22 locally, 20 on the host.", "Pin it: node:22-alpine"],
      ["Database", "SQLite locally, PostgreSQL live.", "PostgreSQL everywhere"],
      ["Build", "Dev server locally, built files live.", "Try npm run build"],
      [
        "Packages",
        "npm install picks newer versions.",
        "npm ci from the lockfile",
      ],
      [
        "Settings",
        "A variable only in your .env.",
        "Keep .env.example complete",
      ],
    ]),
  ),

  part(
    "road",
    "The road to going live",
    explain(
      "Getting a full-stack app live the first time follows the same order every time. Each piece depends on the one before: the API can't start without its database, and the front end needs to know where the API is. The next steps of this path cover them one by one.",
    ),
    keyPoints(
      "1. Create the database and run schema.sql.",
      "2. Start the API with its settings; check /api/health.",
      "3. Build the front end and serve it with /api routed.",
      "4. Add a domain and HTTPS, then smoke test.",
      "Afterwards: pull request, CI, merge, automatic deploy.",
    ),
  ),

  part(
    "smoke",
    "A smoke test, step by step",
    explain(
      "Straight after every deploy, run a [[smoke-test|smoke test]]: a minute of checking that the most important things work. Open the site, check `/api/health`, log in, create a note. The name comes from electronics: switch it on and see if smoke comes out. Here it is as code: a list of checks and which ones failed.",
    ),
    trace(
      "Did the release survive?",
      [
        "const results = [",
        '  { name: "health", ok: true },',
        '  { name: "login", ok: true },',
        '  { name: "new note", ok: false },',
        "];",
        "const failed = [];",
        "for (const check of results) {",
        "  if (!check.ok) {",
        "    failed.push(check.name);",
        "  }",
        "}",
        "console.log(failed.length === 0",
        '  ? "release OK"',
        '  : "broken: " + failed);',
      ],
      [
        {
          line: 6,
          note: "Three checks ran against the live site. Nothing has failed yet.",
          vars: [
            ["results", "[{…}, {…}, {…}]"],
            ["failed", "[]"],
          ],
        },
        {
          line: 8,
          note: "health is ok: the API is up and answering.",
          vars: [
            ["results", "[{…}, {…}, {…}]"],
            ["failed", "[]"],
            ["check", '{ name: "health", ok: true }'],
          ],
        },
        {
          line: 8,
          note: "login is ok too: the database and JWT_SECRET work.",
          vars: [
            ["results", "[{…}, {…}, {…}]"],
            ["failed", "[]"],
            ["check", '{ name: "login", ok: true }'],
          ],
        },
        {
          line: 9,
          note: "Creating a note failed, maybe the notes table is missing. It goes on the list.",
          vars: [
            ["results", "[{…}, {…}, {…}]"],
            ["failed", "[]"],
            ["check", '{ name: "new note", ok: false }'],
          ],
        },
        {
          line: 12,
          note: "A healthy API isn't enough: the release is broken for anyone writing notes.",
          vars: [
            ["results", "[{…}, {…}, {…}]"],
            ["failed", '["new note"]'],
          ],
          output: "broken: new note",
        },
      ],
    ),
  ),

  part(
    "notes-app",
    "The Notes App today",
    explain(
      "The Notes App is partly ready. Its API refuses to start without `DATABASE_URL` and `JWT_SECRET`, has `/api/health` for checks, and has a Dockerfile. But it has no deploy setup for any host, and in production nothing serves the built front end or routes `/api` yet: the proxy in `vite.config.js` only exists in development. Deciding that is part of deploying it.",
    ),
    inTheNotesApp(
      "The `proxy` under `server` only runs with `npm run dev`. A production build has no proxy at all.",
      { fileId: "frontend/vite.config.js" },
    ),
    inTheNotesApp(
      '`GET /api/health` answers `{ status: "ok" }`: the first thing a smoke test or host checks.',
      { fileId: "backend/src/app.js" },
    ),
    inTheNotesApp(
      "The API stops at once if a required setting is missing, instead of failing on a user's request.",
      { fileId: "backend/src/server.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Running the dev server in production",
      language: "bash",
      wrong: ["npm run dev"],
      problem:
        "The dev server is slow, sends unminified code, reloads on file changes and isn't built to face the internet.",
      right: ["npm run build", "# then serve the files in dist/"],
      why: "Production serves a finished build: small, fast files that never change while the app runs.",
    }),
    mistake({
      title: "Staging that shares production's database",
      language: "bash",
      wrong: ["# staging", "DATABASE_URL=postgres://…/notes_prod"],
      problem:
        "Trying a release on staging edits or deletes real users' notes, so it isn't a safe place to test at all.",
      right: ["# staging", "DATABASE_URL=postgres://…/notes_staging"],
      why: "Each environment gets its own database. Staging holds test notes that are fine to break.",
    }),
    mistake({
      title: "Deploying without checking",
      language: "bash",
      wrong: ["# deploy finished, close the laptop"],
      problem:
        "A missing table or setting breaks note saving, and the first you hear of it is from an annoyed user.",
      right: [
        "# deploy finished",
        "curl https://notes.example.com/api/health",
        "# then log in and create a note",
      ],
      why: "A one-minute smoke test catches a broken release while you can still fix it quickly.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Run a smoke test",
      task: "Write `async smokeTest(getStatus, paths)`. `getStatus(path)` returns a promise of an HTTP status code. Check every path and return the paths that didn't answer 200, in order. An empty array means the release passed.",
      starter: [
        "async function smokeTest(getStatus, paths) {",
        "  return [];",
        "}",
      ],
      tests: [
        ['smokeTest(async (p) => 200, ["/", "/api/health"])', "[]"],
        [
          'smokeTest(async (p) => (p === "/" ? 200 : 502), ["/", "/api/health"])',
          '["/api/health"]',
        ],
        [
          'smokeTest(async (p) => 500, ["/", "/api/notes"])',
          '["/", "/api/notes"]',
        ],
      ],
      hint: "Loop over `paths` with `for...of`, `await getStatus(path)`, and push the path when the status isn't 200.",
      solution: [
        "async function smokeTest(getStatus, paths) {",
        "  const failed = [];",
        "  for (const path of paths) {",
        "    const status = await getStatus(path);",
        "    if (status !== 200) failed.push(path);",
        "  }",
        "  return failed;",
        "}",
      ],
    }),
    yourTurn({
      title: "Spot the parity gaps",
      task: 'Write `parityGaps(dev, prod)`. Both objects describe a setup, like `{ node: "22", db: "postgres" }`. Return the keys whose values differ, including keys only one side has, sorted alphabetically.',
      starter: [
        "function parityGaps(dev, prod) {",
        "  return Object.keys(dev).filter(",
        "    (key) => dev[key] !== prod[key],",
        "  );",
        "}",
      ],
      tests: [
        [
          'parityGaps({ node: "22", db: "sqlite" }, { node: "22", db: "postgres" })',
          '["db"]',
        ],
        ['parityGaps({ node: "22" }, { node: "22" })', "[]"],
        [
          'parityGaps({ node: "20" }, { node: "22", cache: "redis" })',
          '["cache", "node"]',
        ],
      ],
      hint: "Collect the keys of both objects in a `Set`, keep those where `dev[key] !== prod[key]`, then `.sort()`.",
      solution: [
        "function parityGaps(dev, prod) {",
        "  const keys = new Set([",
        "    ...Object.keys(dev),",
        "    ...Object.keys(prod),",
        "  ]);",
        "  return [...keys]",
        "    .filter((key) => dev[key] !== prod[key])",
        "    .sort();",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Production cheat sheet", [
      [
        "Production",
        "The copy real users use, always on.",
        "https://notes.example.com",
      ],
      [
        "Deploying",
        "Putting a new version into production.",
        "database, API, front end, HTTPS",
      ],
      [
        "Staging",
        "A copy of production with test data.",
        "DATABASE_URL=…/notes_staging",
      ],
      [
        "Dev–prod parity",
        "Keep every environment alike.",
        "Same Node, database and build",
      ],
      [
        "NODE_ENV",
        "Tells code and tools where they run.",
        "NODE_ENV=production",
      ],
      [
        "Smoke test",
        "Check the key paths right after a deploy.",
        "curl …/api/health, log in, add a note",
      ],
      ["No dev server", "Production serves a finished build.", "npm run build"],
    ]),
    quickCheck(
      'A deploy finished and `/api/health` answers `{ status: "ok" }`, but saving a note fails. What does that tell you?',
      [
        "The release works",
        "The release is broken: health alone isn't enough",
        "The front end needs a rebuild",
      ],
      1,
      "A health check only proves the API is running. A smoke test also tries the things users do, like logging in and creating a note, and here that fails.",
    ),
  ),
);
