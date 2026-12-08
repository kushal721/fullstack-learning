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

// Flaky tests: what flaky means and why it hurts, the usual causes, order
// dependence step by step, test isolation taken apart, clocks, randomness
// and waits, finding a flaky test, retries, quarantine, the Notes App,
// mistakes, practice and a recap.
export const flakyTestsModule = moduleLesson(
  "flaky-tests",
  "Flaky tests",
  50,
  [
    "Explain what makes a test flaky and why it damages trust in the whole suite.",
    "Recognise the usual causes: shared state, test order, time, randomness and fixed waits.",
    "Keep tests isolated with setup that resets the database and mocks.",
    "Find a flaky test by running it many times, alone and in a shuffled order.",
    "Use retries and quarantine as short-term tools, then fix the cause.",
  ],

  part(
    "what-flaky-means",
    "What a flaky test is",
    explain(
      "A [[flaky-test|flaky test]] passes on one run and fails on the next, with no change to the code. The first time, you re-run CI and it goes green. By the tenth time, everyone re-runs without reading the error. Then a real bug turns a test red, and nobody believes it. One flaky test teaches people to ignore the whole suite.",
    ),
    keyPoints(
      "Same code, different result: that's flaky.",
      "Red that means nothing trains people to ignore red.",
      "Flakiness is a bug, in the test or in the code.",
      "Fix it fast, before re-running becomes a habit.",
    ),
  ),

  part(
    "causes",
    "The usual causes",
    explain(
      "Almost every flaky test depends on something it doesn't control. Look for these first:",
    ),
    reference("Why tests flake", [
      [
        "Shared state",
        "A test relies on data another test left behind.",
        "a module-level notes array",
      ],
      [
        "Test order",
        "Passes after test A, fails after test B.",
        "shuffle reveals it",
      ],
      [
        "Real time",
        "Depends on the date, the hour or a timeout.",
        "fails near midnight",
      ],
      ["Randomness", "Different input each run.", "Math.random() in a fixture"],
      [
        "Fixed waits",
        "Sleeps a guess instead of waiting for the result.",
        "await sleep(500)",
      ],
      [
        "Outside services",
        "A real API or network that's sometimes slow or down.",
        "fetch to a live server",
      ],
      [
        "Parallel files",
        "Two test files change the same database at once.",
        "both TRUNCATE notes_test",
      ],
    ]),
  ),

  part(
    "order",
    "Order dependence, step by step",
    explain(
      "Two tests share one `notes` array. `empty` checks that a new list has no notes; `adds` adds one. Run `empty` first and both pass. Now the runner happens to run them in a different order. Watch `notes`.",
    ),
    trace(
      "The same tests, two orders",
      [
        "const notes = [];",
        "function empty() {",
        "  return notes.length === 0;",
        "}",
        "function adds() {",
        '  notes.push("Milk");',
        "  return notes.length === 1;",
        "}",
        "const r1 = empty();",
        "const r2 = adds();",
        "const r3 = empty();",
        "console.log(r1, r2, r3);",
      ],
      [
        {
          line: 3,
          note: "empty runs first. Nothing has touched notes yet.",
          vars: [["notes", "[]"]],
          stack: ["empty"],
        },
        {
          line: 7,
          note: "adds pushes a note and checks the length: 1, as expected.",
          vars: [["notes", '["Milk"]']],
          stack: ["adds"],
        },
        {
          line: 10,
          note: "Two passes. In this order, the suite is green.",
          vars: [
            ["notes", '["Milk"]'],
            ["empty", "ƒ empty()"],
            ["adds", "ƒ adds()"],
            ["r1", "true"],
            ["r2", "true"],
          ],
        },
        {
          line: 3,
          note: "Run empty after adds, as a shuffled or sharded run might. adds left its note behind.",
          vars: [["notes", '["Milk"]']],
          stack: ["empty"],
        },
        {
          line: 12,
          note: "Same code, a red test. empty only passed because it used to run first.",
          vars: [
            ["notes", '["Milk"]'],
            ["empty", "ƒ empty()"],
            ["adds", "ƒ adds()"],
            ["r1", "true"],
            ["r2", "true"],
            ["r3", "false"],
          ],
          output: "true true false",
        },
      ],
    ),
  ),

  part(
    "isolation",
    "Test isolation",
    explain(
      "The fix is [[test-isolation|test isolation]]: each test sets up what it needs and nothing survives to the next. That's what [[setup-and-teardown|setup and teardown]] are for. The Notes App's API tests start every test from the same [[test-fixture|fixture]], so their order doesn't matter.",
    ),
    anatomy(
      "A reset before every test",
      [
        "beforeEach(async () => {",
        "  await pool.query(",
        '    "TRUNCATE notes, users RESTART IDENTITY");',
        "});",
      ],
      [
        [
          "beforeEach",
          "every test",
          "Runs before each test in the file, not once for all of them.",
        ],
        [
          "TRUNCATE notes, users",
          "empty tables",
          "Deletes every row the last test created.",
        ],
        [
          "RESTART IDENTITY",
          "ids from 1",
          "SERIAL counts restart, so ana is always user 1, whatever ran before.",
        ],
      ],
    ),
    code(
      "bash",
      "Prove it: run the tests in a random order",
      ["npx vitest run --sequence.shuffle"],
      { 1: "a new order each run; order bugs show up" },
    ),
  ),

  part(
    "time-and-waits",
    "Clocks, randomness and waits",
    explain(
      "A test that reads the real clock passes all day and fails at midnight. Fix the time with [[fake-timers|fake timers]], or pass a clock in as you did for the rate limiter. Replace `Math.random()` in fixtures with fixed values. And never sleep a fixed time: wait for the result itself, with `findBy…` or a browser test's [[auto-waiting|auto-waiting]].",
    ),
    code(
      "js",
      "Pinning the date (not in the Notes App)",
      [
        "beforeEach(() => {",
        "  vi.useFakeTimers();",
        "  vi.setSystemTime(",
        '    new Date("2026-03-01T12:00:00Z"),',
        "  );",
        "});",
        "afterEach(() => {",
        "  vi.useRealTimers();",
        "});",
      ],
      {
        4: "midday, far from any date boundary",
        8: "put the real clock back",
      },
    ),
    code(
      "js",
      "Wait for the result, not for a guess",
      [
        "// flaky: 500ms is usually enough",
        "await sleep(500);",
        'expect(screen.getByRole("alert"))',
        "  .toBeInTheDocument();",
        "",
        "// steady: retries until it appears",
        'await screen.findByRole("alert");',
      ],
      { 7: "fails only after its full timeout" },
    ),
  ),

  part(
    "finding",
    "Finding a flaky test",
    explain(
      "A test that fails 1 time in 50 won't fail while you watch. Make it fail on purpose: run it many times in a loop, alone and with the rest of the suite, and in a shuffled order. If it fails only with the others, it's shared state or order. If it fails alone, look at time, randomness and waits. CI history helps too: which test, which shard, what time of day.",
    ),
    code(
      "bash",
      "Run one file 30 times, stop at the first failure",
      [
        "for i in $(seq 30); do",
        "  npx vitest run src/routes/notes.test.js \\",
        "    || break",
        "done",
      ],
      { 3: "stop on the first red, with its output" },
    ),
    keyPoints(
      "Fails alone too: time, randomness, waits.",
      "Fails only with others: shared state, order, parallel files.",
      "Fails only in CI: slower machine, env, timeouts.",
    ),
  ),

  part(
    "retries",
    "Retries",
    explain(
      "A [[test-retry|retry]] runs a failed test again before calling it failed. Playwright is often set to retry twice in CI, and marks a test that passed on a second try as **flaky** in its report. That keeps a slow CI machine from blocking a merge. But a retry hides the problem; it doesn't fix it. Read the flaky list every week.",
    ),
    code(
      "js",
      "playwright.config.js (not in the Notes App)",
      [
        "export default defineConfig({",
        "  retries: process.env.CI ? 2 : 0,",
        "});",
      ],
      { 2: "retry in CI only; locally, see every failure" },
    ),
    quickCheck(
      "A test fails, then passes on its first retry. The run is green. What should you do?",
      [
        "Nothing: it passed",
        "Find out why it failed the first time",
        "Raise retries to 5",
      ],
      1,
      "Passing on a retry means the test is flaky: same code, different result. The retry got this merge through; the cause is still there and will strike again.",
    ),
  ),

  part(
    "quarantine",
    "Quarantine",
    explain(
      "When a flaky test blocks everyone and the fix will take a while, move it out of the required run: a [[quarantined-test|quarantined test]]. `it.skip` is the simplest way. The suite stays trusted while someone fixes the test. Give the skip an owner and an issue link, or it will stay skipped forever and its code will go untested.",
    ),
    code(
      "js",
      "A quarantined test with an owner",
      [
        "// Quarantined: flaky in CI (#412).",
        "// Owner: ana. Fix or delete by 15 Jan.",
        'it.skip("saves on a slow network",',
        "  async () => {",
        "  // ...",
        "});",
      ],
      {
        1: "why, and where to read more",
        2: "someone answers for it, with a date",
        3: "skipped: reported, but not run",
      },
    ),
  ),

  part(
    "notes-app",
    "Flakiness in the Notes App",
    explain(
      "The Notes App's tests are built to be isolated: `beforeEach` empties the tables and creates two users, and the frontend's setup file cleans the page and clears mocks after every test. It has no retries and no fake timers. One risk to know: Vitest runs test files in parallel, so a second file that also uses `notes_test` would empty the tables under the first.",
    ),
    inTheNotesApp(
      "`beforeEach` runs TRUNCATE … RESTART IDENTITY and inserts ana and ben, so every test starts the same.",
      { fileId: "backend/src/routes/notes.test.js" },
    ),
    inTheNotesApp(
      "`afterEach` calls `cleanup()` and `vi.clearAllMocks()`, so one test's page and mock calls don't leak into the next.",
      { fileId: "frontend/src/test-setup.js" },
    ),
    code(
      "js",
      "If a second database test file is added",
      ["test: {", "  fileParallelism: false,", "},"],
      { 2: "one file at a time: no two TRUNCATEs at once" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Sleeping a fixed time",
      wrong: [
        "await sleep(1000);",
        'expect(screen.getByText("Saved"))',
        "  .toBeInTheDocument();",
      ],
      problem:
        "On a busy CI machine the save takes 1.2 seconds and the test fails. On a fast one, it wastes a second every run.",
      right: ['await screen.findByText("Saved");'],
      why: "findBy waits only as long as it needs to, up to a timeout, so it's both faster and steadier.",
    }),
    mistake({
      title: "Data shared between tests",
      wrong: [
        'const note = { title: "Milk" };',
        'it("renames", () => {',
        '  note.title = "Bread";',
        "});",
      ],
      problem:
        "Every later test sees the renamed note. Change the order, and a different test fails.",
      right: [
        "let note;",
        "beforeEach(() => {",
        '  note = { title: "Milk" };',
        "});",
      ],
      why: "A fresh fixture in beforeEach means no test can see what another test changed.",
    }),
    mistake({
      title: "Retrying and forgetting",
      wrong: ["retries: 5,"],
      problem:
        "Flaky tests pass on retry, so nobody looks. Real failures that come and go are hidden too, and runs get slower.",
      right: ["retries: process.env.CI ? 2 : 0,"],
      why: "Keep retries low, only in CI, and fix every test the report marks flaky.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Spot the flaky tests",
      task: "Write `findFlaky(runs)`. `runs` is a list of results like `{ name: \"saves\", passed: true }` from many CI runs of the same code. Return the names of tests that both passed and failed at least once, sorted. A test that always fails isn't flaky: it's broken.",
      starter: ["function findFlaky(runs) {", "  return [];", "}"],
      tests: [
        [
          'findFlaky([{ name: "saves", passed: true }, { name: "saves", passed: false }, { name: "lists", passed: true }])',
          '["saves"]',
        ],
        [
          'findFlaky([{ name: "b", passed: false }, { name: "b", passed: true }, { name: "a", passed: true }, { name: "a", passed: false }])',
          '["a", "b"]',
        ],
        [
          'findFlaky([{ name: "broken", passed: false }, { name: "broken", passed: false }])',
          "[]",
        ],
      ],
      hint: "Collect the names that passed in one Set and the names that failed in another. Keep names in both, then `.sort()`.",
      solution: [
        "function findFlaky(runs) {",
        "  const passed = new Set();",
        "  const failed = new Set();",
        "  for (const run of runs) {",
        "    (run.passed ? passed : failed).add(run.name);",
        "  }",
        "  return [...passed]",
        "    .filter((name) => failed.has(name))",
        "    .sort();",
        "}",
      ],
    }),
    yourTurn({
      title: "A retry helper",
      task: "Write `async function withRetry(fn, retries)`. Call `await fn()`. If it throws, try again, up to `retries` extra times. Return the first successful result. If every attempt throws, throw the last error.",
      starter: [
        "async function withRetry(fn, retries) {",
        "  return await fn();",
        "}",
      ],
      tests: [
        [
          '(async () => { let n = 0; const r = await withRetry(async () => { n++; if (n < 3) throw new Error("slow"); return "ok"; }, 2); return [r, n]; })()',
          '["ok", 3]',
        ],
        [
          '(async () => { let n = 0; try { await withRetry(async () => { n++; throw new Error("down"); }, 2); return "no error"; } catch (e) { return [e.message, n]; } })()',
          '["down", 3]',
        ],
        [
          '(async () => { let n = 0; const r = await withRetry(async () => { n++; return "first"; }, 5); return [r, n]; })()',
          '["first", 1]',
        ],
      ],
      hint: "Loop `for (let attempt = 0; attempt <= retries; attempt++)`, `return await fn()` inside a `try`, remember the error in `catch`, and throw it after the loop.",
      solution: [
        "async function withRetry(fn, retries) {",
        "  let lastError;",
        "  for (let attempt = 0; attempt <= retries; attempt++) {",
        "    try {",
        "      return await fn();",
        "    } catch (error) {",
        "      lastError = error;",
        "    }",
        "  }",
        "  throw lastError;",
        "}",
      ],
    }),
    yourTurn({
      title: "A fresh fixture each time",
      task: "Tests call `freshStore()` to get a notes store. Right now every call returns the same shared store, so notes leak between tests. Change `freshStore` so each call returns a new, empty store with its own `notes` array and `add(title)` method.",
      starter: [
        "const shared = {",
        "  notes: [],",
        "  add(title) {",
        "    this.notes.push(title);",
        "  },",
        "};",
        "function freshStore() {",
        "  return shared;",
        "}",
      ],
      tests: [
        [
          '(() => { const a = freshStore(); a.add("Milk"); return freshStore().notes; })()',
          "[]",
        ],
        [
          '(() => { const a = freshStore(); a.add("Milk"); a.add("Bread"); return a.notes; })()',
          '["Milk", "Bread"]',
        ],
        ["freshStore() === freshStore()", "false"],
      ],
      hint: "Build the object inside the function, so each call makes a new one.",
      solution: [
        "function freshStore() {",
        "  return {",
        "    notes: [],",
        "    add(title) {",
        "      this.notes.push(title);",
        "    },",
        "  };",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Flaky tests cheat sheet", [
      [
        "Flaky test",
        "Same code, sometimes green, sometimes red.",
        "passes on re-run",
      ],
      [
        "Test isolation",
        "Each test sets up its own data and leaves nothing behind.",
        "TRUNCATE … in beforeEach",
      ],
      [
        "Shuffle",
        "Run tests in a random order to find order bugs.",
        "vitest run --sequence.shuffle",
      ],
      [
        "Fake timers",
        "Fix the date and run timeouts instantly.",
        'vi.setSystemTime(new Date("2026-03-01"))',
      ],
      [
        "Wait for the result",
        "Never sleep a fixed time.",
        'await screen.findByText("Saved")',
      ],
      [
        "Run it many times",
        "Make a 1-in-50 failure show up.",
        "for i in $(seq 30); do … done",
      ],
      [
        "Retry",
        "Runs a failed test again; hides, doesn't fix.",
        "retries: process.env.CI ? 2 : 0",
      ],
      [
        "Quarantined test",
        "Out of the required run, with an owner and a date.",
        'it.skip("…") // #412, ana',
      ],
      [
        "Parallel files",
        "Two files must not share one database at once.",
        "fileParallelism: false",
      ],
    ]),
    quickCheck(
      "A test passes when you run its file alone but fails when the whole suite runs. What's the most likely cause?",
      [
        "The code under test has a bug",
        "It depends on state or order shared with other tests",
        "The test runner is broken",
      ],
      1,
      "Alone it passes, so the code and the test can work. With the others it fails, so something another test leaves behind, or runs first, changes the result. Reset that state in beforeEach.",
    ),
  ),
);
