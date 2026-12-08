import {
  anatomy,
  code,
  diagram,
  explain,
  analogy,
  inTheNotesApp,
  keyPoints,
  mistake,
  moduleLesson,
  part,
  quickCheck,
  reference,
  scene,
  trace,
  yourTurn,
} from "../blocks.js";

// Why test?: what a test is, checking by hand, regressions, a test taken
// apart, a homemade check step by step, the test suite and npm test, the
// testing pyramid, what tests can't tell you, the Notes App's tests,
// mistakes, practice and a recap.
export const whyTestModule = moduleLesson(
  "why-test",
  "Why test?",
  40,
  [
    "Explain what an automated test is: known input, run the code, compare with what you expect.",
    "Explain why checking by hand stops working as an app grows.",
    "Describe a regression and how a test stops it coming back.",
    "Run a project's test suite with npm test and read the result.",
    "Use the testing pyramid to choose how many tests of each size to write.",
  ],

  part(
    "what",
    "What a test is",
    explain(
      "An [[why-test|automated test]] is a small program that runs a piece of your app with an input you chose and checks the result is what you expect. If it is, the test passes. If not, it fails and tells you what came back instead. You write it once; the computer runs it as often as you like, in seconds.",
    ),
    analogy(
      "A test is like a smoke alarm. You fit it once, forget it, and it speaks up the moment something goes wrong, even in a room you weren't looking at.",
    ),
    keyPoints(
      "A test: a known input, run the code, compare with what you expect.",
      "Pass means the result matched. Fail means it didn't.",
      "Written once, run thousands of times for free.",
    ),
  ),

  part(
    "by-hand",
    "Checking by hand doesn't scale",
    explain(
      "Today you check the Notes App by hand: start it, log in, add a note, try an empty title, try a long one. That's fine for one feature. But every change can break any feature, and nobody clicks through all of them after every edit. So the checks quietly stop happening, and bugs reach users.",
    ),
    code(
      "js",
      "Checking by eye: you must know what's right every time",
      [
        'console.log(validateNote({ title: "" }));',
        "// prints: Title is required",
        "// ...is that right? You have to remember.",
      ],
      { 1: "runs the code, but checks nothing" },
    ),
    keyPoints(
      "A console.log shows a value; a test also says if it's right.",
      "Checks by hand get skipped when you're busy.",
      "A test never gets bored and never forgets a case.",
    ),
  ),

  part(
    "regression",
    "Regressions: breaking what used to work",
    explain(
      "A [[regression]] is a bug in something that used to work, brought in by a later change. You tidy one line in `validateNote` and, without noticing, a title of exactly 100 characters is now refused. The app still starts and nothing looks wrong. Watch a test catch it before anyone else sees it.",
    ),
    scene("a-test-catches-a-bug"),
    keyPoints(
      "Regressions hide in code you weren't looking at.",
      "A test for a behaviour turns red the moment it breaks.",
      "Fixed a bug? Add a test so it can't quietly come back.",
    ),
  ),

  part(
    "anatomy",
    "A test, taken apart",
    explain(
      "Here is one real-looking test for the note title rule. You'll write these with Vitest in the next step; for now, notice the three things every test has: a name that says what should happen, a call to your code, and an expectation about the result.",
    ),
    anatomy(
      "One test for validateNote",
      [
        'it("accepts 100 characters", () => {',
        '  const note = { title: "a".repeat(100) };',
        "  expect(validateNote(note)).toBeUndefined();",
        "});",
      ],
      [
        [
          '"accepts 100 characters"',
          "the name",
          "A sentence about the behaviour. It's what you read when the test fails.",
        ],
        [
          '{ title: "a".repeat(100) }',
          "the input",
          "A note whose title is exactly 100 characters: right at the limit.",
        ],
        [
          "validateNote(note)",
          "run the code",
          "Calls the real function, the same one the API uses.",
        ],
        [
          "toBeUndefined()",
          "the expectation",
          "validateNote returns nothing for a valid note. Anything else fails the test.",
        ],
      ],
    ),
  ),

  part(
    "step-by-step",
    "A homemade check, step by step",
    explain(
      "A test is just code that compares. This `check` function does what a test tool does at heart. Someone changed `<=` to `<` in `titleOk`, and two checks run. Watch which one notices.",
    ),
    trace(
      "Two checks on a title rule with a slip in it",
      [
        "function check(name, actual, expected) {",
        "  if (actual === expected) {",
        '    return "✓ " + name;',
        "  }",
        '  return "✗ " + name + ": got " + actual;',
        "}",
        "function titleOk(title) {",
        "  return title.length < 100;",
        "}",
        'const a = check("100 ok",',
        '  titleOk("a".repeat(100)), true);',
        'const b = check("101 refused",',
        '  titleOk("a".repeat(101)), false);',
        "console.log(a);",
        "console.log(b);",
      ],
      [
        {
          line: 10,
          note: "The first check. Before check runs, its arguments are worked out, so titleOk is called first.",
          vars: [
            ["check", "ƒ check(name, actual, expected)"],
            ["titleOk", "ƒ titleOk(title)"],
          ],
        },
        {
          line: 8,
          note: "100 < 100 is false. The slip: a 100-character title should be fine.",
          vars: [["title", '"aaaa…" (100 a\'s)']],
          stack: ["titleOk"],
        },
        {
          line: 2,
          note: "check compares: false is not true.",
          vars: [
            ["name", '"100 ok"'],
            ["actual", "false"],
            ["expected", "true"],
          ],
          stack: ["check"],
        },
        {
          line: 5,
          note: "So it reports a failure, with what it got.",
          vars: [
            ["name", '"100 ok"'],
            ["actual", "false"],
            ["expected", "true"],
          ],
          stack: ["check"],
        },
        {
          line: 12,
          note: "The second check: a 101-character title.",
          vars: [
            ["check", "ƒ check(name, actual, expected)"],
            ["titleOk", "ƒ titleOk(title)"],
            ["a", '"✗ 100 ok: got false"'],
          ],
        },
        {
          line: 3,
          note: "101 < 100 is false, and false is expected: this one passes.",
          vars: [
            ["name", '"101 refused"'],
            ["actual", "false"],
            ["expected", "false"],
          ],
          stack: ["check"],
        },
        {
          line: 14,
          note: "The failure names the exact case that broke.",
          vars: [
            ["check", "ƒ check(name, actual, expected)"],
            ["titleOk", "ƒ titleOk(title)"],
            ["a", '"✗ 100 ok: got false"'],
            ["b", '"✓ 101 refused"'],
          ],
          output: "✗ 100 ok: got false",
        },
        {
          line: 15,
          note: "Only a check right at the limit caught the slip. 101 alone would have passed.",
          vars: [
            ["check", "ƒ check(name, actual, expected)"],
            ["titleOk", "ƒ titleOk(title)"],
            ["a", '"✗ 100 ok: got false"'],
            ["b", '"✓ 101 refused"'],
          ],
          output: "✓ 101 refused",
        },
      ],
    ),
  ),

  part(
    "suite",
    "The test suite and npm test",
    explain(
      "All of a project's tests together are its [[test-suite|test suite]]. One command runs them all: `npm test`. In the Notes App that script runs Vitest, which finds every `*.test.js` file and prints one line per file and a summary. Green means every test passed. Run it before every commit.",
    ),
    code(
      "bash",
      "Running the backend's suite",
      [
        "$ npm test",
        "",
        " ✓ src/validation/noteValidation.test.js",
        " ✓ src/routes/notes.test.js",
        "",
        " Test Files  2 passed (2)",
        "      Tests  16 passed (16)",
      ],
      {
        1: 'runs the "test" script: vitest run',
        6: "every file green",
        7: "every single test green",
      },
    ),
    inTheNotesApp(
      'The backend\'s `"test": "vitest run"` script is what `npm test` runs.',
      { fileId: "backend/package.json" },
    ),
  ),

  part(
    "pyramid",
    "The testing pyramid",
    explain(
      "Tests come in three sizes. Small ones check one function in milliseconds. Middle ones send real requests to the API with a real database. Big ones drive the whole app in a browser, like a user, and take seconds each. The [[testing-pyramid|testing pyramid]] says: many small, some middle, a few big.",
    ),
    diagram([
      ["Unit", "many · one function · ms"],
      ["Integration", "some · API + database"],
      ["End-to-end", "few · browser · seconds"],
    ]),
    keyPoints(
      "Low tests are fast and point at the broken line.",
      "High tests are slow but prove a whole journey works.",
      "Put each check as low as it can go.",
    ),
    quickCheck(
      "You want to check that a title of 101 characters is refused. Which kind of test fits best?",
      [
        "A browser test that types 101 characters",
        "A small test that calls validateNote directly",
        "No test: check it by hand once",
      ],
      1,
      "The rule lives in one function, so a small test that calls it runs in milliseconds and points straight at it. A browser test would also catch it, but slowly and without saying where.",
    ),
  ),

  part(
    "limits",
    "What tests can't tell you",
    explain(
      "A passing test proves one thing: for this input, the code gave this result. It can't spot cases nobody wrote, and a test with a wrong expectation happily passes wrong code. Tests also cost time to write and keep up to date. So test the rules that matter and the places bugs like to hide, not every line.",
    ),
    keyPoints(
      "Green means the cases you wrote pass, not that there are no bugs.",
      "A test is only as good as its expectation.",
      "Tests are code too: keep them short and clear.",
    ),
  ),

  part(
    "notes-app",
    "The Notes App's tests",
    explain(
      "The Notes App has three test files: unit tests for `validateNote`, API tests that send requests to the real app with a separate test database, and a component test for the note form. It has no browser tests and no CI workflow of its own: you run `npm test` yourself. Later steps show what those would look like.",
    ),
    inTheNotesApp(
      "noteValidation.test.js checks valid notes pass and empty, missing or too-long titles fail.",
      { fileId: "backend/src/validation/noteValidation.test.js" },
    ),
    inTheNotesApp(
      "notes.test.js sends real requests to the app and checks one user can't touch another's notes.",
      { fileId: "backend/src/routes/notes.test.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Checking by eye",
      wrong: ['console.log(validateNote({ title: "" }));'],
      problem:
        "It prints a value, but nothing fails if the value is wrong. You must read and judge it every time.",
      right: [
        'expect(validateNote({ title: "" }))',
        '  .toBe("Title is required");',
      ],
      why: "The expected value is written down once, and the test fails by itself when the result changes.",
    }),
    mistake({
      title: "Fixing a bug without a test",
      wrong: ["// fixed: < became <=", "// (no test added)"],
      problem:
        "Nothing stops the same slip coming back in the next tidy-up: a regression nobody notices.",
      right: [
        'it("accepts 100 characters", () => {',
        "  expect(validateNote({",
        '    title: "a".repeat(100),',
        "  })).toBeUndefined();",
        "});",
      ],
      why: "A test for the bug fails before the fix and passes after, and guards that line from then on.",
    }),
    mistake({
      title: "Testing everything through the browser",
      wrong: ["// 200 browser tests", "// the suite takes 40 minutes"],
      problem:
        "Slow suites get skipped, and a failure says “something broke” without saying where.",
      right: ["// 150 unit, 40 API, 10 browser", "// most run in seconds"],
      why: "Follow the pyramid: check rules with fast small tests, and keep browser tests for the main journeys.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "A check that reports",
      task: 'Write `check(name, actual, expected)`. If `actual === expected`, return `"✓ "` plus the name. Otherwise return `"✗ "`, the name, `": expected "`, the expected value, `", got "` and the actual value, e.g. `"✗ empty: expected true, got false"`.',
      starter: [
        "function check(name, actual, expected) {",
        '  return "✓ " + name;',
        "}",
      ],
      tests: [
        ['check("adds", 1 + 1, 2)', '"✓ adds"'],
        ['check("empty", false, true)', '"✗ empty: expected true, got false"'],
        ['check("trim", " a".trim(), "a")', '"✓ trim"'],
        ['check("len", "ab".length, 3)', '"✗ len: expected 3, got 2"'],
      ],
      hint: "Compare with `===` first. When they differ, build the message by joining the strings with `+`.",
      solution: [
        "function check(name, actual, expected) {",
        '  if (actual === expected) return "✓ " + name;',
        '  return "✗ " + name + ": expected " + expected +',
        '    ", got " + actual;',
        "}",
      ],
    }),
    yourTurn({
      title: "Run a whole suite",
      task: "Write `runSuite(tests)`. Each test is `{ name, actual, expected }`. Return `{ passed, failed }`: `passed` is how many had `actual === expected`, and `failed` is the list of names of the ones that didn't, in order.",
      starter: [
        "function runSuite(tests) {",
        "  return { passed: tests.length, failed: [] };",
        "}",
      ],
      tests: [
        [
          'runSuite([{ name: "a", actual: 1, expected: 1 }, { name: "b", actual: 2, expected: 3 }])',
          '{ passed: 1, failed: ["b"] }',
        ],
        ["runSuite([])", "{ passed: 0, failed: [] }"],
        [
          'runSuite([{ name: "x", actual: "", expected: "" }, { name: "y", actual: false, expected: true }, { name: "z", actual: 0, expected: null }])',
          '{ passed: 1, failed: ["y", "z"] }',
        ],
      ],
      hint: "Start with `passed = 0` and `failed = []`. Loop over the tests: add 1 or push the name.",
      solution: [
        "function runSuite(tests) {",
        "  let passed = 0;",
        "  const failed = [];",
        "  for (const t of tests) {",
        "    if (t.actual === t.expected) passed++;",
        "    else failed.push(t.name);",
        "  }",
        "  return { passed, failed };",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Why test? cheat sheet", [
      [
        "Automated test",
        "Runs code with a known input and compares the result.",
        "expect(validateNote(note)).toBeUndefined()",
      ],
      ["Pass / fail", "Result matched / didn't match the expectation."],
      [
        "Regression",
        "Something that worked breaks after a later change.",
        "< 100 instead of <= 100",
      ],
      [
        "Test suite",
        "All the project's tests, run with one command.",
        "npm test",
      ],
      [
        "Testing pyramid",
        "Many small tests, some API tests, few browser tests.",
      ],
      ["Bug fix", "Add a test that fails before the fix and passes after."],
      ["Limits", "Green covers only the cases you wrote."],
    ]),
    quickCheck(
      "Last month you fixed a bug where 100-character titles were refused, and added a test for it. Today a teammate's tidy-up brings the bug back. What happens?",
      [
        "Users find it next week",
        "The test fails when they run npm test",
        "The app refuses to start",
      ],
      1,
      "That test checks exactly the behaviour that broke, so it turns red as soon as the suite runs. That's the point of adding a test with every bug fix: the regression can't slip back unnoticed.",
    ),
  ),
);
