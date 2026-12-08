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

// Assertions and matchers: an assertion taken apart, toBe and what "the same"
// means, toEqual and deep equality step by step, partial matches, nothing
// and truthiness, numbers and strings, errors with toThrow, promises with
// resolves and rejects, reading a failure, mistakes, practice and a recap.
export const assertionsModule = moduleLesson(
  "assertions",
  "Assertions and matchers",
  45,
  [
    "Read an assertion as actual, matcher and expected value.",
    "Choose toBe for single values and toEqual for objects and arrays.",
    "Check part of an object, a list or a string without pinning every detail.",
    "Test thrown errors and rejected promises without a test that always passes.",
    "Read a failing assertion's diff to find the bug quickly.",
  ],

  part(
    "anatomy",
    "An assertion, taken apart",
    explain(
      "In your first [[unit-test|unit tests]] you wrote `expect(…).toBe(…)`. That line is an assertion: a claim about what the code returned. If the claim is false it throws, and the [[test-case|test case]] fails. The part after the dot is the [[matcher]]: it decides how actual and expected are compared.",
    ),
    anatomy(
      "One assertion from the Notes App's tests",
      ['expect(validateNote({ title: "" }))', '  .toBe("Title is required");'],
      [
        [
          "expect(",
          "expect",
          "Wraps the value you got, so you can call a matcher on it.",
        ],
        [
          'validateNote({ title: "" })',
          "actual",
          "The code under test runs here. Its return value is what gets checked.",
        ],
        [
          ".toBe(",
          "matcher",
          "How to compare. toBe means: the very same value.",
        ],
        [
          '"Title is required"',
          "expected",
          "What the code should have returned. A mismatch fails the test.",
        ],
      ],
    ),
    keyPoints(
      "Actual goes in expect(), expected goes in the matcher.",
      "A failed assertion throws, which fails the test.",
      "The matcher you pick decides what counts as a match.",
    ),
  ),

  part(
    "to-be",
    "toBe: the very same value",
    explain(
      '`toBe` compares with `Object.is`, which is almost `===`. For numbers, strings, booleans, `null` and `undefined` that\'s exactly what you want: `5` is `5`, `"Shopping"` is `"Shopping"`. For objects and arrays it asks a different question: is this the very same object in memory? Two objects with the same contents are still two objects.',
    ),
    code(
      "js",
      "toBe passes and fails",
      [
        "expect(2 + 2).toBe(4);",
        'expect("note".length).toBe(4);',
        "expect(res.status).toBe(201);",
        "",
        "expect({ id: 1 }).toBe({ id: 1 });",
        "expect([]).toBe([]);",
      ],
      {
        3: "status codes are numbers: toBe",
        5: "fails: two different objects",
        6: "fails too: two different arrays",
      },
    ),
  ),

  part(
    "deep-equality",
    "toEqual: same contents",
    explain(
      "`toEqual` checks [[deep-equality|deep equality]]: it walks both values field by field and item by item. Two separate `{ id: 1 }` objects pass. Here is the difference by hand: `Object.is` is the toBe question, and comparing the JSON text is a rough version of the toEqual question.",
    ),
    trace(
      "Same object, or same contents?",
      [
        "const a = { id: 1 };",
        "const b = { id: 1 };",
        "const same = Object.is(a, b);",
        "const c = a;",
        "const sameC = Object.is(a, c);",
        "const equal =",
        "  JSON.stringify(a) === JSON.stringify(b);",
        "console.log(same, sameC, equal);",
      ],
      [
        {
          line: 2,
          note: "Two objects that look identical. Each `{ }` makes a new one.",
          vars: [
            ["a", "{ id: 1 }"],
            ["b", "{ id: 1 }"],
          ],
        },
        {
          line: 3,
          note: "The toBe question: is a the very same object as b? No.",
          vars: [
            ["a", "{ id: 1 }"],
            ["b", "{ id: 1 }"],
            ["same", "false"],
          ],
        },
        {
          line: 4,
          note: "c is not a copy: it points at the same object as a.",
          vars: [
            ["a", "{ id: 1 }"],
            ["b", "{ id: 1 }"],
            ["same", "false"],
            ["c", "{ id: 1 }"],
          ],
        },
        {
          line: 5,
          note: "a and c are one object, so toBe would pass.",
          vars: [
            ["a", "{ id: 1 }"],
            ["b", "{ id: 1 }"],
            ["same", "false"],
            ["c", "{ id: 1 }"],
            ["sameC", "true"],
          ],
        },
        {
          line: 7,
          note: "The toEqual question: same contents? Yes. (Vitest compares field by field, not as text.)",
          vars: [
            ["a", "{ id: 1 }"],
            ["b", "{ id: 1 }"],
            ["same", "false"],
            ["c", "{ id: 1 }"],
            ["sameC", "true"],
            ["equal", "true"],
          ],
        },
        {
          line: 8,
          note: "So toBe fails for a and b, and toEqual passes.",
          vars: [
            ["a", "{ id: 1 }"],
            ["b", "{ id: 1 }"],
            ["same", "false"],
            ["c", "{ id: 1 }"],
            ["sameC", "true"],
            ["equal", "true"],
          ],
          output: "false true true",
        },
      ],
    ),
    keyPoints(
      "toBe: numbers, strings, booleans, null, undefined.",
      "toEqual: objects and arrays, compared by contents.",
      "toStrictEqual: like toEqual, but undefined fields must match too.",
    ),
  ),

  part(
    "partial",
    "Checking part of a value",
    explain(
      "Sometimes you only care about some of it. A new note comes back with an `id` and a `created_at` you can't predict, so `toEqual` with a fixed object would fail. `toMatchObject` checks only the fields you list. `toContain` checks one item is in an array (or text is in a string), and `toHaveLength` checks the size.",
    ),
    code(
      "js",
      "Matching only what matters",
      [
        "expect(note).toMatchObject({",
        '  title: "Shopping",',
        '  content: "Milk",',
        "});",
        "expect(note.id).toEqual(expect.any(Number));",
        "",
        'expect(titles).toContain("Shopping");',
        "expect(titles).toHaveLength(2);",
      ],
      {
        1: "extra fields like id are ignored",
        5: "any number will do",
        7: "one item in the array",
        8: "the array's length",
      },
    ),
    inTheNotesApp(
      'The API tests check a created note with `toMatchObject({ title, content })`, and the list of titles with `toEqual(["Shopping"])`.',
      { fileId: "backend/src/routes/notes.test.js" },
    ),
  ),

  part(
    "nothing",
    "Nothing, and truthy",
    explain(
      "`validateNote` returns `undefined` when a note is fine, so its tests use `toBeUndefined()`. There's also `toBeNull()` and `toBeDefined()`. `toBeTruthy()` passes for anything truthy: `1`, `\"no\"`, `{}`. That's loose: a function that returns the wrong error message still passes. Prefer the matcher that names the exact value.",
    ),
    code(
      "js",
      "Exact beats loose",
      [
        "const error = validateNote({});",
        "",
        "expect(error).toBeTruthy();",
        'expect(error).toBe("Title is required");',
        "",
        'expect(validateNote({ title: "Hi" }))',
        "  .toBeUndefined();",
      ],
      {
        3: "passes for any message at all",
        4: "passes only for the right one",
        7: "valid note: nothing returned",
      },
    ),
    inTheNotesApp(
      'The unit tests use `toBeUndefined()` for valid notes and `toBe("Title is required")` for each bad title.',
      { fileId: "backend/src/validation/noteValidation.test.js" },
    ),
  ),

  part(
    "numbers-strings",
    "Numbers and strings",
    explain(
      "For numbers there's `toBeGreaterThan`, `toBeLessThanOrEqual` and friends. Decimals are stored inexactly, so `0.1 + 0.2` is `0.30000000000000004` and `toBe(0.3)` fails: use `toBeCloseTo(0.3)`. For text, `toMatch` takes a regular expression or a piece of the string, useful when only part of a message matters.",
    ),
    code(
      "js",
      "Comparing numbers and text",
      [
        "expect(notes.length).toBeGreaterThan(0);",
        "expect(0.1 + 0.2).toBeCloseTo(0.3);",
        "",
        "expect(error).toMatch(/at most 100/);",
        'expect(cookie).toMatch("HttpOnly");',
      ],
      {
        2: "toBe(0.3) would fail here",
        4: "a regular expression",
        5: "or a plain piece of the string",
      },
    ),
    quickCheck(
      '`getNote()` returns `{ id: 7, title: "Shopping" }`. Which assertion passes?',
      [
        'expect(getNote()).toBe({ id: 7, title: "Shopping" })',
        'expect(getNote()).toEqual({ id: 7, title: "Shopping" })',
        "expect(getNote()).toBeUndefined()",
      ],
      1,
      "getNote returns a new object, so toBe (the very same object?) fails even though the contents match. toEqual compares field by field, so it passes.",
    ),
  ),

  part(
    "to-throw",
    "Errors: toThrow",
    explain(
      'Some code throws on bad input, as you saw in error handling. To test that, pass `expect` a function, not the call. If you write `expect(parseId("abc"))`, the error is thrown before `expect` even runs, and the test crashes. Wrapped in `() =>`, `toThrow` calls it for you and catches the error. Give it part of the message to check the right error was thrown.',
    ),
    code(
      "js",
      "A function that throws, and its tests",
      [
        "function parseId(text) {",
        "  const id = Number(text);",
        "  if (!Number.isInteger(id)) {",
        '    throw new Error("Bad id");',
        "  }",
        "  return id;",
        "}",
        "",
        'expect(() => parseId("abc"))',
        '  .toThrow("Bad id");',
        'expect(parseId("12")).toBe(12);',
      ],
      {
        9: "a function: toThrow calls it",
        10: "and checks the message",
        11: "no throw expected: call directly",
      },
    ),
  ),

  part(
    "async",
    "Promises: resolves and rejects",
    explain(
      "For async code, `await` the result and assert on it as usual. To check a promise rejects, use `await expect(promise).rejects.toThrow(…)`. The `await` matters: without it the test ends before the promise settles, and passes even if the check would fail. `resolves` works the same way for a promise that should succeed.",
    ),
    code(
      "js",
      "Testing an async function",
      [
        "async function loadNote(api, id) {",
        "  const note = await api.getNote(id);",
        '  if (!note) throw new Error("Not found");',
        "  return note;",
        "}",
        "",
        'it("rejects a missing note", async () => {',
        "  const api = { getNote: async () => null };",
        "  await expect(loadNote(api, 99))",
        '    .rejects.toThrow("Not found");',
        "});",
      ],
      {
        7: "the test function is async",
        8: "a tiny stand-in api, passed in",
        9: "await, or the test ends too early",
      },
    ),
    keyPoints(
      "await the call, then assert as usual.",
      "Rejection: await expect(promise).rejects.toThrow().",
      "Forgetting await makes a test that can't fail.",
    ),
  ),

  part(
    "failures",
    "Reading a failure",
    explain(
      "When a matcher fails, Vitest prints the test's name, the line, and a diff: `Expected` is what you wrote in the matcher, `Received` is what the code gave. With objects it marks only the fields that differ. Read the diff before reading the code; it usually points straight at the bug.",
    ),
    code(
      "bash",
      "A failed toEqual in the terminal",
      [
        "FAIL  notes.test.js > updates a note",
        "AssertionError: expected { …(2) }",
        "  to deeply equal { …(2) }",
        "",
        "- Expected",
        "+ Received",
        "",
        "  {",
        '-   "title": "Final",',
        '+   "title": "Draft",',
        '    "content": "Done",',
        "  }",
      ],
      {
        1: "which file and which test",
        9: "what you expected",
        10: "what the code returned",
      },
    ),
    quickCheck(
      'A diff shows `- Expected "Final"` and `+ Received "Draft"`. What happened?',
      [
        "The test expected Draft and got Final",
        "The code returned Draft, but the test expected Final",
        "Vitest couldn't compare the values",
      ],
      1,
      "Received is always what your code actually produced; Expected is what you wrote in the matcher. Here the update didn't change the title, or the test is checking the wrong note.",
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "toBe on an object",
      wrong: ['expect(note).toBe({ title: "Hi" });'],
      problem:
        "toBe asks if it's the very same object. A new object with the same fields always fails.",
      right: ['expect(note).toEqual({ title: "Hi" });'],
      why: "toEqual compares contents field by field, which is what you meant.",
    }),
    mistake({
      title: "Calling the function inside expect",
      wrong: ['expect(parseId("abc")).toThrow();'],
      problem:
        "parseId throws before expect runs, so the test crashes instead of checking the error.",
      right: ['expect(() => parseId("abc")).toThrow();'],
      why: "Given a function, toThrow calls it and catches the error itself.",
    }),
    mistake({
      title: "Forgetting await on rejects",
      wrong: ["expect(loadNote(api, 99))", '  .rejects.toThrow("Not found");'],
      problem:
        "The test finishes before the promise settles, so it passes whether or not it rejects.",
      right: [
        "await expect(loadNote(api, 99))",
        '  .rejects.toThrow("Not found");',
      ],
      why: "With await, the test waits for the check, and fails when it should.",
    }),
    mistake({
      title: "A matcher that's too loose",
      wrong: ["expect(validateNote({})).toBeTruthy();"],
      problem:
        "Any message passes, even the wrong one, so a real bug slips through.",
      right: ["expect(validateNote({}))", '  .toBe("Title is required");'],
      why: "Name the exact value you expect, so the test fails on any change.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Deep equality",
      task: "Write `deepEqual(a, b)`, the heart of `toEqual`. Return `true` if `a` and `b` are the same value (`Object.is`), or if both are objects (not `null`) with the same keys whose values are deep-equal. Arrays are objects too, so they work the same way. Otherwise return `false`.",
      starter: ["function deepEqual(a, b) {", "  return Object.is(a, b);", "}"],
      tests: [
        ["deepEqual(3, 3)", "true"],
        ["deepEqual({ id: 1 }, { id: 1 })", "true"],
        ['deepEqual({ id: 1, tags: ["a"] }, { id: 1, tags: ["b"] })', "false"],
        ["deepEqual([1, [2]], [1, [2]])", "true"],
        ["deepEqual({ id: 1 }, { id: 1, x: 2 })", "false"],
        ["deepEqual(null, {})", "false"],
      ],
      hint: "If `Object.is` is true, return true. If either isn't an object or is null, return false. Compare `Object.keys` lengths, then call `deepEqual` on each key's two values.",
      solution: [
        "function deepEqual(a, b) {",
        "  if (Object.is(a, b)) return true;",
        '  if (typeof a !== "object" || a === null)',
        "    return false;",
        '  if (typeof b !== "object" || b === null)',
        "    return false;",
        "  const keys = Object.keys(a);",
        "  if (keys.length !== Object.keys(b).length)",
        "    return false;",
        "  return keys.every((k) =>",
        "    k in b && deepEqual(a[k], b[k]));",
        "}",
      ],
    }),
    yourTurn({
      title: "Your own expect",
      task: "Write `expect(actual)`. It returns an object with `toBe(expected)`, which throws an `Error` unless `Object.is(actual, expected)`, and `toThrow()`, which calls `actual` (a function) and throws an `Error` if calling it did not throw. When a check passes, return `undefined`.",
      starter: [
        "function expect(actual) {",
        "  return {",
        "    toBe(expected) {},",
        "    toThrow() {},",
        "  };",
        "}",
      ],
      tests: [
        [
          "(() => { try { expect(4).toBe(4); return 'pass'; } catch { return 'fail'; } })()",
          "'pass'",
        ],
        [
          "(() => { try { expect({}).toBe({}); return 'pass'; } catch { return 'fail'; } })()",
          "'fail'",
        ],
        [
          "(() => { try { expect(() => { throw new Error('x'); }).toThrow(); return 'pass'; } catch { return 'fail'; } })()",
          "'pass'",
        ],
        [
          "(() => { try { expect(() => 1).toThrow(); return 'pass'; } catch { return 'fail'; } })()",
          "'fail'",
        ],
      ],
      hint: "In toThrow, call `actual()` inside `try`. If you reach the line after it, nothing was thrown: remember that, and throw your own error after the `try`/`catch`.",
      solution: [
        "function expect(actual) {",
        "  return {",
        "    toBe(expected) {",
        "      if (!Object.is(actual, expected))",
        '        throw new Error("Not the same value");',
        "    },",
        "    toThrow() {",
        "      let threw = false;",
        "      try { actual(); } catch { threw = true; }",
        '      if (!threw) throw new Error("No throw");',
        "    },",
        "  };",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Matchers cheat sheet", [
      [
        "toBe",
        "The very same value (Object.is).",
        "expect(res.status).toBe(201)",
      ],
      [
        "toEqual",
        "Same contents, field by field.",
        'expect(body).toEqual({ error: "Please log in" })',
      ],
      [
        "toMatchObject",
        "These fields match; others are ignored.",
        'expect(note).toMatchObject({ title: "Shopping" })',
      ],
      [
        "toContain",
        "An item is in the array, or text in the string.",
        'expect(titles).toContain("Shopping")',
      ],
      [
        "toHaveLength",
        "The array or string's length.",
        "expect(list).toHaveLength(2)",
      ],
      [
        "toBeUndefined",
        "The value is undefined.",
        "expect(validateNote(ok)).toBeUndefined()",
      ],
      [
        "toBeCloseTo",
        "Decimals, nearly equal.",
        "expect(0.1 + 0.2).toBeCloseTo(0.3)",
      ],
      [
        "toMatch",
        "Text matches a regex or contains a piece.",
        "expect(error).toMatch(/at most/)",
      ],
      [
        "toThrow",
        "Calling the function throws.",
        'expect(() => parseId("x")).toThrow("Bad id")',
      ],
      [
        "rejects",
        "The promise rejects. Always await it.",
        "await expect(p).rejects.toThrow()",
      ],
      [".not", "Flips any matcher.", 'expect(errors).not.toContain("Title")'],
    ]),
    quickCheck(
      'You want to check that `createNote()` resolves to a note titled "Shopping". The note also gets a new id each run. Which line fits best?',
      [
        'expect(await createNote()).toBe({ title: "Shopping" })',
        'expect(await createNote()).toMatchObject({ title: "Shopping" })',
        "expect(createNote()).toBeTruthy()",
      ],
      1,
      "toMatchObject checks the title and ignores the id that changes each run. toBe fails on any new object, and toBeTruthy on a promise passes no matter what the note contains.",
    ),
  ),
);
