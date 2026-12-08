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

// What to test: beyond the happy path, arrange-act-assert taken apart,
// a checklist of edge cases, boundary values and an off-by-one step by step,
// tables of cases with it.each, one behaviour per test, behaviour not
// implementation, red-green-refactor, bugs become tests, mistakes, practice
// and a recap.
export const whatToTestModule = moduleLesson(
  "what-to-test",
  "What to test: edges and shapes",
  45,
  [
    "Shape every test as arrange, act, assert, with one behaviour per test.",
    "List the edge cases of an input: empty, missing, wrong type, too long.",
    "Test boundary values on both sides of a limit to catch off-by-one bugs.",
    "Turn a list of cases into one table-driven test with it.each.",
    "Work red, green, refactor, and start every bug fix with a failing test.",
  ],

  part(
    "happy-path",
    "Beyond the happy path",
    explain(
      "The happy path is the input everyone expects: a note titled \"Shopping\". It's the first test you write and the one least likely to find a bug, because it's the case you had in mind while coding. Bugs hide in the [[edge-case|edge cases]]: the empty title, the title of only spaces, the title one character too long.",
    ),
    keyPoints(
      "One happy-path test proves the main case works.",
      "Most bugs live at the edges, so most tests go there.",
      "Each test checks one behaviour, in three clear steps.",
    ),
  ),

  part(
    "aaa",
    "Arrange, act, assert",
    explain(
      "Nearly every test has the same shape, called [[arrange-act-assert|arrange, act, assert]]. Arrange: build the inputs. Act: call the code once. Assert: check the result. A blank line between the parts makes the shape easy to see, and one act per test means a failure points at exactly one call.",
    ),
    anatomy(
      "The three parts of one test",
      [
        'const body = { title: "a".repeat(100) };',
        "const error = validateNote(body);",
        "expect(error).toBeUndefined();",
      ],
      [
        [
          'const body = { title: "a".repeat(100) };',
          "arrange",
          "Set up the input: a title exactly 100 characters long.",
        ],
        ["validateNote(body)", "act", "Run the code under test, once."],
        [
          "expect(error).toBeUndefined()",
          "assert",
          "Check the result: 100 characters is allowed, so no error.",
        ],
      ],
    ),
    inTheNotesApp(
      'The API test "creates a note for the logged-in user" separates its request and its checks with a blank line.',
      { fileId: "backend/src/routes/notes.test.js" },
    ),
  ),

  part(
    "edge-cases",
    "Finding the edge cases",
    explain(
      "You don't have to be clever to find edge cases. Run down a checklist for each input and ask what the code does with each. For a note's title that's: missing, empty, only spaces, the wrong type, `null`, at the length limit and just over it. Each answer becomes a test.",
    ),
    reference("An edge-case checklist for one input", [
      ["Missing", "The field isn't there at all.", "validateNote({})"],
      ["Empty", "An empty string, array or object.", '{ title: "" }'],
      ["Blank", "Only spaces, tabs or newlines.", '{ title: "   " }'],
      ["Wrong type", "A number where text should be.", "{ title: 42 }"],
      [
        "Nothing",
        "null or undefined instead of a value.",
        "validateNote(null)",
      ],
      [
        "At the limit",
        "The largest allowed, and one more.",
        '"a".repeat(100), "a".repeat(101)',
      ],
      [
        "Zero and negatives",
        "For numbers: 0, -1, decimals.",
        "getNote(0), getNote(-1)",
      ],
    ]),
    quickCheck(
      "Which title is NOT an edge case for `validateNote`?",
      ['""', '"   "', '"Shopping"', "42"],
      2,
      '"Shopping" is the happy path: the normal input you expect. An empty title, a blank one and a number are the edge cases the validation exists to catch.',
    ),
  ),

  part(
    "boundaries",
    "Boundary values",
    explain(
      "Where a rule has a limit, test the [[boundary-value|boundary values]]: the last value allowed and the first one refused. A title limit of 100 means testing 100 and 101. Testing 50 and 500 would pass even if someone typed `<` instead of `<=`. Watch that slip happen below: the limit is off by one, and only the value at the boundary shows it.",
    ),
    trace(
      "An off-by-one, caught at the boundary",
      [
        "function titleOk(title) {",
        "  return title.length < 100;",
        "}",
        'const a = titleOk("a".repeat(50));',
        'const b = titleOk("a".repeat(500));',
        'const c = titleOk("a".repeat(100));',
        "console.log(a, b, c);",
      ],
      [
        {
          line: 2,
          note: "50 characters: well inside the limit. 50 < 100, so allowed. Right.",
          vars: [["title", '"aaa…" (50)']],
          stack: ["titleOk"],
        },
        {
          line: 4,
          note: "a is true, as it should be. No sign of a bug yet.",
          vars: [
            ["titleOk", "ƒ titleOk(title)"],
            ["a", "true"],
          ],
        },
        {
          line: 5,
          note: "500 characters: far over, refused. Also right. Tests far from the limit both pass.",
          vars: [
            ["titleOk", "ƒ titleOk(title)"],
            ["a", "true"],
            ["b", "false"],
          ],
        },
        {
          line: 2,
          note: "Exactly 100: the last length that should be allowed. But 100 < 100 is false.",
          vars: [["title", '"aaa…" (100)']],
          stack: ["titleOk"],
        },
        {
          line: 7,
          note: "c is false: a 100-character title is refused. Only the boundary test catches it. The fix is <=.",
          vars: [
            ["titleOk", "ƒ titleOk(title)"],
            ["a", "true"],
            ["b", "false"],
            ["c", "false"],
          ],
          output: "true false false",
        },
      ],
    ),
    keyPoints(
      "Test the last allowed value and the first refused one.",
      "Off-by-one bugs (< for <=) only show at the boundary.",
      "Values far from the limit pass either way.",
    ),
  ),

  part(
    "it-each",
    "A table of cases",
    explain(
      "Five edge cases with the same expected answer would be five nearly identical tests. `it.each` takes a list of inputs and runs the same test once per item. `%j` in the name prints each input, so a failure says exactly which case broke. Adding a case is adding one item to the list.",
    ),
    code(
      "js",
      "Every missing title, one test each",
      [
        "it.each([",
        "  {},",
        '  { title: "" },',
        '  { title: "   " },',
        "  { title: 42 },",
        "  null,",
        '])("requires a title: %j", (body) => {',
        "  expect(validateNote(body))",
        '    .toBe("Title is required");',
        "});",
      ],
      {
        2: "missing",
        4: "blank",
        6: "nothing at all",
        7: '%j prints the input, like {"title":42}',
      },
    ),
    inTheNotesApp(
      "This is the Notes App's own test: five edge cases, plus a separate test for the 100 and 101 boundary.",
      { fileId: "backend/src/validation/noteValidation.test.js" },
    ),
  ),

  part(
    "one-behaviour",
    "One behaviour per test",
    explain(
      'Give each test one behaviour and a name that says it as a sentence: "requires a title", "limits the title to 100 characters". When it fails, the name alone tells you what broke. A test named "works" that checks ten things fails with "works" and you start digging. Several asserts are fine when they check the same behaviour, like 100 and 101.',
    ),
    code(
      "js",
      "Names that read as sentences",
      [
        'describe("validateNote", () => {',
        '  it("accepts a note without content", …);',
        '  it("requires a title", …);',
        '  it("limits the title to 100 characters",',
        "    …);",
        "});",
      ],
      { 1: "what's under test", 2: "one behaviour each" },
    ),
  ),

  part(
    "behaviour",
    "Behaviour, not implementation",
    explain(
      "Test what the code does, as seen from outside: what goes in and what comes out. Don't test how it does it: which helper it calls, what its private variables hold. Then you can rewrite the inside, say replace an `if` chain with a loop, and the tests stay green as long as the behaviour is the same. That's what lets tests make changes safe.",
    ),
    quickCheck(
      "You rewrite `validateNote` to use a list of rules instead of `if`s. It returns the same messages for every input. What should happen to good tests?",
      [
        "Most fail, since the code changed",
        "They all still pass",
        "They need rewriting to match the new code",
      ],
      1,
      "Good tests only look at inputs and outputs. The outputs didn't change, so neither do the results. If tests break on a rewrite that changes no behaviour, they were testing the implementation.",
    ),
  ),

  part(
    "tdd",
    "Red, green, refactor",
    explain(
      "[[test-driven-development|Test-driven development]] turns the order around: write a test for the behaviour you want, watch it fail (red), write the least code that passes (green), then tidy up with the tests still green (refactor). Seeing it fail first proves the test can fail. Say you want a short preview of each note's content for the list.",
    ),
    diagram([
      ["Red", "write a failing test"],
      ["Green", "make it pass, simply"],
      ["Refactor", "tidy, still green"],
    ]),
    code(
      "js",
      "Red first: the test before the code (not in the Notes App)",
      [
        'it("shortens long content", () => {',
        '  expect(preview("Buy milk and eggs", 8))',
        '    .toBe("Buy milk…");',
        "});",
        "",
        "function preview(text, max) {",
        "  if (text.length <= max) return text;",
        '  return text.slice(0, max) + "…";',
        "}",
      ],
      {
        1: "written first: fails, preview doesn't exist",
        7: "short text: unchanged (the next test)",
        8: "green: just enough to pass",
      },
    ),
  ),

  part(
    "bugs",
    "Every bug becomes a test",
    explain(
      "When a bug is reported, don't fix it first. Write a test that shows it, and watch it fail: now you know you've reproduced it. Then fix the code until the test passes. The test stays in the suite, so the same bug can't come back as a [[regression]] without turning it red.",
    ),
    code(
      "js",
      "A bug report, as a test",
      [
        "// Bug: a title of exactly 100 is refused",
        'it("accepts a 100-character title", () => {',
        '  const body = { title: "a".repeat(100) };',
        "",
        "  const error = validateNote(body);",
        "",
        "  expect(error).toBeUndefined();",
        "});",
      ],
      {
        2: "red before the fix, green after",
        3: "arrange",
        5: "act",
        7: "assert",
      },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Only the happy path",
      wrong: ['expect(validateNote({ title: "Hi" }))', "  .toBeUndefined();"],
      problem:
        "Validation that accepts everything passes this test, so it proves almost nothing.",
      right: [
        'expect(validateNote({ title: "" }))',
        '  .toBe("Title is required");',
      ],
      why: "Validation exists to refuse bad input, so test the inputs it should refuse.",
    }),
    mistake({
      title: "Missing the boundary",
      wrong: [
        'titleOk("a".repeat(50)); // allowed',
        'titleOk("a".repeat(500)); // refused',
      ],
      problem:
        "Both pass with < or <=, so an off-by-one at 100 is never noticed.",
      right: [
        'titleOk("a".repeat(100)); // allowed',
        'titleOk("a".repeat(101)); // refused',
      ],
      why: "The last allowed value and the first refused one are where the limit lives.",
    }),
    mistake({
      title: "Testing the inside",
      wrong: ["expect(checkLength).toHaveBeenCalled();"],
      problem:
        "It checks which helper ran, so a harmless rewrite breaks the test even though behaviour is unchanged.",
      right: ["expect(validateNote(long))", '  .toBe("Title must…");'],
      why: "Assert on what comes out, so tests survive any rewrite that keeps behaviour.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Pass the edge cases",
      task: 'Fix `titleError(title)`. Return `"Title is required"` if `title` isn\'t a string or is blank after trimming, `"Title is too long"` if the trimmed title is over 100 characters, and `undefined` otherwise. The tests are the edge cases from this lesson.',
      starter: [
        "function titleError(title) {",
        '  if (title === "") return "Title is required";',
        "  if (title.length >= 100) {",
        '    return "Title is too long";',
        "  }",
        "}",
      ],
      tests: [
        ['titleError("Shopping")', "undefined"],
        ['titleError("   ")', '"Title is required"'],
        ["titleError(42)", '"Title is required"'],
        ["titleError(undefined)", '"Title is required"'],
        ['titleError("a".repeat(100))', "undefined"],
        ['titleError("a".repeat(101))', '"Title is too long"'],
      ],
      hint: 'Check `typeof title !== "string"` first, then trim. Compare the trimmed length with `> 100`, not `>= 100`.',
      solution: [
        "function titleError(title) {",
        '  if (typeof title !== "string")',
        '    return "Title is required";',
        "  const t = title.trim();",
        '  if (!t) return "Title is required";',
        '  if (t.length > 100) return "Title is too long";',
        "}",
      ],
    }),
    yourTurn({
      title: "Boundary values",
      task: 'Write `boundaryCases(max)` for a rule "at most `max`". Return an array of `[value, allowed]` pairs: the last allowed value, then the first refused one, then `0` (allowed).',
      starter: [
        "function boundaryCases(max) {",
        "  return [[max, true]];",
        "}",
      ],
      tests: [
        ["boundaryCases(100)", "[[100, true], [101, false], [0, true]]"],
        ["boundaryCases(5)", "[[5, true], [6, false], [0, true]]"],
      ],
      hint: "At most max means max itself is allowed and max + 1 is the first value that isn't.",
      solution: [
        "function boundaryCases(max) {",
        "  return [",
        "    [max, true],",
        "    [max + 1, false],",
        "    [0, true],",
        "  ];",
        "}",
      ],
    }),
    yourTurn({
      title: "A tiny it.each",
      task: "Write `runCases(fn, cases)`. Each case is `[input, expected]`. Call `fn(input)` for each, and return an array of the indexes of the cases where the result is not `===` to `expected`. An empty array means all passed.",
      starter: ["function runCases(fn, cases) {", "  return [];", "}"],
      tests: [
        ["runCases((n) => n * 2, [[1, 2], [2, 4], [3, 5]])", "[2]"],
        ["runCases((s) => s.trim(), [[' a ', 'a'], ['b', 'b']])", "[]"],
        [
          "runCases((n) => n < 100, [[99, true], [100, true], [101, false]])",
          "[1]",
        ],
      ],
      hint: "Loop with `cases.forEach(([input, expected], i) => …)` and push `i` when `fn(input) !== expected`.",
      solution: [
        "function runCases(fn, cases) {",
        "  const failed = [];",
        "  cases.forEach(([input, expected], i) => {",
        "    if (fn(input) !== expected) failed.push(i);",
        "  });",
        "  return failed;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("What to test cheat sheet", [
      [
        "Arrange, act, assert",
        "Set up, call once, check. Blank lines between.",
        "body = …; error = validateNote(body); expect(error)…",
      ],
      [
        "Happy path",
        "The normal case. One test is enough.",
        '{ title: "Shopping" }',
      ],
      [
        "Edge cases",
        "Missing, empty, blank, wrong type, null.",
        '{}, { title: "" }, { title: 42 }',
      ],
      [
        "Boundary values",
        "Last allowed and first refused.",
        '"a".repeat(100), "a".repeat(101)',
      ],
      [
        "it.each",
        "One test, run once per case.",
        'it.each([...])("requires a title: %j", …)',
      ],
      [
        "One behaviour per test",
        "A name that reads as a sentence.",
        'it("limits the title to 100 characters")',
      ],
      [
        "Behaviour, not implementation",
        "Assert on outputs, not which helpers ran.",
        "expect(validateNote(body)).toBe(…)",
      ],
      [
        "Red, green, refactor",
        "Failing test, simplest pass, then tidy.",
        "test first, watch it fail",
      ],
      [
        "Bug becomes a test",
        "Reproduce it as a failing test, then fix.",
        'it("accepts a 100-character title")',
      ],
    ]),
    quickCheck(
      "A rule says content may be at most 10000 characters. Which pair of tests catches an off-by-one?",
      [
        "5000 and 20000 characters",
        "10000 and 10001 characters",
        "0 and 1 characters",
      ],
      1,
      "10000 is the last length allowed and 10001 the first refused. A `<` written instead of `<=` refuses 10000, which only a test right at the limit notices.",
    ),
  ),
);
