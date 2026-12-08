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

// Building a slice: the build order, the migration, validation and the
// controller, the list query taken apart, proving the API, the API code and
// state step by step, the button, a browser check, shipping it, the
// definition of done, mistakes, practice and a recap.
export const buildingASliceModule = moduleLesson(
  "building-a-slice",
  "Building it through every layer",
  50,
  [
    "Build a feature bottom up: migration, server, API test, client, screen.",
    "Keep the data contract the same on both sides of every boundary.",
    "Prove each layer with a test before building on top of it.",
    "Ship in a safe order: migration, code, then a smoke test.",
    "Use a definition of done to decide when a feature is really finished.",
  ],

  part(
    "plan",
    "The build order",
    explain(
      "Time to build pinning, the [[vertical-slice|vertical slice]] you designed. This is your next feature, not part of the Notes App: none of this code is in it yet. Build from the bottom up. Each layer depends on the one below, so you can prove it works before the next one leans on it.",
    ),
    diagram([
      ["1. Table", "migration"],
      ["2. Server", "PATCH + sort"],
      ["3. API test", "supertest"],
      ["4. Client", "setPinned"],
      ["5. Screen", "Pin button"],
      ["6. Ship", "smoke test"],
    ]),
    inTheNotesApp(
      "Not here yet: the notes table has no pinned column. You'll add it in a migration and here.",
      { fileId: "database/schema.sql" },
    ),
  ),

  part(
    "migration",
    "1. The migration",
    explain(
      "The Notes App has no migrations tool, so a [[db-migration|migration]] is a SQL file you keep in the repo and run once per database with [[psql]]. Add the same column to `schema.sql` as well: new setups use it, and the API tests rebuild their database from it. Then look at the table to check it worked.",
    ),
    code(
      "sql",
      "database/migrations/001-pinned.sql",
      [
        "ALTER TABLE notes",
        "  ADD COLUMN pinned BOOLEAN",
        "  NOT NULL DEFAULT false;",
        "",
        "-- then check, in psql:",
        "-- \\d notes",
        "--  pinned | boolean | not null",
        "--         | default false",
      ],
      {
        3: "every old note becomes unpinned",
        6: "describe the table",
      },
    ),
    keyPoints(
      "Run it locally first, then on staging, then production.",
      "Commit the file, so every database gets the same change.",
      "Old code still works: it never mentions pinned.",
    ),
  ),

  part(
    "server",
    "2. Validation and the controller",
    explain(
      'Next the server. Add `validatePin` next to `validateNote`: it returns an error message or nothing, like its neighbour. The controller copies `updateNote`: check the id, validate, run a parameterized UPDATE with the owner in the WHERE, and send 404 if no row matched. Then one line in `routes/notes.js`: `notesRoutes.patch("/:id", notesController.pinNote)`.',
    ),
    code(
      "js",
      "notesController.js: pinNote",
      [
        "export async function pinNote(req, res) {",
        "  const id = noteId(req);",
        "  if (!id) return notFound(res);",
        "  const error = validatePin(req.body);",
        "  if (error) return res.status(400)",
        "    .json({ error });",
        "  const result = await pool.query(",
        "    `UPDATE notes SET pinned = $1",
        "      WHERE id = $2 AND user_id = $3",
        "      RETURNING ${COLUMNS}`,",
        "    [req.body.pinned, id, req.user.id],",
        "  );",
        "  if (!result.rowCount) return notFound(res);",
        "  res.json(result.rows[0]);",
        "}",
      ],
      {
        3: "notFound: a small helper sending 404",
        4: 'typeof pinned must be "boolean"',
        9: "the ownership check",
        10: "a shared column list, with pinned",
      },
    ),
  ),

  part(
    "list-query",
    "The list query",
    explain(
      "Now `pinned` must cross every boundary. Add it to every SELECT and RETURNING list, or the client never sees it. A shared `COLUMNS` constant makes that one edit. Then change the order in `listNotes`. Sorting in the database keeps the rule in one place, and the list arrives already in the order the criteria ask for.",
    ),
    anatomy(
      "listNotes, after (columns shortened)",
      [
        "SELECT id, title, pinned, created_at",
        "  FROM notes",
        " WHERE user_id = $1",
        " ORDER BY pinned DESC, created_at DESC",
      ],
      [
        [
          "pinned",
          "in the contract",
          "Every note in the JSON now has pinned: true or false.",
        ],
        [
          "user_id = $1",
          "still only yours",
          "Unchanged: the logged-in user's notes only.",
        ],
        [
          "pinned DESC",
          "pinned first",
          "true sorts above false when descending.",
        ],
        [
          "created_at DESC",
          "then newest",
          "Within each group, the old order stays.",
        ],
      ],
    ),
  ),

  part(
    "api-test",
    "3. Prove the API",
    explain(
      "Before touching React, prove the server with an API test in `notes.test.js`, in the same style as the ones there. This one covers the first criterion. Add two more from the design: Ben's cookie on Ana's note gets 404, and `{ pinned: \"yes\" }` gets 400. Each is also a [[regression-test|regression test]] for whoever changes this code next.",
    ),
    code(
      "js",
      "notes.test.js: a new test",
      [
        'it("lists pinned notes first", async () => {',
        '  const keys = await create(ana, "Keys");',
        '  await create(ana, "Milk");',
        "  const res = await request(app)",
        "    .patch(`/api/notes/${keys.id}`)",
        '    .set("Cookie", cookieFor(ana))',
        "    .send({ pinned: true });",
        "  expect(res.body.pinned).toBe(true);",
        "  const list = await request(app)",
        '    .get("/api/notes")',
        '    .set("Cookie", cookieFor(ana));',
        "  const titles = list.body",
        "    .map((n) => n.title);",
        '  expect(titles).toEqual(["Keys", "Milk"]);',
        "});",
      ],
      {
        2: "create: a small helper that POSTs a note",
        3: "Milk is newer, so it would come first",
        8: "the response follows the contract",
        14: "the pinned, older note is first",
      },
    ),
    inTheNotesApp(
      "The real tests build the database from schema.sql, so the new column must be there too.",
      { fileId: "backend/src/routes/notes.test.js" },
    ),
  ),

  part(
    "client",
    "4. The API code and the state",
    explain(
      "Up into the browser. In `notesApi.js`, `setPinned(id, pinned)` calls `request` with method PATCH and body `{ pinned }`, like its neighbours. In `useNotes`, `pinNote` waits for the saved note, swaps it in like `replaceNote`, then re-sorts with the same rule as the SQL. Step through the state update.",
    ),
    trace(
      "pinNote(4, true) in useNotes",
      [
        "const notes = [",
        '  { id: 7, title: "Milk", pinned: false },',
        '  { id: 4, title: "Keys", pinned: false },',
        "];",
        "const saved = { ...notes[1], pinned: true };",
        "const swapped = notes.map((n) =>",
        "  n.id === saved.id ? saved : n,",
        ");",
        "const next = swapped.sort(",
        "  (a, b) => b.pinned - a.pinned,",
        ");",
        "console.log(next.map((n) => n.title));",
      ],
      [
        {
          line: 1,
          note: "The notes in state: newest first, nothing pinned.",
          vars: [["notes", "[Milk, Keys]"]],
        },
        {
          line: 5,
          note: "`setPinned` resolved with the server's copy: Keys, now pinned. Here it's built by hand; in the app it comes from the API.",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["saved", '{ id: 4, title: "Keys", pinned: true }'],
          ],
        },
        {
          line: 6,
          note: "`map` builds a new array with the saved note in Keys's place. The old array is untouched, so React sees a new value.",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["saved", '{ id: 4, title: "Keys", pinned: true }'],
            ["swapped", "[Milk, Keys (pinned)]"],
          ],
        },
        {
          line: 9,
          note: "Sort the new array (not state itself). true - false is 1, so Keys moves above Milk, matching ORDER BY pinned DESC.",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["saved", '{ id: 4, title: "Keys", pinned: true }'],
            ["swapped", "[Keys (pinned), Milk]"],
            ["next", "[Keys (pinned), Milk]"],
          ],
        },
        {
          line: 12,
          note: "setNotes(next) would redraw the list: Keys on top, without fetching all notes again.",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["saved", '{ id: 4, title: "Keys", pinned: true }'],
            ["swapped", "[Keys (pinned), Milk]"],
            ["next", "[Keys (pinned), Milk]"],
          ],
          output: '["Keys", "Milk"]',
        },
      ],
    ),
    keyPoints(
      "Use the note the server returned, not your own guess.",
      "Same order rule as the SQL, or the list jumps on refresh.",
      "Sort a new array: never sort the state array in place.",
    ),
  ),

  part(
    "button",
    "5. The button",
    explain(
      "Last, the screen. `Dashboard` passes `pinNote` down as `onPin`, and `NoteCard` shows a button. `Button` already passes extra props to the real `<button>`, so `aria-pressed` just works. If `pinNote` throws, catch it in the card and show the message, as editing does.",
    ),
    code(
      "jsx",
      "NoteCard.jsx: the Pin button",
      [
        "<Button",
        '  type="button"',
        '  variant="secondary"',
        "  aria-pressed={note.pinned}",
        "  onClick={() =>",
        "    onPin(note.id, !note.pinned)",
        "  }",
        ">",
        '  {note.pinned ? "Unpin" : "Pin"}',
        "</Button>",
      ],
      {
        2: "not submit: it's outside any form",
        4: "screen readers hear “pressed”",
        6: "ask for the opposite of now",
      },
    ),
    quickCheck(
      "You click Pin. The request returns 200, but the button still says Pin. The note in the response has no `pinned` field. Which layer is wrong?",
      [
        "The button's text",
        "The column list in the controller",
        "The migration",
      ],
      1,
      "The UPDATE ran (200), but RETURNING didn't include pinned, so note.pinned is undefined on the screen. Add pinned to the shared column list and every response follows the contract.",
    ),
  ),

  part(
    "browser-check",
    "6. Check it in the browser",
    explain(
      "Now the criteria that need every layer at once. Run the app and click through them with the [[network-panel|Network panel]] open. If something's wrong, the panel shows which side of the boundary broke: what was sent, and what came back. You can later automate the refresh check as an [[e2e-test|end-to-end test]].",
    ),
    keyPoints(
      "Pin an old note: PATCH 200, body has pinned: true, it moves up.",
      "Refresh: GET /api/notes lists it first. The database kept it.",
      "Log in as another user: their list is unchanged.",
      "Unpin: it drops back to its date position.",
    ),
  ),

  part(
    "ship",
    "7. Ship it",
    explain(
      "The Notes App has no deploy setup, so this is the plan for wherever you host it. Open a pull request; CI runs every test. Run the migration on production first: old code ignores the new column. Then deploy the code. Finish with a [[smoke-test|smoke test]]. If the new code misbehaves, a [[rollback|rollback]] is safe: the old code ignores pinned.",
    ),
    code(
      "bash",
      "Release day",
      [
        "# 1. the migration, on production",
        'psql "$DATABASE_URL" \\',
        "  -f database/migrations/001-pinned.sql",
        "",
        "# 2. merge the PR: CI deploys the code",
        "",
        "# 3. smoke test on the live site:",
        "#    pin a note, refresh, unpin",
      ],
      {
        1: "before the code that needs it",
        5: "code that reads pinned, now safe",
        7: "one real check, a minute after",
      },
    ),
  ),

  part(
    "done",
    "Definition of done",
    explain(
      "“It works on my laptop” isn't done. A [[definition-of-done|definition of done]] is the list every change must meet before it counts as finished, the same list every time. Your acceptance criteria say what this feature must do; the definition of done says what every feature must have.",
    ),
    reference("Done, for pinning", [
      [
        "Criteria",
        "Every acceptance criterion passes.",
        "pinned first, survives refresh",
      ],
      [
        "Server checks",
        "Validation and ownership on the server.",
        "400, 404 for others",
      ],
      [
        "Tests",
        "At the right layers, all green in CI.",
        "unit, API, component",
      ],
      [
        "Migration",
        "In the repo, in schema.sql, run on every database.",
        "\\d notes shows pinned",
      ],
      ["Reviewed", "A pull request someone else has read.", "approved PR"],
      [
        "Shipped",
        "Deployed and smoke-tested in production.",
        "pin, refresh, unpin",
      ],
    ]),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Code deployed before the migration",
      language: "bash",
      wrong: ["# deploy the new code", "# ...run the migration later"],
      problem:
        'Every list request fails with column "pinned" does not exist. Users see 500 "Something went wrong" until the migration runs.',
      right: ["# 1. run the migration", "# 2. then deploy the code"],
      why: "The expand step goes first. Old code doesn't mind the extra column; new code can't live without it.",
    }),
    mistake({
      title: "pinned missing from one response",
      language: "sql",
      wrong: [
        "INSERT INTO notes (user_id, title)",
        "VALUES ($1, $2)",
        "RETURNING id, title, created_at",
      ],
      problem:
        "A new note arrives without pinned. It works by luck (undefined is falsy) until code checks pinned === false.",
      right: [
        "INSERT INTO notes (user_id, title)",
        "VALUES ($1, $2)",
        "RETURNING ${COLUMNS}",
      ],
      why: "One shared column list keeps every response to the same contract.",
    }),
    mistake({
      title: "Sorting the state array in place",
      wrong: ["setNotes((current) =>", "  current.sort(byPin));"],
      problem:
        "sort changes the array and returns the same one. React sees no new value, so the list may not redraw.",
      right: ["setNotes((current) =>", "  [...current].sort(byPin));"],
      why: "State updates need a new array, as addNote and replaceNote already do.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Apply a pin",
      task: "Write `applyPin(notes, saved)`. Return a new array with the note whose `id` matches `saved.id` replaced by `saved`, sorted pinned first. Keep the order within each group. Don't change `notes`.",
      starter: ["function applyPin(notes, saved) {", "  return notes;", "}"],
      tests: [
        [
          "applyPin([{ id: 7, pinned: false }, { id: 4, pinned: false }], { id: 4, pinned: true }).map((n) => n.id)",
          "[4, 7]",
        ],
        [
          "applyPin([{ id: 4, pinned: true }, { id: 7, pinned: false }], { id: 4, pinned: false }).map((n) => n.id)",
          "[4, 7]",
        ],
        [
          "applyPin([{ id: 1, pinned: false }, { id: 2, pinned: true }, { id: 3, pinned: false }], { id: 3, pinned: true }).map((n) => n.id)",
          "[2, 3, 1]",
        ],
        [
          "(() => { const n = [{ id: 7, pinned: false }, { id: 4, pinned: false }]; applyPin(n, { id: 4, pinned: true }); return n[1].pinned; })()",
          "false",
        ],
      ],
      hint: "First `notes.map(...)` to swap in `saved`, then `.sort((a, b) => b.pinned - a.pinned)` on that new array.",
      solution: [
        "function applyPin(notes, saved) {",
        "  return notes",
        "    .map((n) => (n.id === saved.id ? saved : n))",
        "    .sort((a, b) => b.pinned - a.pinned);",
        "}",
      ],
    }),
    yourTurn({
      title: "Is it done?",
      task: 'Write `notDoneYet(checks)`. The definition of done is `["criteria", "tests", "migration", "review", "smoke test"]`. `checks` maps some of those names to `true` or `false`. Return the names, in that order, that aren\'t `true`.',
      starter: ["function notDoneYet(checks) {", "  return [];", "}"],
      tests: [
        [
          'notDoneYet({ criteria: true, tests: true, migration: true, review: true, "smoke test": true })',
          "[]",
        ],
        [
          "notDoneYet({ criteria: true, tests: false })",
          '["tests", "migration", "review", "smoke test"]',
        ],
        [
          "notDoneYet({})",
          '["criteria", "tests", "migration", "review", "smoke test"]',
        ],
      ],
      hint: "Keep the list in an array and `filter` it: keep a name when `checks[name] !== true`.",
      solution: [
        "const DONE = [",
        '  "criteria", "tests", "migration",',
        '  "review", "smoke test",',
        "];",
        "function notDoneYet(checks) {",
        "  return DONE.filter(",
        "    (name) => checks[name] !== true,",
        "  );",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Building a slice", [
      [
        "Migration",
        "A SQL file run once per database; also in schema.sql.",
        "ADD COLUMN pinned BOOLEAN NOT NULL DEFAULT false",
      ],
      [
        "Validation",
        "Only a boolean pinned; else 400.",
        'typeof pinned === "boolean"',
      ],
      [
        "Controller",
        "Parameterized UPDATE with the owner; 404 if no row.",
        "WHERE id = $2 AND user_id = $3",
      ],
      [
        "List order",
        "Sort in SQL, one rule for everyone.",
        "ORDER BY pinned DESC, created_at DESC",
      ],
      [
        "API test",
        "Prove the server before building the screen.",
        ".patch(`/api/notes/${id}`)",
      ],
      [
        "Client",
        "setPinned in notesApi, pinNote in useNotes.",
        "swap in the saved note, re-sort",
      ],
      [
        "Screen",
        "A button with aria-pressed, errors shown.",
        "onPin(note.id, !note.pinned)",
      ],
      [
        "Browser check",
        "Criteria that need every layer, Network panel open.",
        "pin, refresh, other user",
      ],
      [
        "Ship",
        "Migration, then code, then a smoke test.",
        "rollback is safe: old code ignores pinned",
      ],
      [
        "Definition of done",
        "The same finish line for every change.",
        "criteria, tests, migration, review, smoke",
      ],
    ]),
    quickCheck(
      "Pinning works locally and every test is green. What's still missing before it's done?",
      [
        "Nothing: green tests mean done",
        "Review, the production migration and a smoke test",
        "A rewrite with a router library",
      ],
      1,
      "Working on your laptop is only part of the definition of done. Someone else reviews the PR, the migration runs on the production database, the code ships, and a quick smoke test shows it works for real users.",
    ),
  ),
);
