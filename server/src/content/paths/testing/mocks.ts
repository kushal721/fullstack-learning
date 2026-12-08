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

// Mocks, stubs and spies: why replace things, the kinds of double, stubs,
// a spy taken apart, a spy step by step, mocking a whole module, passing
// the dependency in, fake timers, what not to mock, mistakes, practice and
// a recap.
export const mocksModule = moduleLesson(
  "mocks",
  "Mocks, stubs and spies",
  45,
  [
    "Say why tests replace the network, the clock and other slow or unpredictable parts.",
    "Use a stub to put the code in the situation you want to test.",
    "Use a spy to check how a function was called.",
    "Replace a whole module with vi.mock, or pass the dependency in instead.",
    "Control time with fake timers instead of waiting for real.",
  ],

  part(
    "why",
    "Why replace things",
    explain(
      "Some parts of an app make tests slow or unpredictable: the network, the clock, email, random numbers. A [[test-double|test double]] stands in for one of them during a test. You met one in React: the NoteForm tests replace the notes API, so they run in a second without a server, and can make saving fail on purpose.",
    ),
    keyPoints(
      "Fast: no network, no waiting.",
      "Predictable: the same answer every run.",
      "Reach the hard cases: a server error, midnight, a timeout.",
      "Replace the edges of the app, not the code you're testing.",
    ),
  ),

  part(
    "kinds",
    "Kinds of test double",
    explain(
      "People use these names loosely, and Vitest's `vi.fn()` can play every role. What matters is the job it does in your test: give an answer, record calls, or do a simple version of the real thing.",
    ),
    reference("Test doubles by job", [
      [
        "Stub",
        "Returns a fixed answer.",
        "createNote.mockResolvedValue(saved)",
      ],
      [
        "Spy",
        "Records how it was called.",
        "expect(onSaved).toHaveBeenCalledWith(saved)",
      ],
      [
        "Mock",
        "A stub and a spy in one: vi.fn().",
        "const createNote = vi.fn();",
      ],
      [
        "Fake",
        "A small working version of the real thing.",
        "an in-memory array instead of PostgreSQL",
      ],
    ]),
  ),

  part(
    "stubs",
    "Stubs: choose the answer",
    explain(
      "A [[stub]] returns whatever the test needs, so you can put the code in the situation you want to check. For the success path, the fake `createNote` resolves with a saved note. For the error path, it rejects. The component can't tell, and you never need a server that fails on cue.",
    ),
    code(
      "js",
      "One fake API, two situations",
      [
        'const saved = { id: 1, title: "Shopping" };',
        "",
        "// test 1: saving works",
        "createNote.mockResolvedValue(saved);",
        "",
        "// test 2: saving fails",
        "createNote.mockRejectedValue(",
        '  new Error("Title is required"),',
        ");",
      ],
      {
        4: "returns a promise that resolves to saved",
        7: "returns a promise that rejects",
      },
    ),
    code(
      "js",
      "The same stub, without Vitest",
      [
        "const api = {",
        "  createNote: async (note) =>",
        "    ({ id: 1, ...note }),",
        "};",
      ],
      { 2: "always succeeds, gives the note an id" },
    ),
  ),

  part(
    "spies",
    "Spies: check the calls",
    explain(
      'A [[spy]] records every call: the arguments, and how many times. After the code runs, the test asks the spy what happened. `vi.fn()` is a spy; `vi.spyOn(obj, "method")` wraps a real method to watch it. Inside, a spy is just a function that pushes its arguments onto a list.',
    ),
    anatomy(
      "A spy, by hand",
      [
        "const spy = (...args) => {",
        "  spy.calls.push(args);",
        "};",
        "spy.calls = [];",
      ],
      [
        [
          "(...args)",
          "any arguments",
          "Collects every argument into an array.",
        ],
        [
          "spy.calls.push(args)",
          "record the call",
          "Each call adds its arguments to the list.",
        ],
        [
          "spy.calls = []",
          "the record",
          "Functions are objects, so the list can live on the spy itself.",
        ],
      ],
    ),
    code(
      "js",
      "What Vitest's spies let you ask",
      [
        "expect(onSaved).toHaveBeenCalled();",
        "expect(onSaved).toHaveBeenCalledTimes(1);",
        "expect(onSaved).toHaveBeenCalledWith(saved);",
        "onSaved.mock.calls; // [[saved]]",
      ],
      {
        2: "exactly once",
        3: "with these arguments, deep-equal",
        4: "the raw list of calls",
      },
    ),
  ),

  part(
    "spy-step",
    "A spy, step by step",
    explain(
      "`makeSpy` builds the hand-made spy from above. The code under test calls `onSaved` twice; the test then reads the record.",
    ),
    trace(
      "Recording two calls",
      [
        "function makeSpy() {",
        "  const spy = (...args) => {",
        "    spy.calls.push(args);",
        "  };",
        "  spy.calls = [];",
        "  return spy;",
        "}",
        "const onSaved = makeSpy();",
        "onSaved({ id: 1 });",
        "onSaved({ id: 2 });",
        "console.log(onSaved.calls);",
      ],
      [
        {
          line: 5,
          note: "The spy gets an empty list of calls.",
          vars: [["spy", "ƒ spy(...args)"]],
          stack: ["makeSpy"],
        },
        {
          line: 8,
          note: "`onSaved` is the spy. Nothing has called it yet.",
          vars: [
            ["makeSpy", "ƒ makeSpy()"],
            ["onSaved", "ƒ spy(...args)"],
          ],
        },
        {
          line: 3,
          note: "The first call: its arguments, as an array, go on the list.",
          vars: [
            ["args", "[{ id: 1 }]"],
            ["spy", "ƒ spy(...args)"],
          ],
          stack: ["spy"],
        },
        {
          line: 3,
          note: "The second call adds a second entry.",
          vars: [
            ["args", "[{ id: 2 }]"],
            ["spy", "ƒ spy(...args)"],
          ],
          stack: ["spy"],
        },
        {
          line: 11,
          note: "Two calls, in order, each with its arguments. That's what toHaveBeenCalledWith searches.",
          vars: [
            ["makeSpy", "ƒ makeSpy()"],
            ["onSaved", "ƒ spy(...args)"],
          ],
          output: "[ [ { id: 1 } ], [ { id: 2 } ] ]",
        },
      ],
    ),
    quickCheck(
      "After the code runs, `onSaved.calls` is `[]`. What does that tell you?",
      [
        "onSaved returned nothing",
        "The code never called onSaved",
        "onSaved threw an error",
      ],
      1,
      "A spy records every call. An empty list means it was never called, which is exactly what `expect(onSaved).not.toHaveBeenCalled()` checks.",
    ),
  ),

  part(
    "module-mock",
    "Mocking a whole module",
    explain(
      "NoteForm imports `createNote` itself, so the test can't hand it a fake. A [[module-mock|module mock]] swaps the module instead: `vi.mock` tells Vitest that every import of `notesApi.js` in this test file gets the fake. Vitest moves `vi.mock` above the imports, so even NoteForm's own import gets it.",
    ),
    code(
      "jsx",
      "NoteForm.test.jsx",
      [
        "import { createNote } from",
        '  "../services/notesApi.js";',
        "",
        'vi.mock("../services/notesApi.js", () => ({',
        "  createNote: vi.fn(),",
        "}));",
        "",
        "createNote.mockResolvedValue(saved);",
        "render(<NoteForm onSaved={onSaved} />);",
      ],
      {
        1: "this import gets the fake too",
        4: "the same path NoteForm imports",
        5: "the module's new contents: one mock",
        8: "stub it per test",
      },
    ),
    inTheNotesApp(
      "The NoteForm tests mock `notesApi.js`, stub `createNote` to succeed or fail, and spy on `onSaved`.",
      { fileId: "frontend/src/components/NoteForm.test.jsx" },
    ),
    inTheNotesApp(
      "After each test, `vi.clearAllMocks()` wipes the recorded calls, so one test's calls don't leak into the next.",
      { fileId: "frontend/src/test-setup.js" },
    ),
  ),

  part(
    "pass-it-in",
    "Or pass it in",
    explain(
      "A module mock works, but it's hidden at the top of the file. If the code takes the dependency as a parameter, the test simply passes a fake: no `vi.mock` needed. You did this in Security, giving the rate limiter `now` instead of letting it read the clock. In Backend, `makeNotesService({ repo })` did the same with the database.",
    ),
    code(
      "js",
      "The API as a parameter",
      [
        "async function saveNote(title, api) {",
        "  const note =",
        "    await api.createNote({ title });",
        "  return `Saved ${note.title}`;",
        "}",
        "",
        "// in a test",
        "const api = {",
        "  createNote: async (n) => ({ id: 1, ...n }),",
        "};",
        'await saveNote("Milk", api);',
        '// "Saved Milk"',
      ],
      {
        1: "the real app passes the real API",
        8: "the test passes a stub",
      },
    ),
    keyPoints(
      "vi.mock: replaces an import. Good when you can't change the code.",
      "Parameter: the fake is in plain sight. No magic.",
      "Either way, reset fakes between tests.",
    ),
  ),

  part(
    "fake-timers",
    "Fake timers",
    explain(
      "Code that waits, like autosave after a second of quiet, would make tests wait too. [[fake-timers|Fake timers]] replace the clock: `vi.useFakeTimers()` stops time, and `vi.advanceTimersByTime(1000)` jumps it forward, running any timeouts that fall due, instantly. `vi.setSystemTime()` fixes what `Date.now()` returns. The Notes App has no timers, so it doesn't use them.",
    ),
    code(
      "js",
      "Testing autosave (not in the Notes App)",
      [
        "vi.useFakeTimers();",
        "const save = vi.fn();",
        "const autosave = debounce(save, 1000);",
        "",
        'autosave("Milk");',
        "vi.advanceTimersByTime(999);",
        "expect(save).not.toHaveBeenCalled();",
        "",
        "vi.advanceTimersByTime(1);",
        'expect(save).toHaveBeenCalledWith("Milk");',
        "vi.useRealTimers();",
      ],
      {
        1: "from here, time only moves when you say",
        6: "999 ms pass in no time at all",
        9: "now the second is up: save runs",
        11: "put the real clock back",
      },
    ),
    keyPoints(
      "Tests with timeouts finish in milliseconds.",
      "You test the exact boundary: 999 ms, then 1000.",
      "Always switch back with vi.useRealTimers().",
    ),
  ),

  part(
    "how-much",
    "What not to mock",
    explain(
      "Every double is a guess about how the real thing behaves. Mock too much and the test only proves your fakes agree with each other. Never mock the code you're testing. Mock at the edges: the network, the clock, email. The API tests use a real test database on purpose, because the SQL is part of what they check.",
    ),
    quickCheck(
      "You're unit testing `validateNote`, a pure function that returns a list of errors. What should you mock?",
      ["Nothing: just call it", "validateNote itself", "The database"],
      0,
      "A pure function has no network, clock or database to replace. Call it with inputs and check the result. Mocking it would test the mock, not your code.",
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Waiting for real",
      wrong: [
        'autosave("Milk");',
        "await new Promise((r) =>",
        "  setTimeout(r, 1100));",
        "expect(save).toHaveBeenCalled();",
      ],
      problem:
        "Every run waits over a second, and on a slow machine 1100 ms may still not be enough.",
      right: [
        "vi.useFakeTimers();",
        'autosave("Milk");',
        "vi.advanceTimersByTime(1000);",
        "expect(save).toHaveBeenCalled();",
      ],
      why: "Fake timers make it instant and exact, every time.",
    }),
    mistake({
      title: "Mocking the code under test",
      wrong: [
        'vi.mock("./noteValidation.js", () => ({',
        "  validateNote: () => [],",
        "}));",
        "expect(validateNote({})).toEqual([]);",
      ],
      problem:
        "The test checks the fake, so it passes even if validateNote is broken.",
      right: [
        "expect(validateNote({})).toContain(",
        '  "Title is required",',
        ");",
      ],
      why: "Mock what the code depends on, never the code itself.",
    }),
    mistake({
      title: "Calls leaking between tests",
      wrong: [
        "// no reset between tests",
        "expect(createNote)",
        "  .toHaveBeenCalledTimes(1);",
      ],
      problem:
        "The mock still remembers the previous test's call, so it reports 2 and the test fails, or passes by luck.",
      right: ["afterEach(() => {", "  vi.clearAllMocks();", "});"],
      why: "Clearing mocks after each test makes every test start with an empty record.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "A spy that answers",
      task: "Write `makeSpy(value)`. It returns a function that records each call's arguments as an array in its `calls` list and returns `value`. So it's a spy and a stub at once.",
      starter: [
        "function makeSpy(value) {",
        "  const spy = () => value;",
        "  spy.calls = [];",
        "  return spy;",
        "}",
      ],
      tests: [
        [
          '(() => { const s = makeSpy(5); return [s(1, 2), s("a"), s.calls]; })()',
          '[5, 5, [[1, 2], ["a"]]]',
        ],
        ["makeSpy().calls", "[]"],
        ["(() => { const s = makeSpy(); s(); return s.calls; })()", "[[]]"],
      ],
      hint: "Use `(...args) =>` so you get the arguments as an array, push it onto `spy.calls`, then return `value`.",
      solution: [
        "function makeSpy(value) {",
        "  const spy = (...args) => {",
        "    spy.calls.push(args);",
        "    return value;",
        "  };",
        "  spy.calls = [];",
        "  return spy;",
        "}",
      ],
    }),
    yourTurn({
      title: "Test both answers with stubs",
      task: 'Write `async saveMessage(title, api)`. It awaits `api.createNote({ title })` and returns `"Saved " + note.title`. If that call rejects, return the error\'s `message` instead. The tests pass stub APIs that succeed or fail.',
      starter: [
        "async function saveMessage(title, api) {",
        "  const note = await api.createNote({ title });",
        '  return "Saved " + note.title;',
        "}",
      ],
      tests: [
        [
          'saveMessage("Milk", { createNote: async (n) => ({ id: 1, ...n }) })',
          '"Saved Milk"',
        ],
        [
          'saveMessage("", { createNote: async () => { throw new Error("Title is required"); } })',
          '"Title is required"',
        ],
      ],
      hint: "Wrap the `await` in `try { … } catch (error) { return error.message; }`.",
      solution: [
        "async function saveMessage(title, api) {",
        "  try {",
        "    const note = await api.createNote({ title });",
        '    return "Saved " + note.title;',
        "  } catch (error) {",
        "    return error.message;",
        "  }",
        "}",
      ],
    }),
    yourTurn({
      title: "A fake clock",
      task: "Write `makeFakeClock()`. Time starts at 0. It returns `{ now, setTimeout, advance }`: `now()` gives the time, `setTimeout(fn, ms)` schedules `fn` for `now() + ms`, and `advance(ms)` moves time forward and runs every callback now due, earliest first, each only once.",
      starter: [
        "function makeFakeClock() {",
        "  let time = 0;",
        "  return {",
        "    now: () => time,",
        "    setTimeout(fn, ms) { fn(); },",
        "    advance(ms) { time += ms; },",
        "  };",
        "}",
      ],
      tests: [
        [
          '(() => { const c = makeFakeClock(); const log = []; c.setTimeout(() => log.push("save"), 1000); c.advance(999); const before = [...log]; c.advance(1); return [before, log, c.now()]; })()',
          '[[], ["save"], 1000]',
        ],
        [
          '(() => { const c = makeFakeClock(); const log = []; c.setTimeout(() => log.push("b"), 500); c.setTimeout(() => log.push("a"), 200); c.advance(1000); c.advance(1000); return log; })()',
          '["a", "b"]',
        ],
      ],
      hint: "Keep a list of `{ fn, at }`. In `advance`, pick the timers with `at <= time`, sort them by `at`, remove them from the list, then call each.",
      solution: [
        "function makeFakeClock() {",
        "  let time = 0;",
        "  let timers = [];",
        "  return {",
        "    now: () => time,",
        "    setTimeout(fn, ms) { timers.push({ fn, at: time + ms }); },",
        "    advance(ms) {",
        "      time += ms;",
        "      const due = timers.filter((t) => t.at <= time);",
        "      timers = timers.filter((t) => t.at > time);",
        "      due.sort((a, b) => a.at - b.at);",
        "      due.forEach((t) => t.fn());",
        "    },",
        "  };",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Mocks cheat sheet", [
      [
        "Test double",
        "Anything standing in for a real dependency.",
        "a fake API",
      ],
      ["Stub", "Returns the answer you choose.", "mockResolvedValue(saved)"],
      [
        "Failing stub",
        "Rejects, to test the error path.",
        "mockRejectedValue(new Error(…))",
      ],
      ["Spy", "Records calls and arguments.", "toHaveBeenCalledWith(saved)"],
      ["vi.fn()", "A mock: stub and spy in one.", "const onSaved = vi.fn();"],
      ["vi.spyOn", "Watches a real method.", 'vi.spyOn(console, "error")'],
      [
        "Module mock",
        "Every import gets the fake.",
        'vi.mock("../services/notesApi.js")',
      ],
      [
        "Pass it in",
        "A parameter instead of an import.",
        "saveNote(title, api)",
      ],
      [
        "Fake timers",
        "Time moves only when you say.",
        "vi.advanceTimersByTime(1000)",
      ],
      [
        "Fixed date",
        "Date.now() returns what you set.",
        "vi.setSystemTime(new Date(2026, 0, 1))",
      ],
      ["Reset", "Clear recorded calls after each test.", "vi.clearAllMocks()"],
    ]),
    quickCheck(
      "Notes are hidden 30 days after deletion. How do you test that without waiting 30 days?",
      [
        "Run the test once a month",
        "Fix the date with fake timers, then move it forward",
        "Skip the test",
      ],
      1,
      "`vi.useFakeTimers()` and `vi.setSystemTime()` set what `Date.now()` returns, so the test can delete a note, jump 30 days ahead and check, all in milliseconds.",
    ),
  ),
);
