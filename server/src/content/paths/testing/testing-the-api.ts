import {
  anatomy,
  code,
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

// Testing the API: beyond one function, requests without a port, a request
// test taken apart, a test database, setup and teardown, fixtures, a reset
// step by step, what to check, the Notes App's API tests, mistakes,
// practice and a recap.
export const testingTheApiModule = moduleLesson(
  "testing-the-api",
  "Testing the API",
  45,
  [
    "Explain what an integration test proves that a unit test can't.",
    "Send real requests to the Express app with supertest, without opening a port.",
    "Run tests against a separate test database that they can empty freely.",
    "Use beforeAll, beforeEach and afterAll to prepare and clean up.",
    "Build small fixtures so every test starts from the same known rows.",
  ],

  part(
    "beyond-units",
    "Beyond one function",
    explain(
      "Your unit tests check `validateNote` on its own. But a note is saved by a route, the login middleware, a controller and a SQL query working together. If one of them is wired wrong, every unit test stays green and the app still breaks. An [[integration-test|integration test]] sends a real request through all of them and checks what comes back.",
    ),
    keyPoints(
      "Unit test: one function, no server, no database.",
      "Integration test: a real request through route, middleware and database.",
      "Slower than unit tests, so fewer of them.",
      "They catch wiring bugs: a missing middleware, a wrong column name.",
    ),
  ),

  part(
    "no-port",
    "Requests without a port",
    explain(
      "In Backend you split `createApp()` from `server.js`: one builds the app, the other starts it on port 3000. That split is for tests. supertest takes the app itself, sends it a request in memory and hands you the response. No port is opened, so tests never clash with a server you have running.",
    ),
    code(
      "js",
      "A first API test",
      [
        'import request from "supertest";',
        'import { createApp } from "../app.js";',
        "",
        "const app = createApp();",
        "",
        'it("answers the health check", async () => {',
        "  const res = await request(app)",
        '    .get("/api/health");',
        "  expect(res.status).toBe(200);",
        '  expect(res.body).toEqual({ status: "ok" });',
        "});",
      ],
      {
        4: "the app, built but not listening",
        7: "await: the request is asynchronous",
        9: "the HTTP status code",
        10: "the JSON body, already parsed",
      },
    ),
    inTheNotesApp(
      "`createApp()` builds the app and returns it; only `server.js` calls `listen`.",
      { fileId: "backend/src/app.js" },
    ),
  ),

  part(
    "anatomy",
    "A request test taken apart",
    explain(
      "Most API tests build a request the same way: the method and path, any headers such as the login cookie, then the JSON body. Each call returns the same request, so they chain. `await` sends it and gives you the response.",
    ),
    anatomy(
      "Creating a note as Ana",
      [
        "const res = await request(app)",
        '  .post("/api/notes")',
        '  .set("Cookie", cookieFor(ana))',
        '  .send({ title: "Shopping" });',
      ],
      [
        [
          "request(app)",
          "the app",
          "supertest wraps the app built by createApp().",
        ],
        [
          '.post("/api/notes")',
          "method and path",
          "Also .get, .put and .delete, like the routes.",
        ],
        [
          '.set("Cookie", cookieFor(ana))',
          "a header",
          "A login cookie for user Ana, so the auth middleware lets the request in.",
        ],
        [
          '.send({ title: "Shopping" })',
          "the body",
          "An object is sent as JSON, with the Content-Type header set for you.",
        ],
      ],
    ),
    code(
      "js",
      "Then check the response",
      [
        "expect(res.status).toBe(201);",
        "expect(res.body).toMatchObject({",
        '  title: "Shopping",',
        "});",
      ],
      {
        1: "201 Created",
        2: "these fields match; id and dates can be anything",
      },
    ),
  ),

  part(
    "test-database",
    "A test database",
    explain(
      "Integration tests write and delete rows, so they must never touch your real data. They use a [[test-database|test database]]: a separate PostgreSQL database, `notes_test`, made once with `createdb notes_test`. The tests point `DATABASE_URL` at it before `db.js` is imported, because `db.js` reads the variable as soon as it loads.",
    ),
    code(
      "js",
      "Pointing the tests at notes_test",
      [
        "process.env.DATABASE_URL ??=",
        '  "postgres://…@localhost/notes_test";',
        'process.env.JWT_SECRET ??= "test-secret";',
        "",
        'const { pool } = await import("../db.js");',
        "const { createApp } =",
        '  await import("../app.js");',
      ],
      {
        1: "??= only sets it if it isn't set already",
        5: "imported after the variables are set",
      },
    ),
    keyPoints(
      "Never run tests against the database you develop with.",
      "The test database can be emptied before every test.",
      "Same schema as the real one: load schema.sql.",
    ),
  ),

  part(
    "setup-teardown",
    "Setup and teardown",
    explain(
      "[[setup-and-teardown|Setup and teardown]] are functions the test runner calls around your tests. `beforeAll` runs once before the file's tests: create the tables. `beforeEach` runs before every test: empty the tables and add known rows. `afterAll` runs once at the end: close the database pool, or the runner waits forever for the open connections.",
    ),
    code(
      "js",
      "The hooks around the notes tests",
      [
        "beforeAll(async () => {",
        "  await pool.query(",
        '    "DROP TABLE IF EXISTS notes, users");',
        "  await pool.query(schema);",
        "});",
        "",
        "beforeEach(async () => {",
        "  await pool.query(",
        '    "TRUNCATE notes, users RESTART IDENTITY",',
        "  );",
        "});",
        "",
        "afterAll(async () => {",
        "  await pool.end();",
        "});",
      ],
      {
        4: "schema.sql: a fresh copy of the tables",
        9: "empty both tables; ids start at 1 again",
        14: "close the connections so the run can end",
      },
    ),
  ),

  part(
    "fixtures",
    "Fixtures: known rows",
    explain(
      "A [[test-fixture|test fixture]] is the data a test starts from. The notes tests need two users, Ana and Ben, so `beforeEach` inserts them and keeps their ids. A small helper, `cookieFor(id)`, signs a login token for a user, so a test can act as Ana without going through the login route every time.",
    ),
    code(
      "js",
      "Two users and a login cookie",
      [
        "let ana;",
        "let ben;",
        "",
        "beforeEach(async () => {",
        "  // … TRUNCATE first",
        "  const users = await pool.query(",
        "    `INSERT INTO users(email, password_hash)",
        "     VALUES ('ana@example.com', 'x'),",
        "            ('ben@example.com', 'x')",
        "     RETURNING id`);",
        "  [ana, ben] = users.rows.map((r) => r.id);",
        "});",
        "",
        "const cookieFor = (id) =>",
        "  `token=${jwt.sign({ sub: id }, SECRET)}`;",
      ],
      {
        7: "only the fields the table needs",
        11: "keep the ids for the tests",
        15: "the same cookie the login route sets",
      },
    ),
    keyPoints(
      "Only the fields the test needs: 'x' is a fine password hash here.",
      "Two users, so you can test that Ben can't see Ana's notes.",
      "Built fresh before every test, never left over from the last one.",
    ),
  ),

  part(
    "reset-step",
    "Why reset before each test, step by step",
    explain(
      "Here the database is a plain array and each test adds one note. `reset` plays the part of `beforeEach`: it empties the array and puts the two users back. Watch both tests see exactly the same rows.",
    ),
    trace(
      "Two tests, each after a reset",
      [
        "function reset(db) {",
        "  db.length = 0;",
        '  db.push("ana", "ben");',
        "}",
        "function addNote(db) {",
        '  db.push("Shopping");',
        "  return db.length;",
        "}",
        "const db = [];",
        "reset(db);",
        "const first = addNote(db);",
        "reset(db);",
        "const second = addNote(db);",
        "console.log(first, second);",
      ],
      [
        {
          line: 9,
          note: "An empty table to start with.",
          vars: [
            ["reset", "ƒ reset(db)"],
            ["addNote", "ƒ addNote(db)"],
            ["db", "[]"],
          ],
        },
        {
          line: 3,
          note: "The fixture: two users.",
          vars: [["db", '["ana", "ben"]']],
          stack: ["reset"],
        },
        {
          line: 7,
          note: "The first test adds a note: three rows.",
          vars: [["db", '["ana", "ben", "Shopping"]']],
          stack: ["addNote"],
        },
        {
          line: 2,
          note: "Before the second test, everything is emptied, including the first test's note.",
          vars: [["db", "[]"]],
          stack: ["reset"],
        },
        {
          line: 3,
          note: "The same two users again.",
          vars: [["db", '["ana", "ben"]']],
          stack: ["reset"],
        },
        {
          line: 14,
          note: "Both tests saw 3 rows. Without the second reset, `second` would be 4.",
          vars: [
            ["reset", "ƒ reset(db)"],
            ["addNote", "ƒ addNote(db)"],
            ["db", '["ana", "ben", "Shopping"]'],
            ["first", "3"],
            ["second", "3"],
          ],
          output: "3 3",
        },
      ],
    ),
    quickCheck(
      "A test that expects Ben's note list to be `[]` passes alone, but fails when run after a test that creates notes. What's missing?",
      [
        "A longer timeout",
        "Emptying the tables in beforeEach",
        "A second test database",
      ],
      1,
      "Without a reset, rows from earlier tests are still there. TRUNCATE in beforeEach makes every test start from the same fixture, whatever ran before it.",
    ),
  ),

  part(
    "what-to-check",
    "What to check",
    explain(
      "Check what a client would see: the status code and the JSON body. For bodies with ids and dates, `toMatchObject` checks only the fields you list. To prove something was really saved, read it back with another request. Test the failures too: no cookie gives `401`, a bad title `400`, and another user's note `404`.",
    ),
    reference("Checks for an API test", [
      ["Status", "The HTTP status code.", "expect(res.status).toBe(201)"],
      [
        "Whole body",
        "Every field, compared deeply.",
        'toEqual({ error: "Please log in" })',
      ],
      [
        "Some fields",
        "Only the fields listed.",
        'toMatchObject({ title: "Shopping" })',
      ],
      [
        "Saved?",
        "Read it back with a second request.",
        'request(app).get("/api/notes")',
      ],
      [
        "Not allowed",
        "Another user's note.",
        "expect(update.status).toBe(404)",
      ],
    ]),
  ),

  part(
    "notes-app",
    "The Notes App's API tests",
    explain(
      "`notes.test.js` has the whole setup from this lesson: `notes_test`, the schema in `beforeAll`, TRUNCATE and two users in `beforeEach`, `cookieFor`, and `pool.end()` in `afterAll`. Its tests cover login, create, list, update, delete, a malformed id, Ben being refused Ana's notes, and a register-then-login journey. Run it with PostgreSQL running and `npm test` in `backend`.",
    ),
    inTheNotesApp(
      "The integration tests: supertest against `createApp()` and a real `notes_test` database.",
      { fileId: "backend/src/routes/notes.test.js" },
    ),
    code(
      "bash",
      "Running them",
      ["createdb notes_test", "cd backend", "npm test"],
      { 1: "once: the test database", 3: "vitest run: unit and API tests" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Testing against your real database",
      wrong: ["process.env.DATABASE_URL =", '  "postgres://…/notes";'],
      problem:
        "TRUNCATE in beforeEach deletes every note you made while developing.",
      right: ["process.env.DATABASE_URL ??=", '  "postgres://…/notes_test";'],
      why: "A separate test database can be emptied freely; your own data stays safe.",
    }),
    mistake({
      title: "Forgetting await",
      wrong: [
        'it("creates a note", () => {',
        "  const res = request(app)",
        '    .post("/api/notes").send(note);',
        "  expect(res.status).toBe(201);",
        "});",
      ],
      problem:
        "Without await, res is the unsent request, not the response: res.status is undefined.",
      right: [
        'it("creates a note", async () => {',
        "  const res = await request(app)",
        '    .post("/api/notes").send(note);',
        "  expect(res.status).toBe(201);",
        "});",
      ],
      why: "await sends the request and waits for the response before you check it.",
    }),
    mistake({
      title: "Never closing the pool",
      wrong: ["// no afterAll"],
      problem:
        "The open database connections keep Node running, so the test run never ends.",
      right: ["afterAll(async () => {", "  await pool.end();", "});"],
      why: "Teardown closes what setup opened, so the runner can exit.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "A fixture builder",
      task: 'Write `makeNote(overrides)`. It returns a note with the defaults `{ id: 1, title: "Shopping", content: "", userId: 1 }`, with any fields in `overrides` replacing them. Called with nothing, it returns just the defaults.',
      starter: [
        "function makeNote(overrides) {",
        '  return { id: 1, title: "Shopping" };',
        "}",
      ],
      tests: [
        ["makeNote()", '{ id: 1, title: "Shopping", content: "", userId: 1 }'],
        [
          'makeNote({ title: "Milk", userId: 2 })',
          '{ id: 1, title: "Milk", content: "", userId: 2 }',
        ],
        ["makeNote({ id: 7 }).id", "7"],
      ],
      hint: "Spread the defaults first and the overrides second: `{ ...defaults, ...overrides }`. Spreading `undefined` adds nothing.",
      solution: [
        "function makeNote(overrides) {",
        "  return {",
        "    id: 1,",
        '    title: "Shopping",',
        '    content: "",',
        "    userId: 1,",
        "    ...overrides,",
        "  };",
        "}",
      ],
    }),
    yourTurn({
      title: "beforeEach, yourself",
      task: "Write `runTests(tests, beforeEach)`. `tests` is an array of functions. Call `beforeEach()` before each one, call the test, and return an array of what each test returned.",
      starter: [
        "function runTests(tests, beforeEach) {",
        "  beforeEach();",
        "  return tests.map((test) => test());",
        "}",
      ],
      tests: [
        [
          '(() => { const db = []; const reset = () => { db.length = 0; db.push("ana"); }; const add = () => { db.push("note"); return db.length; }; return runTests([add, add, add], reset); })()',
          "[2, 2, 2]",
        ],
        [
          "(() => { let n = 0; runTests([() => 1, () => 2], () => { n++; }); return n; })()",
          "2",
        ],
        ["runTests([], () => {})", "[]"],
      ],
      hint: "Inside the `map`, call `beforeEach()` first, then return `test()`.",
      solution: [
        "function runTests(tests, beforeEach) {",
        "  return tests.map((test) => {",
        "    beforeEach();",
        "    return test();",
        "  });",
        "}",
      ],
    }),
    yourTurn({
      title: "A request without a server",
      task: "Write `fakeRequest(app, method, path, body)`. `app` is a function `(req, res)`. Build `req` as `{ method, path, body }` and a fake `res` whose `status(code)` saves the code and returns `res`, and whose `json(data)` saves the body. Call the app and return `{ status, body }`. The status starts at 200.",
      starter: [
        "function fakeRequest(app, method, path, body) {",
        "  const res = {",
        "    status() { return res; },",
        "    json() {},",
        "  };",
        "  app({ method, path, body }, res);",
        "  return { status: 200, body: undefined };",
        "}",
      ],
      tests: [
        [
          'fakeRequest((req, res) => res.status(201).json({ title: req.body.title }), "POST", "/api/notes", { title: "Milk" })',
          '{ status: 201, body: { title: "Milk" } }',
        ],
        [
          'fakeRequest((req, res) => res.json({ status: "ok" }), "GET", "/api/health")',
          '{ status: 200, body: { status: "ok" } }',
        ],
        [
          'fakeRequest((req, res) => res.status(401).json({ error: req.method + " " + req.path }), "GET", "/api/notes")',
          '{ status: 401, body: { error: "GET /api/notes" } }',
        ],
      ],
      hint: "Keep `status` and `body` in variables outside `res`. `status(code)` sets one and returns `res`; `json(data)` sets the other.",
      solution: [
        "function fakeRequest(app, method, path, body) {",
        "  let status = 200;",
        "  let sent;",
        "  const res = {",
        "    status(code) { status = code; return res; },",
        "    json(data) { sent = data; },",
        "  };",
        "  app({ method, path, body }, res);",
        "  return { status, body: sent };",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("API testing cheat sheet", [
      [
        "Integration test",
        "A real request through route, middleware and database.",
        'await request(app).get("/api/notes")',
      ],
      [
        "createApp()",
        "Builds the app without a port, for tests.",
        "const app = createApp();",
      ],
      [
        "Login cookie",
        "A header that logs the request in.",
        '.set("Cookie", cookieFor(ana))',
      ],
      ["JSON body", "An object, sent as JSON.", '.send({ title: "Shopping" })'],
      ["Test database", "Separate, emptied freely.", "notes_test"],
      [
        "beforeAll",
        "Once, before all tests: create tables.",
        "pool.query(schema)",
      ],
      [
        "beforeEach",
        "Before every test: empty and refill.",
        "TRUNCATE notes, users RESTART IDENTITY",
      ],
      ["afterAll", "Once, at the end: close connections.", "await pool.end()"],
      ["Fixture", "Known rows a test starts from.", "two users, Ana and Ben"],
      [
        "Some fields",
        "Ignore ids and dates you can't predict.",
        'toMatchObject({ title: "Shopping" })',
      ],
    ]),
    quickCheck(
      "Your API tests finish, but the test run never exits. What's the likely cause?",
      [
        "beforeEach is missing",
        "The database pool is never closed",
        "supertest opened a port",
      ],
      1,
      "Open database connections keep Node alive. `afterAll(() => pool.end())` closes them so the runner can finish. supertest opens no port you have to close.",
    ),
  ),
);
