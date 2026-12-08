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

// Your first unit tests: what a unit is, the test runner, a test file taken
// apart, test cases and their names, how a runner runs a case (step by
// step), reading a failure, watch mode and focusing, code that's easy to
// test, the Notes App's validateNote tests, mistakes, practice and a recap.
export const unitTestsModule = moduleLesson(
  "unit-tests",
  "Your first unit tests",
  45,
  [
    "Explain what a unit test checks and why it needs no server or database.",
    "Set up Vitest as a project's test runner and run it with npm test.",
    "Write a test file with describe, it and expect.",
    "Name each test case as a sentence about one behaviour.",
    "Read a failing test's output to find what broke.",
  ],

  part(
    "unit",
    "What a unit is",
    explain(
      "A [[unit-test|unit test]] checks one small piece of code on its own, usually one function. It calls the function with an input and checks what comes back. No server starts and no database is touched, so it runs in milliseconds and, when it fails, points straight at that one function.",
    ),
    keyPoints(
      "One function, called directly with an input you chose.",
      "No server, no database, no network: milliseconds each.",
      "A failure points at one function, not the whole app.",
      "Best for rules: validation, formatting, calculations.",
    ),
  ),

  part(
    "runner",
    "The test runner",
    explain(
      "A [[test-runner|test runner]] finds your test files, runs every test in them and prints which passed. The Notes App uses Vitest, which comes from the same team as Vite and works the same way as Jest. Install it as a dev dependency and point the `test` script at it.",
    ),
    code(
      "bash",
      "Adding Vitest to a project",
      ["$ npm install --save-dev vitest"],
      { 1: "only needed while developing" },
    ),
    code(
      "json",
      "package.json",
      ['"scripts": {', '  "test": "vitest run"', "}"],
      { 2: "npm test runs every test once, then stops" },
    ),
    keyPoints(
      "Vitest finds files named *.test.js (and .jsx, .ts…).",
      "Put the test next to the code: noteValidation.test.js.",
      "vitest run: once. vitest alone: watch mode.",
    ),
  ),

  part(
    "anatomy",
    "A test file, taken apart",
    explain(
      "A test file imports `describe`, `it` and `expect` from Vitest, and the code it tests. `describe` groups related tests under a name. Each `it` is one test. Inside, you call your code and use `expect` to say what the result should be.",
    ),
    code(
      "js",
      "The top of a test file",
      [
        'import { describe, expect, it } from "vitest";',
        "import { validateNote }",
        '  from "./noteValidation.js";',
      ],
      {
        1: "the test tools",
        2: "the code being tested",
      },
    ),
    anatomy(
      "One test inside a group",
      [
        'describe("validateNote", () => {',
        '  it("requires a title", () => {',
        "    const error = validateNote({});",
        '    expect(error).toBe("Title is required");',
      ],
      [
        [
          'describe("validateNote"',
          "the group",
          "Names what's being tested. Failures print it before the test's name.",
        ],
        [
          'it("requires a title"',
          "one test",
          "Reads as a sentence: “validateNote requires a title”.",
        ],
        ["validateNote({})", "call the unit", "A note with no title at all."],
        ["expect(error)", "the actual value", "What the code really returned."],
        [
          'toBe("Title is required")',
          "the expectation",
          "If error is anything else, the test fails and shows both values.",
        ],
      ],
    ),
  ),

  part(
    "cases",
    "Test cases and their names",
    explain(
      "Each `it(…)` is one [[test-case|test case]]: one behaviour, one name. Write the name as what the code should do, so a failure reads like a sentence: “validateNote › rejects a title of 101 characters”. A test with a vague name like “works” tells you nothing when it turns red.",
    ),
    code(
      "js",
      "One behaviour per case",
      [
        'describe("validateNote", () => {',
        '  it("accepts a note with a title", () => {',
        "    expect(validateNote({",
        '      title: "Shopping",',
        "    })).toBeUndefined();",
        "  });",
        "",
        '  it("requires a title", () => {',
        '    expect(validateNote({ title: "" }))',
        '      .toBe("Title is required");',
        "  });",
        "});",
      ],
      {
        2: "the happy path",
        8: "a separate case for a separate rule",
      },
    ),
    keyPoints(
      "One case, one behaviour.",
      "Name it with what should happen, not how.",
      "Each case passes or fails on its own.",
    ),
  ),

  part(
    "how-it-runs",
    "How a runner runs a case",
    explain(
      "There's no magic in `it` and `expect`. A failed `expect` throws an error. `it` runs your test function inside `try`: if it finishes, the test passed; if anything throws, it failed. Here's a tiny version, running one passing and one failing case.",
    ),
    trace(
      "A tiny it and toBe",
      [
        "function it(name, fn) {",
        "  try {",
        "    fn();",
        '    console.log("✓ " + name);',
        "  } catch (err) {",
        '    console.log("✗ " + name,',
        "      err.message);",
        "  }",
        "}",
        "function toBe(actual, expected) {",
        "  if (actual !== expected)",
        '    throw new Error("got " + actual);',
        "}",
        'it("trims", () => toBe(" a ".trim(), "a"));',
        'it("counts", () => toBe("ab".length, 3));',
      ],
      [
        {
          line: 14,
          note: "The first case. Its test function is passed to it, not run yet.",
          vars: [
            ["it", "ƒ it(name, fn)"],
            ["toBe", "ƒ toBe(actual, expected)"],
          ],
        },
        {
          line: 3,
          note: "it calls the test function inside try.",
          vars: [
            ["name", '"trims"'],
            ["fn", "ƒ () => toBe(…)"],
          ],
          stack: ["it"],
        },
        {
          line: 11,
          note: '" a ".trim() is "a", the same as expected. No throw.',
          vars: [
            ["actual", '"a"'],
            ["expected", '"a"'],
          ],
          stack: ["it", "fn", "toBe"],
        },
        {
          line: 4,
          note: "fn finished without throwing, so the case passed.",
          vars: [
            ["name", '"trims"'],
            ["fn", "ƒ () => toBe(…)"],
          ],
          stack: ["it"],
          output: "✓ trims",
        },
        {
          line: 11,
          note: "The second case: 2 is not 3.",
          vars: [
            ["actual", "2"],
            ["expected", "3"],
          ],
          stack: ["it", "fn", "toBe"],
        },
        {
          line: 12,
          note: "toBe throws. The rest of fn is skipped.",
          vars: [
            ["actual", "2"],
            ["expected", "3"],
          ],
          stack: ["it", "fn", "toBe"],
        },
        {
          line: 6,
          note: "it catches the error, so the next case still runs. Vitest does the same.",
          vars: [
            ["name", '"counts"'],
            ["fn", "ƒ () => toBe(…)"],
            ["err", 'Error("got 2")'],
          ],
          stack: ["it"],
          output: "✗ counts got 2",
        },
      ],
    ),
    quickCheck(
      "A test calls three `expect`s in a row, and the first one fails. What happens to the other two?",
      [
        "They still run and are reported",
        "They don't run: the failed expect threw",
        "The whole suite stops",
      ],
      1,
      "A failed expect throws, which ends that test function at once. The runner catches it, marks the case failed and moves on to the next case, but the rest of that case never ran.",
    ),
  ),

  part(
    "failure",
    "Reading a failure",
    explain(
      "When a case fails, Vitest prints the group and test names, the expected and received values side by side, and the file and line of the `expect`. Read it top to bottom: which behaviour, what you wanted, what you got, where. Most of the time that's enough to see the bug without a debugger.",
    ),
    code(
      "bash",
      "A failing case in the terminal",
      [
        " FAIL  noteValidation.test.js >",
        "   validateNote > limits the title",
        "AssertionError: expected 'Title must…'",
        "  to be undefined",
        "",
        " ❯ noteValidation.test.js:23:5",
        "",
        " Tests  1 failed | 8 passed (9)",
      ],
      {
        2: "the describe and it names",
        3: "what the code actually returned",
        6: "the line of the expect that failed",
        8: "one red, the rest still green",
      },
    ),
  ),

  part(
    "watch",
    "Watch mode and focusing",
    explain(
      "While you work, run `npx vitest` with no `run`: it stays open and re-runs the affected tests each time you save. To focus on one case, add `.only` (`it.only(…)`) or pass a name filter with `-t`. Never commit `.only`: the other tests in that file stop running, silently.",
    ),
    code(
      "bash",
      "Ways to run",
      ["$ npx vitest", "$ npx vitest run", '$ npx vitest run -t "title"'],
      {
        1: "watch mode: re-runs on every save",
        2: "once, the same as npm test",
        3: "only tests whose name contains title",
      },
    ),
  ),

  part(
    "testable",
    "Code that's easy to test",
    explain(
      "`validateNote` is easy to test because it's a pure function: it takes a value and returns a value, nothing else. Code tangled with `req`, `res` or the database needs a server to test. So pull rules out into small functions, as the Notes App does, and unit test those directly.",
    ),
    code(
      "js",
      "The rule, pulled out of the controller",
      [
        "// controller: needs req and res",
        "const error = validateNote(req.body);",
        "if (error) {",
        "  return res.status(400).json({ error });",
        "}",
        "",
        "// test: just a value in, a value out",
        "expect(validateNote({}))",
        '  .toBe("Title is required");',
      ],
      {
        2: "the controller only calls the rule",
        8: "the rule is tested without any request",
      },
    ),
    keyPoints(
      "Pure functions: same input, same output, nothing else.",
      "Pull rules out of handlers so you can test them alone.",
      "Hard to test is often a hint to split the code.",
    ),
  ),

  part(
    "notes-app",
    "The Notes App's unit tests",
    explain(
      "`noteValidation.test.js` sits next to the code it checks. One `describe` holds the cases: a valid note passes, a note without content passes, five kinds of missing title fail (one `it.each` runs the same case for each), a 100-character title passes and 101 fails, and too-long content fails. They need no database, so they run first and fastest.",
    ),
    inTheNotesApp(
      "The validateNote tests: one describe and a test case per rule.",
      { fileId: "backend/src/validation/noteValidation.test.js" },
    ),
    inTheNotesApp(
      "validateNote itself: a pure function that returns an error message or nothing.",
      { fileId: "backend/src/validation/noteValidation.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "A test with no expect",
      wrong: [
        'it("validates the title", () => {',
        '  validateNote({ title: "" });',
        "});",
      ],
      problem:
        "Nothing is checked, so it passes whatever validateNote returns, even if it's broken.",
      right: [
        'it("requires a title", () => {',
        '  expect(validateNote({ title: "" }))',
        '    .toBe("Title is required");',
        "});",
      ],
      why: "A test only fails when an expect fails. No expect, no test.",
    }),
    mistake({
      title: "Many behaviours in one case",
      wrong: [
        'it("works", () => {',
        "  expect(validateNote({})).toBe(/*…*/);",
        "  expect(validateNote(long)).toBe(/*…*/);",
        "  expect(validateNote(ok)).toBeUndefined();",
        "});",
      ],
      problem:
        "If the first expect fails, the others never run, and “works failed” says nothing.",
      right: [
        'it("requires a title", /*…*/);',
        'it("rejects a 101-character title", /*…*/);',
        'it("accepts a valid note", /*…*/);',
      ],
      why: "One behaviour per case: each reports on its own, and its name says what broke.",
    }),
    mistake({
      title: "Committing .only",
      wrong: ['it.only("requires a title", () => {'],
      problem:
        "Every other test in the file is skipped, and the suite still shows green.",
      right: ['it("requires a title", () => {'],
      why: "Use .only or -t while you work, then remove it before committing.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Write toBe",
      task: 'Write `toBe(actual, expected)`. If they are the same (`===`), return `true`. If not, throw an `Error` whose message is `"expected "`, the expected value, `", got "`, the actual value: e.g. `"expected 3, got 2"`.',
      starter: ["function toBe(actual, expected) {", "  return true;", "}"],
      tests: [
        ['toBe(" a ".trim(), "a")', "true"],
        [
          '(() => { try { toBe("ab".length, 3); return "no throw"; } catch (e) { return e.message; } })()',
          '"expected 3, got 2"',
        ],
        [
          '(() => { try { toBe(undefined, "x"); return "no throw"; } catch (e) { return e.message; } })()',
          '"expected x, got undefined"',
        ],
      ],
      hint: 'Use `if (actual !== expected) throw new Error("expected " + expected + ", got " + actual);` then return true.',
      solution: [
        "function toBe(actual, expected) {",
        "  if (actual !== expected) {",
        "    throw new Error(",
        '      "expected " + expected + ", got " + actual,',
        "    );",
        "  }",
        "  return true;",
        "}",
      ],
    }),
    yourTurn({
      title: "Write it",
      task: 'Write `it(name, fn)`. Call `fn()`. If it finishes, return `"✓ "` plus the name. If it throws, return `"✗ "`, the name, `": "` and the error\'s message, e.g. `"✗ counts: got 2"`. A failing test must never crash `it`.',
      starter: [
        "function it(name, fn) {",
        "  fn();",
        '  return "✓ " + name;',
        "}",
      ],
      tests: [
        ['it("passes", () => {})', '"✓ passes"'],
        [
          'it("counts", () => { throw new Error("got 2"); })',
          '"✗ counts: got 2"',
        ],
        [
          'it("trims", () => { if (" a ".trim() !== "a") throw new Error("no"); })',
          '"✓ trims"',
        ],
      ],
      hint: "Wrap `fn()` in `try { … } catch (err) { … }`. Return the pass line after `fn()` inside try, and the fail line in catch using `err.message`.",
      solution: [
        "function it(name, fn) {",
        "  try {",
        "    fn();",
        '    return "✓ " + name;',
        "  } catch (err) {",
        '    return "✗ " + name + ": " + err.message;',
        "  }",
        "}",
      ],
    }),
    yourTurn({
      title: "Make the tests pass",
      task: 'Here are the cases for `checkTitle(title)`: it returns `"Title is required"` when the title is missing or only spaces, `"Title is too long"` when the trimmed title is over 100 characters, and `undefined` otherwise. Write it so every test passes.',
      starter: [
        "function checkTitle(title) {",
        '  if (!title) return "Title is required";',
        "}",
      ],
      tests: [
        ['checkTitle("Shopping")', "undefined"],
        ['checkTitle("   ")', '"Title is required"'],
        ["checkTitle(undefined)", '"Title is required"'],
        ['checkTitle("a".repeat(100))', "undefined"],
        ['checkTitle("a".repeat(101))', '"Title is too long"'],
      ],
      hint: 'Trim first, with a fallback for a missing title: `const t = (title ?? "").trim();`. Then check empty, then length > 100.',
      solution: [
        "function checkTitle(title) {",
        '  const t = (title ?? "").trim();',
        '  if (!t) return "Title is required";',
        '  if (t.length > 100) return "Title is too long";',
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Unit tests cheat sheet", [
      [
        "Unit test",
        "One function, called directly, no server or database.",
        "expect(validateNote({})).toBe(…)",
      ],
      [
        "Test runner",
        "Finds *.test.js files, runs them, reports.",
        '"test": "vitest run"',
      ],
      [
        "describe",
        "Groups related cases under a name.",
        'describe("validateNote", () => { … })',
      ],
      [
        "it / test",
        "One test case: one behaviour, one name.",
        'it("requires a title", () => { … })',
      ],
      [
        "expect",
        "Wraps the actual value; a failed check throws.",
        'expect(error).toBe("Title is required")',
      ],
      ["npx vitest", "Watch mode: re-runs on save.", "npx vitest"],
      ["-t", "Run only tests whose name matches.", 'npx vitest run -t "title"'],
      [".only", "Focus one case while working; never commit it.", "it.only(…)"],
      [
        "Pure function",
        "Value in, value out: the easiest code to test.",
        "validateNote(body)",
      ],
    ]),
    quickCheck(
      "Which is the best name for a test case?",
      [
        '"test 1"',
        '"validateNote works"',
        '"rejects a title of 101 characters"',
      ],
      2,
      "A good name states one behaviour, so a failure reads as a sentence about what broke: “validateNote › rejects a title of 101 characters”. “works” and “test 1” say nothing when they turn red.",
    ),
  ),
);
