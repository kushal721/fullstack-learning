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

// Code coverage: what coverage measures, turning it on, reading a report,
// lines versus branches, counting branches step by step, a coverage
// threshold, what coverage can't tell you, which gaps matter, the Notes
// App, mistakes, practice and a recap.
export const coverageModule = moduleLesson(
  "coverage",
  "Code coverage",
  45,
  [
    "Turn on code coverage in Vitest and read its report.",
    "Explain why branch coverage finds gaps that line coverage misses.",
    "Set a coverage threshold that stops coverage sliding without chasing 100%.",
    "Spot tests that raise coverage but check nothing.",
    "Use uncovered lines as a to-do list of missing edge cases.",
  ],

  part(
    "what-it-measures",
    "What coverage measures",
    explain(
      "Your tests pass. But which parts of your code did they actually run? [[code-coverage|Code coverage]] answers that. While the tests run, the coverage tool counts every statement, branch, function and line that ran, then reports each as a percentage. The useful part isn't the number: it's the list of code that no test ever touched.",
    ),
    keyPoints(
      "Coverage records what ran, not what was checked.",
      "Four numbers: statements, branches, functions, lines.",
      "Uncovered code is code no test would notice breaking.",
      "High coverage is a hint, not a proof.",
    ),
  ),

  part(
    "turning-it-on",
    "Turning it on",
    explain(
      "Vitest measures coverage with a small extra package. Install it once, then add `--coverage` to the run. It prints a table in the terminal and writes an HTML report to `coverage/`, where you can click a file and see each line coloured by whether it ran.",
    ),
    code(
      "bash",
      "Coverage for the backend (not in the Notes App)",
      [
        "cd backend",
        "npm install -D @vitest/coverage-v8",
        "npx vitest run --coverage",
        "",
        "open coverage/index.html",
      ],
      {
        2: "uses the coverage Node's V8 engine records",
        3: "run once, then print the report",
        5: "the clickable report (on Windows: start)",
      },
    ),
    inTheNotesApp(
      'The backend\'s only test script is `"test": "vitest run"`. There\'s no coverage package, script or threshold yet.',
      { fileId: "backend/package.json" },
    ),
  ),

  part(
    "reading",
    "Reading the report",
    explain(
      "The terminal table has one row per file. Here's the row for `noteValidation.js`, rearranged to fit a phone. Read it right to left: the uncovered line numbers tell you exactly where to look.",
    ),
    anatomy(
      "One file's row (numbers illustrative)",
      [
        "noteValidation.js",
        "  Stmts 100% · Branch 92%",
        "  Funcs 100% · Lines 100%",
        "  Uncovered: 15",
      ],
      [
        [
          "noteValidation.js",
          "the file",
          "Only files that some test imported show up, unless you set coverage.include.",
        ],
        ["Stmts 100%", "statements", "Every statement ran at least once."],
        [
          "Branch 92%",
          "branches",
          "Some side of an if, ?: or ?? was never taken. The lowest number is often the most useful.",
        ],
        ["Funcs 100%", "functions", "validateNote was called at least once."],
        [
          "Lines 100%",
          "lines",
          "Every line ran, yet something on one of them didn't.",
        ],
        [
          "Uncovered: 15",
          "where to look",
          'Line 15: if (typeof content !== "string") return "Content must be text". No test sends content that isn\'t text.',
        ],
      ],
    ),
  ),

  part(
    "branches",
    "Lines versus branches",
    explain(
      'Line coverage says a line ran. [[branch-coverage|Branch coverage]] asks whether each decision went both ways. `if (!title) return "Title is required";` is one line: a test with a title runs it, so it counts as covered, even if no test ever sends an empty title. Every `if`, `?:`, `&&`, `||`, `??` and `?.` is a fork, and each side needs a test.',
    ),
    code(
      "js",
      "Every fork in validateNote's first lines",
      [
        "const title =",
        '  typeof body?.title === "string"',
        "    ? body.title.trim()",
        '    : "";',
        'const content = body?.content ?? "";',
        "",
        'if (!title) return "Title is required";',
      ],
      {
        2: "?.: body is null, or not",
        3: "?: a string title, or not",
        5: "??: content given, or missing",
        7: "if: empty title, or not",
      },
    ),
    keyPoints(
      "One line can hold several branches.",
      "A branch is covered only when each side has run.",
      "Missing sides are usually edge cases nobody tried.",
    ),
  ),

  part(
    "step-by-step",
    "Counting branches, step by step",
    explain(
      "A coverage tool quietly adds counters to your code before running it. Here's that by hand: one counter for each side of an `if`. Two tests call `check`, both with a title. Watch which counter stays at zero.",
    ),
    trace(
      "Counters on each side of an if",
      [
        "const hits = { empty: 0, ok: 0 };",
        "function check(title) {",
        "  const empty = !title;",
        '  hits[empty ? "empty" : "ok"]++;',
        '  if (empty) return "Title is required";',
        "}",
        'check("Shopping");',
        'check("Milk");',
        "console.log(hits);",
      ],
      [
        {
          line: 3,
          note: 'The first test calls check("Shopping"). A title, so empty is false.',
          vars: [
            ["title", '"Shopping"'],
            ["empty", "false"],
          ],
          stack: ["check"],
        },
        {
          line: 4,
          note: "The tool's counter: the ok side of the if has now run once.",
          vars: [
            ["title", '"Shopping"'],
            ["empty", "false"],
          ],
          stack: ["check"],
        },
        {
          line: 5,
          note: "The if line runs, so line coverage marks it. But it doesn't return: the true side is skipped.",
          vars: [
            ["title", '"Shopping"'],
            ["empty", "false"],
          ],
          stack: ["check"],
        },
        {
          line: 8,
          note: 'The second test, check("Milk"), takes the same path again.',
          vars: [
            ["hits", "{ empty: 0, ok: 2 }"],
            ["check", "ƒ check(title)"],
          ],
        },
        {
          line: 9,
          note: "Every line ran: 100% lines. One side of the if never ran: 50% branches. The missing test is an empty title.",
          vars: [
            ["hits", "{ empty: 0, ok: 2 }"],
            ["check", "ƒ check(title)"],
          ],
          output: "{ empty: 0, ok: 2 }",
        },
      ],
    ),
  ),

  part(
    "threshold",
    "A coverage threshold",
    explain(
      "Coverage tends to slide down: someone adds code and no tests, and nobody looks at the report. A [[coverage-threshold|coverage threshold]] turns the report into a check. Below the minimum, `vitest run --coverage` exits with an error, so the run fails, locally and in CI. Set it near today's numbers and raise it as you add tests.",
    ),
    code(
      "js",
      "vite.config.js with thresholds (not in the Notes App)",
      [
        "test: {",
        '  environment: "jsdom",',
        "  coverage: {",
        '    provider: "v8",',
        "    thresholds: {",
        "      lines: 80,",
        "      branches: 75,",
        "    },",
        "  },",
        "},",
      ],
      {
        4: "the package you installed",
        6: "fail if under 80% of lines ran",
        7: "branches are harder: a bit lower",
      },
    ),
    code(
      "bash",
      "What a failing threshold prints",
      [
        "ERROR: Coverage for branches (71.4%)",
        "does not meet global threshold (75%)",
      ],
      {},
    ),
  ),

  part(
    "what-it-misses",
    "What coverage can't tell you",
    explain(
      "Coverage counts code that ran, not code that was checked. The test below runs every line and every branch of `validateNote`, so the report shows 100%. But it has no `expect`, so it passes even if every message is wrong. Coverage also can't see what's missing: a rule you forgot to write has no lines to cover.",
    ),
    code(
      "js",
      "100% coverage, zero checks",
      [
        'it("validates notes", () => {',
        "  validateNote(null);",
        '  validateNote({ title: "a".repeat(101) });',
        '  validateNote({ title: "x", content: 5 });',
        "  validateNote({",
        '    title: "x",',
        '    content: "a".repeat(10001),',
        "  });",
        '  validateNote({ title: "Shopping" });',
        "});",
      ],
      { 1: "no expect anywhere: it can't fail" },
    ),
    quickCheck(
      "A file shows 100% lines and 100% branches. What do you know for sure?",
      [
        "Every line ran during the tests",
        "The code has no bugs",
        "Every result was checked by an expect",
      ],
      0,
      "Coverage only records what ran. A test without assertions still runs code. To know the results were checked, you have to read the tests.",
    ),
  ),

  part(
    "which-gaps",
    "Which gaps matter",
    explain(
      "Treat the uncovered lines as a to-do list, then judge each one. Error paths, [[edge-case|edge cases]] and [[boundary-value|boundary values]] are where bugs hide, so they're worth a test. A line that just logs, or a guard that can't happen, may not be. Ask: if this line broke, would a user notice? If yes, write the test.",
    ),
    reference("Uncovered code: test it or not?", [
      [
        "Error branch",
        "Usually yes: it's what users see when things go wrong.",
        'return "Content must be text";',
      ],
      ["Boundary", "Yes: off-by-one bugs live here.", "title.length > 100"],
      [
        "Auth check",
        "Always: a missing test here is a security hole.",
        "if (!req.user) return 401",
      ],
      [
        "Logging only",
        "Rarely: nothing the user sees changes.",
        'console.error("save failed")',
      ],
      [
        "Startup guard",
        "Often not by unit test: check it by hand once.",
        "if (!process.env.JWT_SECRET)",
      ],
    ]),
  ),

  part(
    "notes-app",
    "Coverage in the Notes App",
    explain(
      "The Notes App doesn't measure coverage. If it did, `noteValidation.js` would show the gap from the report above: the tests try missing, empty and too-long titles and too-long content, but never content that isn't text. One small test closes it, and it checks the message, not just that the line ran.",
    ),
    code(
      "js",
      "The missing test (not in the Notes App)",
      [
        'it("requires content to be text", () => {',
        "  expect(",
        '    validateNote({ title: "x", content: 5 }),',
        '  ).toBe("Content must be text");',
        "});",
      ],
      { 3: "a number, the side nobody tried" },
    ),
    inTheNotesApp(
      "Line 15, the `typeof content` check, is the one branch no unit test takes.",
      { fileId: "backend/src/validation/noteValidation.js" },
    ),
    inTheNotesApp(
      "The tests to add it to: the `it.each` for titles and the 100/101 boundary are already there.",
      { fileId: "backend/src/validation/noteValidation.test.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Tests that only run code",
      wrong: ['it("saves", () => {', "  saveNote(note);", "});"],
      problem:
        "Coverage goes up, but the test passes whatever saveNote does, even if it throws away the note.",
      right: [
        'it("saves", () => {',
        "  expect(saveNote(note))",
        "    .toMatchObject(note);",
        "});",
      ],
      why: "Every test needs an assertion about the result. Coverage can't tell the two apart; a reviewer can.",
    }),
    mistake({
      title: "A 100% threshold on day one",
      wrong: ["thresholds: { lines: 100 }"],
      problem:
        "Every run fails until someone writes tests for trivial lines, so people add empty tests or turn coverage off.",
      right: ["thresholds: { lines: 80, branches: 75 }"],
      why: "Start just under today's numbers so coverage can't slide, then raise them as real tests arrive.",
    }),
    mistake({
      title: "Reading only line coverage",
      wrong: ["// Lines 100%: done!"],
      problem:
        "A line with an if counts as covered when only one side ran, so the error path may never have been tested.",
      right: ["// Lines 100%, Branch 92%: test line 15"],
      why: "Branch coverage shows the sides nobody tried, which is where edge-case bugs hide.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Branch coverage from counters",
      task: "Write `branchPercent(branches)`. Each branch is a pair `[timesTrue, timesFalse]` from a coverage tool's counters. Each side that ran at least once is covered. Return the covered sides as a percentage of all sides, rounded with `Math.round`. No branches at all counts as 100.",
      starter: ["function branchPercent(branches) {", "  return 100;", "}"],
      tests: [
        ["branchPercent([[3, 1]])", "100"],
        ["branchPercent([[3, 0]])", "50"],
        ["branchPercent([[2, 0], [0, 0]])", "25"],
        ["branchPercent([[1, 1], [1, 1], [0, 4]])", "83"],
        ["branchPercent([])", "100"],
      ],
      hint: "There are `branches.length * 2` sides. Count the numbers greater than 0 with `branches.flat().filter(...)`.",
      solution: [
        "function branchPercent(branches) {",
        "  const sides = branches.flat();",
        "  if (sides.length === 0) return 100;",
        "  const covered = sides.filter((n) => n > 0);",
        "  return Math.round(",
        "    (covered.length / sides.length) * 100,",
        "  );",
        "}",
      ],
    }),
    yourTurn({
      title: "A threshold check",
      task: 'Write `checkThresholds(summary, thresholds)`. Both are objects like `{ lines: 90, branches: 70 }`. Return an array with one message per number in `thresholds` that the summary is below, like `"branches 70 < 75"`, in the order of `thresholds`. All met: an empty array.',
      starter: [
        "function checkThresholds(summary, thresholds) {",
        "  return [];",
        "}",
      ],
      tests: [
        [
          "checkThresholds({ lines: 90, branches: 70 }, { lines: 80, branches: 75 })",
          '["branches 70 < 75"]',
        ],
        [
          "checkThresholds({ lines: 80, branches: 75 }, { lines: 80, branches: 75 })",
          "[]",
        ],
        [
          "checkThresholds({ lines: 50, branches: 40, functions: 100 }, { lines: 60, branches: 50 })",
          '["lines 50 < 60", "branches 40 < 50"]',
        ],
      ],
      hint: "Loop over `Object.entries(thresholds)`. Exactly the threshold is fine: only `summary[key] < min` fails.",
      solution: [
        "function checkThresholds(summary, thresholds) {",
        "  const failures = [];",
        "  for (const [key, min] of Object.entries(thresholds)) {",
        "    if (summary[key] < min) {",
        "      failures.push(`${key} ${summary[key]} < ${min}`);",
        "    }",
        "  }",
        "  return failures;",
        "}",
      ],
    }),
    yourTurn({
      title: "Cover every branch",
      task: "`validate` counts which branch each title takes; titles may be at most 5 characters. Add titles to the `titles` array so that every counter in `coverage()` is above 0. Include both sides of the boundary: one title of exactly 5 characters and one of 6.",
      starter: [
        "function validate(title, hits) {",
        "  if (!title) { hits.empty++; return; }",
        "  if (title.length > 5) { hits.long++; return; }",
        "  hits.ok++;",
        "}",
        'const titles = ["Milk"];',
        "function coverage() {",
        "  const hits = { empty: 0, long: 0, ok: 0 };",
        "  for (const t of titles) validate(t, hits);",
        "  return hits;",
        "}",
      ],
      tests: [
        ["Object.values(coverage()).every((n) => n > 0)", "true"],
        ["titles.some((t) => t.length === 5)", "true"],
        ["titles.some((t) => t.length === 6)", "true"],
      ],
      hint: 'An empty string takes the first branch. `"Bread"` has 5 characters; `"Butter"` has 6.',
      solution: [
        "function validate(title, hits) {",
        "  if (!title) { hits.empty++; return; }",
        "  if (title.length > 5) { hits.long++; return; }",
        "  hits.ok++;",
        "}",
        'const titles = ["Milk", "", "Bread", "Butter"];',
        "function coverage() {",
        "  const hits = { empty: 0, long: 0, ok: 0 };",
        "  for (const t of titles) validate(t, hits);",
        "  return hits;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Code coverage cheat sheet", [
      [
        "Code coverage",
        "What ran during the tests, as percentages.",
        "npx vitest run --coverage",
      ],
      [
        "Provider",
        "The package that does the counting.",
        "npm install -D @vitest/coverage-v8",
      ],
      ["Statements and lines", "Did this code run at all?", "Lines 100%"],
      [
        "Branch coverage",
        "Did each side of every if, ?:, ?? and && run?",
        'if (!title) needs "" and "Milk"',
      ],
      ["Uncovered lines", "Your to-do list: judge each one.", "Uncovered: 15"],
      [
        "HTML report",
        "Each line coloured by whether it ran.",
        "coverage/index.html",
      ],
      [
        "Coverage threshold",
        "Fails the run when coverage drops below it.",
        "thresholds: { branches: 75 }",
      ],
      [
        "Not a proof",
        "Code can run without any expect checking it.",
        "100% with no assertions passes",
      ],
    ]),
    quickCheck(
      "A team sets a branch threshold of 75%. Today they're at 78%. Someone adds an untested error path and branches drop to 73%. What happens?",
      [
        "Nothing: coverage is only a report",
        "The coverage run fails until a test covers it",
        "Vitest writes the missing test",
      ],
      1,
      "Below the threshold, vitest run --coverage exits with an error, so the run fails locally and in CI. A test for the new error path brings branches back above 75%.",
    ),
  ),
);
