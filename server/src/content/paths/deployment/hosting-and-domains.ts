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

// Hosting and domains: what the Notes App needs running, kinds of host,
// one address for the front end and the API, deploying to a PaaS, a
// managed database, when serverless fits, domains and DNS records, a name
// resolved step by step, a custom domain with HTTPS, mistakes, practice and
// a recap.
export const hostingAndDomainsModule = moduleLesson(
  "hosting-and-domains",
  "Hosting and domains",
  40,
  [
    "Name the three things the Notes App needs running: front-end files, the API and the database.",
    "Compare static hosts, PaaS, servers and serverless, and pick one for an Express API.",
    "Serve the built front end and the API from one address, so /api and the login cookie just work.",
    "Give a PaaS what it needs: build and start commands, settings and a health check path.",
    "Point your own domain at the host with a DNS record, and let the host add HTTPS.",
  ],

  part(
    "what-runs",
    "What has to keep running",
    explain(
      "[[hosting|Hosting]] means renting computers on the internet that keep your app running for everyone, day and night. You met the idea in How the Web Works. The Notes App needs three things hosted: the built front-end files, the Express API as a process that never stops, and a PostgreSQL database that keeps the notes safe.",
    ),
    diagram([
      ["Front-end files", "dist/: HTML, JS, CSS"],
      ["Notes API", "node src/server.js"],
      ["PostgreSQL", "users and notes"],
    ]),
    keyPoints(
      "Files only need serving; any static host can do it.",
      "The API is a process: something must start it and restart it.",
      "The database holds the only copy of the data: it needs backups.",
    ),
  ),

  part(
    "kinds",
    "Kinds of host",
    explain(
      "Hosts differ in how much they do for you. A static host only serves files. A [[paas|platform as a service]] runs your app from code or an image and handles servers, HTTPS and restarts. A rented server gives full control and full responsibility. [[serverless|Serverless functions]] run code only when a request arrives.",
    ),
    reference("Where each piece could go", [
      [
        "Static host",
        "Serves built files from a CDN. Cheap or free.",
        "the front end's dist/",
      ],
      [
        "PaaS",
        "Runs your process, restarts it, adds HTTPS.",
        "Render, Railway, Fly.io, Heroku",
      ],
      [
        "Rented server (VPS)",
        "A whole machine: you install, patch and secure it.",
        "Node, nginx and certificates by hand",
      ],
      [
        "Serverless",
        "Runs a function per request; no process stays up.",
        "one function per route",
      ],
      [
        "Managed database",
        "PostgreSQL run for you, with backups.",
        "a DATABASE_URL to paste in",
      ],
    ]),
    quickCheck(
      "You're deploying the Notes API for the first time and don't want to manage a server. Which fits best?",
      ["A static host", "A PaaS web service", "A rented server you set up"],
      1,
      "A static host can't run Node at all, and a rented server means installing, patching and securing it yourself. A PaaS runs the Express process, restarts it if it crashes and adds HTTPS for you.",
    ),
  ),

  part(
    "one-address",
    "One address for both",
    explain(
      "The Notes App has no deploy setup yet, so you choose. Its front end calls `/api/...` on its own site and logs in with a cookie. Serve the built files and the API from one address, and both keep working: no CORS, no cross-site cookie. This learning site does exactly that, one Node process serving both. For the Notes API it would be a few lines in `app.js`.",
    ),
    code(
      "js",
      "In app.js after the /api routes (not there yet)",
      [
        "const dist = process.env.CLIENT_DIST;",
        "if (dist) {",
        "  app.use(express.static(dist));",
        "  app.use((req, res, next) => {",
        '    if (req.method !== "GET") return next();',
        "    res.sendFile(path.join(dist,",
        '      "index.html"));',
        "  });",
        "}",
      ],
      {
        1: "a setting: only production sets it",
        3: "/assets/index-3f9a.js and friends",
        6: "any other page: the React app",
      },
    ),
    inTheNotesApp(
      "Today app.js serves only /api routes. In production nothing serves the built front end yet.",
      { fileId: "backend/src/app.js" },
    ),
  ),

  part(
    "paas",
    "Deploying to a PaaS",
    explain(
      "Whatever the PaaS, it asks the same few questions: where's the code, how do I build it, how do I start it, what are the settings, and which path says it's healthy. It runs the build, starts the process, waits for the health check to answer, then sends traffic. It gives you a URL like `notes-api.onrender.com`.",
    ),
    anatomy(
      "What every PaaS asks for",
      [
        "build:  npm ci && npm run build",
        "start:  node src/server.js",
        "health: /api/health",
        "env:    DATABASE_URL, JWT_SECRET",
      ],
      [
        [
          "npm ci && npm run build",
          "build command",
          "Install exactly the lockfile's packages, then build the front end.",
        ],
        [
          "node src/server.js",
          "start command",
          "The same as npm start. The host restarts it if it crashes.",
        ],
        [
          "/api/health",
          "health check path",
          "The host waits for a 200 from here before sending users.",
        ],
        [
          "DATABASE_URL, JWT_SECRET",
          "settings",
          "Typed into the host's settings, as in the last step.",
        ],
      ],
    ),
    inTheNotesApp(
      'GET /api/health answers { status: "ok" }: ready-made for a host\'s health check.',
      { fileId: "backend/src/app.js" },
    ),
  ),

  part(
    "database",
    "A managed database",
    explain(
      "A [[managed-database|managed database]] is PostgreSQL that the host runs: it applies updates, takes backups, and hands you a connection string. You paste it in as `DATABASE_URL`. The Notes App has no migrations tool, so you create the tables once by running `schema.sql` against it. Keep the database in the same region as the API: every query crosses that gap.",
    ),
    code(
      "bash",
      "Create the tables once, from your laptop",
      ['psql "$DATABASE_URL" \\', "  -f database/schema.sql"],
      {
        1: "production's URL, copied from the host",
        2: "the Notes App's tables",
      },
    ),
    keyPoints(
      "Check the free tier: some delete or pause idle databases.",
      "Turn on daily backups before real users arrive.",
      "Many hosts require SSL: add ?sslmode=require to the URL.",
    ),
    inTheNotesApp(
      "db.js builds its pool from DATABASE_URL alone, so pointing it at a managed database is just a setting.",
      { fileId: "backend/src/db.js" },
    ),
  ),

  part(
    "serverless",
    "When serverless fits",
    explain(
      "[[serverless|Serverless functions]] cost nothing when idle and scale by themselves. But no process stays up between requests, so a function that's been idle starts slowly, and it can't keep a database pool open the way `db.js` does. For a small Express API like the Notes App, a PaaS web service is simpler. Serverless suits small, separate jobs.",
    ),
    quickCheck(
      "Why is a PaaS web service usually simpler than serverless for the Notes API?",
      [
        "Serverless can't answer HTTP",
        "Express and its pool expect one long-running process",
        "Serverless can't read environment variables",
      ],
      1,
      "The Notes API is an Express app with one pg pool shared by every request. That assumes a process that stays up. Serverless functions start per request and can't keep the pool open between them.",
    ),
  ),

  part(
    "dns",
    "Domains and DNS records",
    explain(
      "A host's URL works, but you want `notes.example.com`. You rent the domain yearly from a registrar, then add [[dns-record|DNS records]] that point it at the host: [[domain-dns|domains and DNS]] in practice. An `A` record points a name at an IP address. A `CNAME` makes a name an alias of another name, such as the host's.",
    ),
    code(
      "bash",
      "Two records at the registrar",
      [
        "notes.example.com  CNAME",
        "  notes-api.onrender.com",
        "",
        "example.com  A  203.0.113.7",
      ],
      {
        1: "a subdomain: alias of the host's name",
        4: "the bare domain needs an A record",
      },
    ),
  ),

  part(
    "resolving",
    "A name, resolved step by step",
    explain(
      "When a browser looks up `notes.example.com`, DNS follows the records until it reaches an address. A `CNAME` says “look up this other name instead”; an `A` record finally gives the IP. Because you point at the host's name, not its IP, the host can move your app to new machines without you changing anything.",
    ),
    trace(
      "Following a CNAME to an address",
      [
        "const records = {",
        '  "notes.example.com":',
        '    { type: "CNAME", to: "notes.host.app" },',
        '  "notes.host.app":',
        '    { type: "A", to: "203.0.113.7" },',
        "};",
        "function resolve(name) {",
        "  let rec = records[name];",
        '  while (rec.type === "CNAME") {',
        "    rec = records[rec.to];",
        "  }",
        "  return rec.to;",
        "}",
        'const ip = resolve("notes.example.com");',
      ],
      [
        {
          line: 14,
          note: "The browser wants the address behind notes.example.com.",
          vars: [["records", "{ … 2 records … }"]],
        },
        {
          line: 8,
          note: "The record for the name you bought: a CNAME to the host's name.",
          vars: [
            ["name", '"notes.example.com"'],
            ["rec", '{ type: "CNAME", to: "notes.host.app" }'],
          ],
          stack: ["resolve"],
        },
        {
          line: 10,
          note: "A CNAME means: look up notes.host.app instead.",
          vars: [
            ["name", '"notes.example.com"'],
            ["rec", '{ type: "A", to: "203.0.113.7" }'],
          ],
          stack: ["resolve"],
        },
        {
          line: 9,
          note: "Now it's an A record, so the loop stops.",
          vars: [
            ["name", '"notes.example.com"'],
            ["rec", '{ type: "A", to: "203.0.113.7" }'],
          ],
          stack: ["resolve"],
        },
        {
          line: 14,
          note: "ip is the host's address. Real resolvers cache this for the record's TTL.",
          vars: [
            ["records", "{ … 2 records … }"],
            ["ip", '"203.0.113.7"'],
          ],
        },
      ],
    ),
  ),

  part(
    "custom-domain",
    "Your own domain, with HTTPS",
    explain(
      "Setting up a [[custom-domain|custom domain]] takes three moves. Add the name in the host's settings. Create the DNS record it shows you. Wait while the host checks the record, then it gets a free HTTPS [[certificate]] for the name and renews it for you. New records can take minutes to hours to spread, because resolvers cache old answers for their [[ttl|TTL]].",
    ),
    diagram([
      ["Add domain", "in the host's settings"],
      ["Add record", "CNAME at the registrar"],
      ["Host checks", "the name points here"],
      ["HTTPS", "certificate issued, renewed"],
    ]),
    keyPoints(
      "Point at the host's name with a CNAME, not at an IP you copied.",
      "Keep the host's own URL working; redirect it to your domain if you like.",
      "HTTPS matters: the Notes App's cookie is secure in production.",
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Front end and API on different hosts, same code",
      wrong: [
        "// front end on a static host,",
        "// API on a PaaS, and still:",
        'fetch("/api/notes");',
      ],
      problem:
        "The static host has no /api, so every call gets a 404 (or index.html). Login cookies across two sites have trouble too.",
      right: [
        "// one Express service serves dist/",
        "// and /api from the same address",
        'fetch("/api/notes");',
      ],
      why: "Same address, same origin: /api and the cookie work with no CORS and no build setting.",
    }),
    mistake({
      title: "A hard-coded port",
      wrong: ["app.listen(3000);"],
      problem:
        "Many hosts tell your app which port to use with PORT. Listening elsewhere, the health check never answers and the deploy fails.",
      right: [
        "const port = Number(",
        "  process.env.PORT ?? 3000);",
        "app.listen(port);",
      ],
      why: "Always read PORT, as the Notes App's server.js does. 3000 is only the local default.",
    }),
    mistake({
      title: "An A record pointing at a copied IP",
      language: "bash",
      wrong: ["notes.example.com  A  203.0.113.7"],
      problem:
        "Hosts move apps between machines. When the IP changes, your domain points at nothing.",
      right: ["notes.example.com  CNAME", "  notes-api.onrender.com"],
      why: "A CNAME follows the host's name, so the host can change the address underneath.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Follow DNS records",
      task: "Write `resolve(name, records)`. Each record is `{ type, to }`. Follow `CNAME`s until an `A` record and return its `to`. Return `null` if any name along the way has no record.",
      starter: [
        "function resolve(name, records) {",
        "  return records[name].to;",
        "}",
      ],
      tests: [
        [
          'resolve("a.com", { "a.com": { type: "A", to: "1.2.3.4" } })',
          '"1.2.3.4"',
        ],
        [
          'resolve("notes.example.com", { "notes.example.com": { type: "CNAME", to: "app.host.app" }, "app.host.app": { type: "CNAME", to: "lb.host.app" }, "lb.host.app": { type: "A", to: "203.0.113.7" } })',
          '"203.0.113.7"',
        ],
        [
          'resolve("x.com", { "x.com": { type: "CNAME", to: "gone.app" } })',
          "null",
        ],
        ['resolve("nope.com", {})', "null"],
      ],
      hint: "Loop: look up the record, return null if it's missing, return `to` if it's an A record, otherwise set `name` to `to` and go round again.",
      solution: [
        "function resolve(name, records) {",
        "  while (true) {",
        "    const rec = records[name];",
        "    if (!rec) return null;",
        '    if (rec.type === "A") return rec.to;',
        "    name = rec.to;",
        "  }",
        "}",
      ],
    }),
    yourTurn({
      title: "Which record should it be?",
      task: 'Write `recordFor(name, target)`. If `target` is an IP address (only digits and dots), return `{ type: "A", name, value: target }`; otherwise return `{ type: "CNAME", name, value: target }`.',
      starter: [
        "function recordFor(name, target) {",
        '  return { type: "A", name, value: target };',
        "}",
      ],
      tests: [
        [
          'recordFor("example.com", "203.0.113.7")',
          '{ type: "A", name: "example.com", value: "203.0.113.7" }',
        ],
        [
          'recordFor("notes.example.com", "notes-api.onrender.com")',
          '{ type: "CNAME", name: "notes.example.com", value: "notes-api.onrender.com" }',
        ],
      ],
      hint: "`/^[0-9.]+$/.test(target)` is true for an IP address.",
      solution: [
        "function recordFor(name, target) {",
        "  const isIp = /^[0-9.]+$/.test(target);",
        '  const type = isIp ? "A" : "CNAME";',
        "  return { type, name, value: target };",
        "}",
      ],
    }),
    yourTurn({
      title: "One server, two jobs",
      task: 'The Notes API will serve the front end too. Write `handlerFor(path)`: return `"api"` for paths starting with `/api/`, `"file"` for paths whose last part has a dot (like `/assets/index-3f9a.js`), and `"index.html"` for everything else (React pages like `/notes/7`).',
      starter: [
        "function handlerFor(path) {",
        '  if (path.startsWith("/api/")) return "api";',
        '  return "index.html";',
        "}",
      ],
      tests: [
        ['handlerFor("/api/notes")', '"api"'],
        ['handlerFor("/assets/index-3f9a.js")', '"file"'],
        ['handlerFor("/notes/7")', '"index.html"'],
        ['handlerFor("/")', '"index.html"'],
      ],
      hint: 'Take the last part with `path.split("/").pop()` and check `includes(".")`.',
      solution: [
        "function handlerFor(path) {",
        '  if (path.startsWith("/api/")) return "api";',
        '  const last = path.split("/").pop();',
        '  if (last.includes(".")) return "file";',
        '  return "index.html";',
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Hosting and domains cheat sheet", [
      [
        "Hosting",
        "Computers that keep your app running for everyone.",
        "files + API + database",
      ],
      ["Static host", "Serves built files only.", "the front end's dist/"],
      [
        "PaaS",
        "Runs your process, restarts it, adds HTTPS.",
        "build, start, env, health path",
      ],
      [
        "Managed database",
        "PostgreSQL run for you; gives a DATABASE_URL.",
        'psql "$DATABASE_URL" -f schema.sql',
      ],
      [
        "Serverless",
        "Code per request; nothing stays up.",
        "small separate jobs, not Express",
      ],
      [
        "One address",
        "Express serves dist/ and /api together.",
        "no CORS, cookie just works",
      ],
      [
        "A record",
        "A name points at an IP address.",
        "example.com A 203.0.113.7",
      ],
      [
        "CNAME record",
        "A name is an alias of another name.",
        "notes CNAME notes-api.onrender.com",
      ],
      [
        "Custom domain",
        "Add it at the host, add the record, get HTTPS.",
        "https://notes.example.com",
      ],
    ]),
    quickCheck(
      "You added notes.example.com at your PaaS and want it to reach your app. What do you create at the registrar?",
      [
        "A CNAME to the host's app name",
        "An A record to your laptop's IP",
        "A new HTTPS certificate",
      ],
      0,
      "A CNAME makes your name an alias of the host's, so it keeps working even if the host moves your app. The host checks the record and then issues and renews the HTTPS certificate itself.",
    ),
  ),
);
