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

// Environment settings: one app in several places, config lives in the
// environment, the Notes App's settings, what NODE_ENV switches, setting
// values on the host, build-time vs runtime settings, where the front end
// finds the API, checking settings at startup step by step, mistakes,
// practice and a recap.
export const environmentSettingsModule = moduleLesson(
  "environment-settings",
  "Environment settings",
  40,
  [
    "Name the places an app runs, and which settings change between them.",
    "Keep config in the environment, as the twelve-factor app says, so one build runs anywhere.",
    "Tell build-time settings (VITE_) from runtime settings (process.env), and which need a rebuild.",
    "Check every setting at startup, and refuse to start with a clear message.",
    "Put production's values in the host's settings, never in git.",
  ],

  part(
    "environments",
    "One app, several places",
    explain(
      "Your code runs in more than one place: your laptop while you build, the test runner, often a [[staging-environment|staging]] copy, and production, where real users are. The code is the same everywhere. What changes is a handful of values: which database, which port, which secret. Giving each place its own values is [[environment-config|configuration per environment]].",
    ),
    reference("The Notes App's settings, per place", [
      [
        "DATABASE_URL",
        "Which database to use.",
        "laptop: localhost:5432/notes\nproduction: the host's database",
      ],
      [
        "JWT_SECRET",
        "Signs login tokens. Different in every place.",
        "laptop: change-me-…\nproduction: 64 random hex chars",
      ],
      [
        "PORT",
        "Which port to listen on.",
        "laptop: 3000\nproduction: set by the host",
      ],
      [
        "NODE_ENV",
        "Which kind of place this is.",
        "development, test or production",
      ],
    ]),
  ),

  part(
    "twelve-factor",
    "Config lives in the environment",
    explain(
      "The [[twelve-factor-app|twelve-factor app]] is a well-known checklist for apps that deploy well. Its rule for settings: read them from [[environment-variables|environment variables]], never from the code. Then you build once and run that same build anywhere, just started with different values. A good test: could you make the repo public right now without leaking a single password?",
    ),
    keyPoints(
      "Same code, same build, different settings in each place.",
      "Settings come from environment variables, not from if-statements.",
      "No passwords or keys in git, not even in a config file.",
      "Adding a new place (staging) needs settings, not code changes.",
    ),
    quickCheck(
      "Which way of choosing the database follows the twelve-factor rule?",
      [
        'if (onServer) url = "postgres://prod…"',
        "const url = process.env.DATABASE_URL",
        "A config.prod.js file committed to git",
      ],
      1,
      "Reading DATABASE_URL from the environment keeps the address out of the code. The other two put production's address (and its password) in git, and need a code change for each new place.",
    ),
  ),

  part(
    "notes-app",
    "The Notes App's settings",
    explain(
      "The Notes API reads four settings. `.env.example` lists their names with harmless values; on your laptop you copy it to `.env`. In production there is no `.env` file: the host passes the real values in. `server.js` already does the most important thing, a [[config-validation|config check at startup]]: no database address or secret, no server.",
    ),
    code(
      "bash",
      "backend/.env.example: the names, safe values",
      [
        "PORT=3000",
        "DATABASE_URL=postgres://postgres:dev@…",
        "JWT_SECRET=change-me-to-a-long-…",
        "NODE_ENV=development",
      ],
      {
        2: "a local database, never production's",
        3: "an example: never use it for real",
        4: "production sets this to production",
      },
    ),
    inTheNotesApp(
      "server.js stops with “Missing environment variables” if DATABASE_URL or JWT_SECRET is unset, before it opens a port.",
      { fileId: "backend/src/server.js" },
    ),
  ),

  part(
    "node-env",
    "What NODE_ENV switches",
    explain(
      "`NODE_ENV` says what kind of place this is. Tools read it: Express hides error details and caches more when it's `production`, and `npm ci --omit=dev` skips test tools. The Notes App reads it once: the login cookie is `secure`, sent only over HTTPS, in production. On your laptop it's off, because localhost is plain HTTP.",
    ),
    code(
      "js",
      "authController.js: one setting, two behaviours",
      [
        "const cookieOptions = {",
        "  httpOnly: true,",
        '  sameSite: "lax",',
        "  secure:",
        '    process.env.NODE_ENV === "production",',
        "};",
      ],
      {
        5: "true only in production: HTTPS only",
      },
    ),
    inTheNotesApp(
      "The Notes App's Dockerfile sets NODE_ENV=production, so the image always runs in production mode.",
      { fileId: "backend/Dockerfile" },
    ),
  ),

  part(
    "host-settings",
    "Setting values on the host",
    explain(
      "A host has a settings page (or command) for environment variables. You type each name and value once; the host stores them, often encrypted, and passes them to your app every time it starts. Many hosts also set `PORT` themselves and expect you to listen on it, which the Notes App already does. Changing a value usually restarts the app.",
    ),
    diagram([
      ["Laptop", ".env file, ignored by git"],
      ["Host's settings", "typed in once, kept secret"],
      ["process.env", "same code reads both"],
    ]),
    code(
      "bash",
      "Production's values, as the host stores them",
      [
        "NODE_ENV=production",
        "DATABASE_URL=postgres://…@db.host/notes",
        "JWT_SECRET=••••••••  # marked secret",
        "# PORT: set by the host",
      ],
      {
        2: "the managed database's address",
        3: "made with: openssl rand -hex 32",
        4: "server.js reads it; 3000 if unset",
      },
    ),
  ),

  part(
    "build-time",
    "Build-time vs runtime settings",
    explain(
      "Server settings are read at runtime: change one, restart, done. The browser has no environment, so front-end settings are [[build-time-config|build-time config]]: Vite copies every `VITE_` variable into the built JavaScript. Changing one means building again. And everything in the bundle is a public build variable: fine for an address, never for a key.",
    ),
    anatomy(
      "A front-end setting, baked in by vite build",
      [
        "const base =",
        '  import.meta.env.VITE_API_URL ?? "";',
        "fetch(`${base}/api/notes`);",
      ],
      [
        [
          "import.meta.env",
          "Vite's settings",
          "Replaced with real text during the build. Not read in the browser at all.",
        ],
        [
          "VITE_API_URL",
          "public name",
          "Only names starting with VITE_ are copied in, so server secrets stay out.",
        ],
        [
          '?? ""',
          "the default",
          "Unset: an empty base, so requests go to /api on the same site.",
        ],
        [
          "`${base}/api/notes`",
          "the address used",
          "Fixed in the bundle. A new API address needs a new build.",
        ],
      ],
    ),
    quickCheck(
      "You change VITE_API_URL on the host and restart. The site still calls the old address. Why?",
      [
        "The host didn't save the setting",
        "It was baked in at build time: build again",
        "Browsers ignore VITE_ variables",
      ],
      1,
      "VITE_ values are copied into the JavaScript when vite build runs. Restarting serves the same built files, so you need a new build with the new value.",
    ),
  ),

  part(
    "finding-the-api",
    "Where the front end finds the API",
    explain(
      "The Notes App's front end reads no settings at all: it calls `/api/notes`, a path on the same site. In development Vite's proxy forwards `/api` to port 3000. That proxy doesn't exist in production, and nothing in the Notes App takes its place yet. Serving the built front end and the API from one address keeps `/api` working with no setting; the next step shows how.",
    ),
    inTheNotesApp(
      "vite.config.js forwards /api to localhost:3000, but only for the dev server. vite build ignores it.",
      { fileId: "frontend/vite.config.js" },
    ),
    keyPoints(
      "Same address for both: /api just works, no setting needed.",
      "Different addresses: VITE_API_URL at build time, plus CORS.",
      "A relative path keeps the build the same for every place.",
    ),
  ),

  part(
    "checking",
    "Checking settings, step by step",
    explain(
      "A missing setting found at startup is a clear message in the host's logs. Found later, it's a confusing error on a real user's first request. So check everything when the app starts: required names present, numbers really numbers. Here is a slightly stricter check than `server.js`, run on a production start where `DATABASE_URL` was forgotten and `PORT` has a typo.",
    ),
    trace(
      "Which settings are wrong?",
      [
        "const required = [",
        '  "DATABASE_URL", "JWT_SECRET"];',
        "function checkConfig(env) {",
        "  const problems = [];",
        "  for (const name of required) {",
        "    if (!env[name]) problems.push(name);",
        "  }",
        "  const port = Number(env.PORT ?? 3000);",
        "  if (!Number.isInteger(port)) {",
        '    problems.push("PORT");',
        "  }",
        "  return problems;",
        "}",
        "const result = checkConfig({",
        '  JWT_SECRET: "f3a9…", PORT: "30OO" });',
      ],
      [
        {
          line: 14,
          note: "Check the settings the host passed in: no DATABASE_URL, and PORT typed with letter Os.",
          vars: [["required", '["DATABASE_URL", "JWT_SECRET"]']],
        },
        {
          line: 4,
          note: "Problems will be collected here, so every one is reported at once.",
          vars: [
            ["env", '{ JWT_SECRET: "f3a9…", PORT: "30OO" }'],
            ["problems", "[]"],
          ],
          stack: ["checkConfig"],
        },
        {
          line: 6,
          note: "env.DATABASE_URL is undefined, so its name goes on the list.",
          vars: [
            ["env", '{ JWT_SECRET: "f3a9…", PORT: "30OO" }'],
            ["problems", '["DATABASE_URL"]'],
            ["name", '"DATABASE_URL"'],
          ],
          stack: ["checkConfig"],
        },
        {
          line: 6,
          note: "JWT_SECRET is there. Nothing to add.",
          vars: [
            ["env", '{ JWT_SECRET: "f3a9…", PORT: "30OO" }'],
            ["problems", '["DATABASE_URL"]'],
            ["name", '"JWT_SECRET"'],
          ],
          stack: ["checkConfig"],
        },
        {
          line: 8,
          note: 'Every env value is a string. Number("30OO") is NaN, not a port.',
          vars: [
            ["env", '{ JWT_SECRET: "f3a9…", PORT: "30OO" }'],
            ["problems", '["DATABASE_URL"]'],
            ["port", "NaN"],
          ],
          stack: ["checkConfig"],
        },
        {
          line: 10,
          note: "NaN isn't an integer, so PORT is a problem too.",
          vars: [
            ["env", '{ JWT_SECRET: "f3a9…", PORT: "30OO" }'],
            ["problems", '["DATABASE_URL", "PORT"]'],
            ["port", "NaN"],
          ],
          stack: ["checkConfig"],
        },
        {
          line: 14,
          note: "Both problems at once. The app should print them and exit(1), before opening a port.",
          vars: [
            ["required", '["DATABASE_URL", "JWT_SECRET"]'],
            ["result", '["DATABASE_URL", "PORT"]'],
          ],
        },
      ],
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "A localhost fallback for the database",
      wrong: [
        "const url = process.env.DATABASE_URL",
        '  ?? "postgres://localhost/notes";',
      ],
      problem:
        "If production forgets the setting, the app starts anyway and fails on every request with a confusing connection error.",
      right: [
        "const url = process.env.DATABASE_URL;",
        "if (!url) {",
        '  throw new Error("DATABASE_URL missing");',
        "}",
      ],
      why: "Defaults are fine for harmless settings like PORT. Required ones should stop the app at startup.",
    }),
    mistake({
      title: "Forgetting NODE_ENV in production",
      language: "bash",
      wrong: ["DATABASE_URL=postgres://…", "JWT_SECRET=••••"],
      problem:
        "Without NODE_ENV=production, the Notes App sends its login cookie without secure, so it could travel over plain HTTP.",
      right: [
        "NODE_ENV=production",
        "DATABASE_URL=postgres://…",
        "JWT_SECRET=••••",
      ],
      why: "Set NODE_ENV=production on the host (the Dockerfile already does). Code and tools switch on it.",
    }),
    mistake({
      title: "Changing a VITE_ value without rebuilding",
      language: "bash",
      wrong: ["# change VITE_API_URL on the host", "# restart the app"],
      problem:
        "The old address is baked into the built JavaScript, so nothing changes.",
      right: [
        "VITE_API_URL=https://api.notes.app \\",
        "  npm run build",
        "# then deploy the new dist/",
      ],
      why: "Build-time settings live in the files. Only a new build picks up a new value.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Read a .env file",
      task: "Write `parseEnv(text)`. Return an object with one key per `NAME=value` line. Skip empty lines and lines starting with `#`. Split on the first `=` only, because values (like URLs) can contain `=`.",
      starter: [
        "function parseEnv(text) {",
        "  const env = {};",
        '  for (const line of text.split("\\n")) {',
        '    const [name, value] = line.split("=");',
        "    env[name] = value;",
        "  }",
        "  return env;",
        "}",
      ],
      tests: [
        [
          'parseEnv("PORT=3000\\nNODE_ENV=test")',
          '{ PORT: "3000", NODE_ENV: "test" }',
        ],
        ['parseEnv("# the port\\n\\nPORT=3000")', '{ PORT: "3000" }'],
        [
          'parseEnv("DATABASE_URL=postgres://db/notes?ssl=true")',
          '{ DATABASE_URL: "postgres://db/notes?ssl=true" }',
        ],
      ],
      hint: 'Use `line.indexOf("=")`, then `slice` before and after it. `continue` on blank lines and `startsWith("#")`.',
      solution: [
        "function parseEnv(text) {",
        "  const env = {};",
        '  for (const line of text.split("\\n")) {',
        '    if (!line || line.startsWith("#")) continue;',
        '    const i = line.indexOf("=");',
        "    env[line.slice(0, i)] = line.slice(i + 1);",
        "  }",
        "  return env;",
        "}",
      ],
    }),
    yourTurn({
      title: "Check settings at startup",
      task: 'Write `checkConfig(env)`. Return a list of problems, in this order: each missing name of `DATABASE_URL` and `JWT_SECRET`, then `"PORT"` if `env.PORT` is set but isn\'t a whole number, then `"NODE_ENV"` if it is set to anything other than `development`, `test` or `production`.',
      starter: [
        "function checkConfig(env) {",
        '  return ["DATABASE_URL", "JWT_SECRET"]',
        "    .filter((name) => !env[name]);",
        "}",
      ],
      tests: [
        ['checkConfig({ DATABASE_URL: "x", JWT_SECRET: "y" })', "[]"],
        [
          'checkConfig({ JWT_SECRET: "y", PORT: "30OO" })',
          '["DATABASE_URL", "PORT"]',
        ],
        [
          'checkConfig({ DATABASE_URL: "x", JWT_SECRET: "y", NODE_ENV: "prod" })',
          '["NODE_ENV"]',
        ],
        [
          'checkConfig({ DATABASE_URL: "x", JWT_SECRET: "y", PORT: "8080", NODE_ENV: "production" })',
          "[]",
        ],
      ],
      hint: "Start from the filter, then push more. `Number.isInteger(Number(env.PORT))` checks the port; an array of the three names and `includes` checks NODE_ENV.",
      solution: [
        'const envs = ["development", "test", "production"];',
        "function checkConfig(env) {",
        '  const problems = ["DATABASE_URL", "JWT_SECRET"]',
        "    .filter((name) => !env[name]);",
        "  if (env.PORT && !Number.isInteger(Number(env.PORT))) {",
        '    problems.push("PORT");',
        "  }",
        "  if (env.NODE_ENV && !envs.includes(env.NODE_ENV)) {",
        '    problems.push("NODE_ENV");',
        "  }",
        "  return problems;",
        "}",
      ],
    }),
    yourTurn({
      title: "Settings for this place",
      task: 'Write `configFor(env)`. Return `{ port, secureCookie, logLevel }`: `port` is `Number(env.PORT)`, or `3000` if unset; `secureCookie` is true only when `NODE_ENV` is `"production"`; `logLevel` is `"info"` in production and `"debug"` everywhere else.',
      starter: [
        "function configFor(env) {",
        "  return {",
        "    port: Number(env.PORT),",
        "    secureCookie: true,",
        '    logLevel: "info",',
        "  };",
        "}",
      ],
      tests: [
        [
          'configFor({ NODE_ENV: "production", PORT: "10000" })',
          '{ port: 10000, secureCookie: true, logLevel: "info" }',
        ],
        [
          'configFor({ NODE_ENV: "development" })',
          '{ port: 3000, secureCookie: false, logLevel: "debug" }',
        ],
        [
          "configFor({})",
          '{ port: 3000, secureCookie: false, logLevel: "debug" }',
        ],
      ],
      hint: 'Work out `const prod = env.NODE_ENV === "production"` first, and use `env.PORT ?? 3000` before `Number`.',
      solution: [
        "function configFor(env) {",
        '  const prod = env.NODE_ENV === "production";',
        "  return {",
        "    port: Number(env.PORT ?? 3000),",
        "    secureCookie: prod,",
        '    logLevel: prod ? "info" : "debug",',
        "  };",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Environment settings cheat sheet", [
      [
        "Config per environment",
        "Same code everywhere, different values per place.",
        "laptop, test, staging, production",
      ],
      [
        "Twelve-factor config",
        "Settings come from environment variables, not code.",
        "process.env.DATABASE_URL",
      ],
      [
        ".env / .env.example",
        "Local values ignored by git; names committed.",
        "cp .env.example .env",
      ],
      [
        "Host settings",
        "Production's values, typed into the host.",
        "NODE_ENV=production",
      ],
      [
        "NODE_ENV",
        "Says what kind of place this is.",
        "secure cookie only in production",
      ],
      [
        "PORT",
        "Often set by the host; always read it.",
        "Number(process.env.PORT ?? 3000)",
      ],
      [
        "Build-time config",
        "VITE_ values baked in; changing one needs a rebuild.",
        "import.meta.env.VITE_API_URL",
      ],
      [
        "Startup check",
        "Missing or invalid setting: print it and exit.",
        "server.js exits without JWT_SECRET",
      ],
    ]),
    quickCheck(
      "You deploy the Notes API and forget to set JWT_SECRET on the host. What happens?",
      [
        "It starts and fails on the first login",
        "It refuses to start and logs the missing name",
        "It uses the value from .env.example",
      ],
      1,
      "server.js checks DATABASE_URL and JWT_SECRET before opening a port, so the host's logs show “Missing environment variables: JWT_SECRET” and the deploy fails at once. .env.example is never read by the app.",
    ),
  ),
);
