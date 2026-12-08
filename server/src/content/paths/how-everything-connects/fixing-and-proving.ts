import {
  analogy,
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

// Fixing it and proving it: fix the cause, asking why, a bug to fix (the
// blank note), the bug step by step, fix it at the right layer, the
// regression test first, a regression test taken apart, the lowest layer
// that shows it, an API regression test, proving the fix, mistakes,
// practice and a recap.
export const fixingAndProvingModule = moduleLesson(
  "fixing-and-proving",
  "Fixing it and proving it",
  45,
  [
    "Keep asking why until you reach the root cause, not just the layer that shows it.",
    "Fix a bug in the layer whose job it is, not where it's easiest to hide.",
    "Write a regression test first, watch it fail, then fix the code and watch it pass.",
    "Pick the lowest layer of test that shows the bug: unit, API, component or browser.",
    "Prove a fix: the test, the whole suite, the reproduction by hand, and CI.",
  ],

  part(
    "cause",
    "Fix the cause, not the symptom",
    explain(
      "Once you know the layer, you still have to find the exact thing to change. The [[root-cause|root cause]] is the first thing that went wrong; everything else followed from it. A fix there makes the whole chain disappear. A fix anywhere later only hides one symptom, and the bug comes back somewhere else, often in a worse place.",
    ),
    analogy(
      "A smoke alarm keeps going off. Taking its battery out stops the noise. Finding the burning toast stops the smoke.",
    ),
    keyPoints(
      "Root cause: the first wrong step, the one the rest followed.",
      "A symptom fix hides one place it shows. The bug stays.",
      "A root-cause fix stops every symptom at once.",
    ),
  ),

  part(
    "blank-note",
    "A bug to fix: the blank note",
    explain(
      "Suppose someone “simplifies” `validateNote` to `if (!body?.title) return \"Title is required\";`. Reproduction: type three spaces as the title and click Save. A card with no title appears, and it's still there after a refresh. The form's `required` doesn't help: three spaces aren't empty to the browser.",
    ),
    keyPoints(
      "Why a blank card? Its title is an empty string.",
      "Why stored empty? The controller saved `title.trim()` of three spaces.",
      "Why allowed? validateNote passed it.",
      'Why? It checks the title before trimming, and `"   "` is truthy.',
    ),
    inTheNotesApp(
      'The real `validateNote` trims first, then checks: `typeof body?.title === "string" ? body.title.trim() : ""`. The bug here is planted.',
      { fileId: "backend/src/validation/noteValidation.js" },
    ),
  ),

  part(
    "bug-trace",
    "The bug, step by step",
    explain(
      "Here is the planted check run on the reproduction's input. Watch the title get past the check while it still has its spaces, then turn empty when the controller trims it. The check and the save looked at two different titles.",
    ),
    trace(
      "Three spaces get through",
      [
        "function validateNote(body) {",
        "  if (!body.title) {",
        '    return "Title is required";',
        "  }",
        "}",
        'const body = { title: "   " };',
        "const error = validateNote(body);",
        "const saved = body.title.trim();",
        "console.log(error, saved.length);",
      ],
      [
        {
          line: 6,
          note: "The request body: three spaces.",
          vars: [
            ["validateNote", "ƒ validateNote(body)"],
            ["body", '{ title: "   " }'],
          ],
        },
        {
          line: 2,
          note: '`!"   "` is false: a string with spaces is truthy, so the check passes.',
          vars: [["body", '{ title: "   " }']],
          stack: ["validateNote"],
        },
        {
          line: 7,
          note: "No error returned, so the controller goes on to save.",
          vars: [
            ["validateNote", "ƒ validateNote(body)"],
            ["body", '{ title: "   " }'],
            ["error", "undefined"],
          ],
        },
        {
          line: 8,
          note: "The controller trims: the title it stores is empty.",
          vars: [
            ["validateNote", "ƒ validateNote(body)"],
            ["body", '{ title: "   " }'],
            ["error", "undefined"],
            ["saved", '""'],
          ],
        },
        {
          line: 9,
          note: "No error, and a title of length 0. The root cause: checking before trimming.",
          vars: [
            ["validateNote", "ƒ validateNote(body)"],
            ["body", '{ title: "   " }'],
            ["error", "undefined"],
            ["saved", '""'],
          ],
          output: "undefined 0",
        },
      ],
    ),
  ),

  part(
    "right-layer",
    "Fix it at the right layer",
    explain(
      "Each rule has one layer whose job it is. “A note needs a title” belongs to the server, because anyone can send a request without your form. You could also trim in `NoteForm`, or hide blank cards in `Dashboard`, but the API would still store blank notes. Fix it in `validateNote`. Browser checks are a nice extra for speed, never the guard.",
    ),
    reference("Whose job is it?", [
      [
        "A note needs a title",
        "The server: validateNote. The form only helps.",
        "if (!title) return …",
      ],
      [
        "Only my own notes",
        "The SQL: every query has user_id = $n.",
        "WHERE id = $1 AND user_id = $2",
      ],
      [
        "Who is logged in",
        "requireAuth, from the cookie.",
        "req.user = { id: payload.sub }",
      ],
      [
        "The new note shows",
        "React state, from the server's response.",
        "addNote(note)",
      ],
      [
        "The shape sent",
        "The browser's API code, to match the contract.",
        "createNote({ title, content })",
      ],
    ]),
    quickCheck(
      "Blank notes are being saved. Which fix is at the right layer?",
      [
        "Hide notes with an empty title in Dashboard",
        "Trim and check the title in validateNote",
        "Add `minLength` to the title input",
      ],
      1,
      "The rule protects what's stored, so it belongs on the server, which every request passes through. The other two only change one screen; a request from anywhere else would still save a blank note.",
    ),
  ),

  part(
    "test-first",
    "The regression test comes first",
    explain(
      "A [[regression-test|regression test]] guards a fixed bug so it can never quietly come back (a [[regression|regression]]). Write it **before** the fix, from the reproduction. Run it and watch it fail: that proves it really catches the bug. Then fix the code and watch it pass. A test you never saw fail might not test anything.",
    ),
    keyPoints(
      "1. Turn the reproduction into a test.",
      "2. Run it: red. It catches the bug.",
      "3. Fix the root cause.",
      "4. Run it: green. Then run every other test too.",
    ),
    inTheNotesApp(
      'The real tests already check `{ title: "   " }` in an `it.each` list, so the planted bug above would turn them red at once.',
      { fileId: "backend/src/validation/noteValidation.test.js" },
    ),
  ),

  part(
    "anatomy",
    "A regression test taken apart",
    explain(
      "A good regression test is small and reads like the bug report. Its name says what must never happen again, its input is the reproduction's input, and it checks exactly the result the bug got wrong.",
    ),
    anatomy(
      "The blank-note bug as a test",
      [
        'it("rejects a title of only spaces", () => {',
        '  expect(validateNote({ title: "   " }))',
        '    .toBe("Title is required");',
        "});",
      ],
      [
        [
          '"rejects a title of only spaces"',
          "the name",
          "The rule, in words. If it ever fails, the name tells you which bug is back.",
        ],
        [
          'validateNote({ title: "   " })',
          "the input",
          "Straight from the reproduction: three spaces.",
        ],
        [
          '.toBe("Title is required")',
          "the check",
          "What the buggy code got wrong: it returned undefined.",
        ],
      ],
    ),
  ),

  part(
    "lowest-layer",
    "Test at the lowest layer that shows it",
    explain(
      "Put the test as low as it can go while it still shows the bug. Lower tests are faster and point at one spot when they fail. The blank note was one function's logic, so a unit test is enough. A bug in how layers fit together, such as a query, a missing middleware or a wrong status, needs an API test. Only a bug between browser and server needs a browser test.",
    ),
    reference("Where the regression test goes", [
      [
        "Unit test",
        "One function's logic was wrong.",
        "validateNote accepts spaces",
      ],
      [
        "API test",
        "Route, middleware and SQL didn't fit together.",
        "LIMIT 20 in listNotes",
      ],
      [
        "Component test",
        "What a component shows or sends was wrong.",
        "NoteForm didn't show the error",
      ],
      [
        "Browser test",
        "Only shows with a real browser and server.",
        "cookie not sent through the proxy",
      ],
    ]),
    inTheNotesApp(
      "`NoteForm.test.jsx` mocks `createNote` and checks the form shows the error and keeps the text: a component-level guard, no server needed.",
      { fileId: "frontend/src/components/NoteForm.test.jsx" },
    ),
  ),

  part(
    "api-test",
    "An API regression test",
    explain(
      "The vanishing oldest note from the last lesson lived in the SQL, so no unit test can see it: it needs a real query against a real database. Add it to `notes.test.js` beside the other API tests, using the same `pool`, `cookieFor` and Ana from the fixtures. With `LIMIT 20` it fails with 20; without it, 21.",
    ),
    code(
      "js",
      "21 notes in, 21 notes out",
      [
        'it("lists all 21 notes", async () => {',
        "  for (let i = 1; i <= 21; i++) {",
        "    await pool.query(",
        "      `INSERT INTO notes (user_id, title)",
        "       VALUES ($1, $2)`,",
        "      [ana, `Note ${i}`],",
        "    );",
        "  }",
        "  const res = await request(app)",
        '    .get("/api/notes")',
        '    .set("Cookie", cookieFor(ana));',
        "  expect(res.status).toBe(200);",
        "  expect(res.body).toHaveLength(21);",
        "});",
      ],
      {
        2: "the reproduction: more than 20 notes",
        11: "logged in as Ana",
        13: "the exact thing the bug got wrong",
      },
    ),
    inTheNotesApp(
      "The real API tests: supertest against `createApp()` and the `notes_test` database, reset before every test.",
      { fileId: "backend/src/routes/notes.test.js" },
    ),
  ),

  part(
    "proving",
    "Proving the fix",
    explain(
      "Green on your new test is the start, not the end. Run the whole suite: a fix in `validateNote` could break an update test. Then do the reproduction by hand once more, in the real app, and look at the boundaries again. Finally commit the test with the fix, so CI runs it on every pull request from now on.",
    ),
    keyPoints(
      "New test: red before the fix, green after.",
      "All tests: still green, nothing else broke.",
      "By hand: the reproduction no longer reproduces.",
      "One commit: the fix and its test together, then CI.",
    ),
    code(
      "bash",
      "The fix and its test, together",
      [
        "cd backend && npm test",
        "git add src/validation",
        'git commit -m "fix(api): trim title first"',
      ],
      { 1: "the whole suite", 3: "a fix commit, with the test inside" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "A test that never failed",
      wrong: [
        'it("requires a title", () => {',
        '  expect(validateNote({ title: "" }))',
        '    .toBe("Title is required");',
        "});",
      ],
      problem:
        "It passes on the buggy code too: an empty string was always rejected. It doesn't guard this bug.",
      right: [
        'it("rejects only spaces", () => {',
        '  expect(validateNote({ title: "   " }))',
        '    .toBe("Title is required");',
        "});",
      ],
      why: "Run the new test before the fix. If it's already green, it isn't testing the bug.",
    }),
    mistake({
      title: "Fixing it only in the browser",
      language: "jsx",
      wrong: [
        "// NoteForm.jsx",
        "await createNote({",
        "  title: title.trim(),",
        "  content,",
        "});",
      ],
      problem:
        "Any other client, or a request sent by hand, still stores blank notes. The server still trusts its input.",
      right: [
        "// noteValidation.js",
        "const title = typeof body?.title ===",
        '  "string" ? body.title.trim() : "";',
        'if (!title) return "Title is required";',
      ],
      why: "The server is the one layer every request passes through, so its rules are the guard.",
    }),
    mistake({
      title: "Testing too high",
      wrong: [
        "// browser test: start both servers,",
        "// log in, type spaces, click Save,",
        "// look for an error on the page",
      ],
      problem:
        "Slow, needs everything running, and when it fails it doesn't say which layer broke.",
      right: [
        'expect(validateNote({ title: "   " }))',
        '  .toBe("Title is required");',
      ],
      why: "The bug was one function's logic, so a unit test shows it in milliseconds and points at that function.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Fix the root cause",
      task: 'This `validateNote` checks the title before trimming it. Fix it: if `body.title` isn\'t a string, or is empty after trimming, return `"Title is required"`. If the trimmed title is over 100 characters, return `"Title must be at most 100 characters"`. Otherwise return nothing.',
      starter: [
        "function validateNote(body) {",
        "  if (!body.title) {",
        '    return "Title is required";',
        "  }",
        "  if (body.title.length > 100) {",
        '    return "Title must be at most 100 characters";',
        "  }",
        "}",
      ],
      tests: [
        ['validateNote({ title: "   " })', '"Title is required"'],
        ['validateNote({ title: "Milk" })', "undefined"],
        ["validateNote({ title: 42 })", '"Title is required"'],
        [
          'validateNote({ title: "a".repeat(101) })',
          '"Title must be at most 100 characters"',
        ],
        ['validateNote({ title: " " + "a".repeat(100) + " " })', "undefined"],
      ],
      hint: 'Make the trimmed title first: `typeof body.title === "string" ? body.title.trim() : ""`. Then check that, not `body.title`.',
      solution: [
        "function validateNote(body) {",
        "  const title =",
        '    typeof body.title === "string"',
        "      ? body.title.trim()",
        '      : "";',
        '  if (!title) return "Title is required";',
        "  if (title.length > 100) {",
        '    return "Title must be at most 100 characters";',
        "  }",
        "}",
      ],
    }),
    yourTurn({
      title: "Does the test prove it?",
      task: '`test(fn)` runs a regression test against a version of the code and returns true if it passes. Write `judge(test, buggy, fixed)`. Return `"broken"` if it fails on `fixed`, `"never fails"` if it passes on `buggy` too, and `"proves it"` if it fails on `buggy` and passes on `fixed`.',
      starter: [
        "function judge(test, buggy, fixed) {",
        '  return test(fixed) ? "proves it" : "broken";',
        "}",
      ],
      tests: [
        [
          'judge((fn) => fn("   ") === false, (t) => t.length > 0, (t) => t.trim().length > 0)',
          '"proves it"',
        ],
        [
          'judge((fn) => fn("") === false, (t) => t.length > 0, (t) => t.trim().length > 0)',
          '"never fails"',
        ],
        [
          'judge((fn) => fn("Milk") === false, (t) => t.length > 0, (t) => t.trim().length > 0)',
          '"broken"',
        ],
      ],
      hint: "Check `fixed` first: a test that fails on the fix is broken. Then a test that also passes on `buggy` never catches the bug.",
      solution: [
        "function judge(test, buggy, fixed) {",
        '  if (!test(fixed)) return "broken";',
        '  if (test(buggy)) return "never fails";',
        '  return "proves it";',
        "}",
      ],
    }),
    yourTurn({
      title: "The lowest test that shows it",
      task: 'Write `lowestTest(layers)`. `layers` lists the parts a bug needs to show up. If it includes `"browser"`, return `"browser"`. Else if it includes `"route"` or `"sql"`, return `"api"`. Else if it includes `"component"`, return `"component"`. Otherwise return `"unit"`.',
      starter: ["function lowestTest(layers) {", '  return "browser";', "}"],
      tests: [
        ['lowestTest(["function"])', '"unit"'],
        ['lowestTest(["route", "sql"])', '"api"'],
        ['lowestTest(["component"])', '"component"'],
        ['lowestTest(["browser", "route"])', '"browser"'],
        ['lowestTest(["sql"])', '"api"'],
      ],
      hint: "Check from the highest layer down with `layers.includes(…)`, and return as soon as one matches.",
      solution: [
        "function lowestTest(layers) {",
        "  const has = (l) => layers.includes(l);",
        '  if (has("browser")) return "browser";',
        '  if (has("route") || has("sql")) return "api";',
        '  if (has("component")) return "component";',
        '  return "unit";',
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Fixing and proving cheat sheet", [
      [
        "Root cause",
        "The first wrong step; ask why until you reach it.",
        "checking the title before trimming",
      ],
      [
        "Right layer",
        "The layer whose job the rule is.",
        "validateNote, not Dashboard",
      ],
      [
        "Regression test",
        "Guards a fixed bug from coming back.",
        'validateNote({ title: "   " })',
      ],
      ["Red first", "Watch it fail before the fix.", "1 failed"],
      ["Then green", "Fix, and watch it pass.", "1 passed"],
      ["Unit test", "One function's logic.", "noteValidation.test.js"],
      [
        "API test",
        "Route, middleware and SQL together.",
        "notes.test.js with supertest",
      ],
      [
        "Component test",
        "What a component shows or sends.",
        "NoteForm.test.jsx",
      ],
      ["Prove it", "Whole suite, the reproduction by hand, CI.", "npm test"],
    ]),
    quickCheck(
      "Your new regression test passes on the first run, before you've changed any code. What does that tell you?",
      [
        "The bug is already fixed",
        "The test doesn't reproduce the bug",
        "The test is at the right layer",
      ],
      1,
      "The bug is still there (you just reproduced it by hand), so a test that passes isn't checking what went wrong. Change its input or its check until it fails on the buggy code, then fix the code.",
    ),
  ),
);
