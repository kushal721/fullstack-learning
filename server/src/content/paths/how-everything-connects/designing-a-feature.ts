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

// Designing a feature: start from a user story, write acceptance criteria,
// turn a criterion into a check step by step, walk the layers as one thin
// slice, the data, the API contract taken apart, the screen, security,
// tests and the deploy plan, the Notes App, mistakes, practice and a recap.
export const designingAFeatureModule = moduleLesson(
  "designing-a-feature",
  "Designing your next feature",
  45,
  [
    "Write a user story and acceptance criteria before any code.",
    "Walk a feature through every layer and decide what changes in each.",
    "Design the data contract for a new route, including its errors.",
    "Make the security, testing and deploy decisions up front.",
    "Plan the work as one thin vertical slice instead of one layer at a time.",
  ],

  part(
    "story",
    "Start with a user story",
    explain(
      "Every earlier topic taught one layer. Now you'll use all of them to plan something new: pinning a note. Before any code, write a [[user-story|user story]]: who wants what, and why. The “why” matters most. It tells you what “working” means, and it stops you building the clever version nobody asked for.",
    ),
    code(
      "bash",
      "The pinning story",
      [
        "As a user with many notes,",
        "I want to pin a note,",
        "so my important notes stay at the top.",
      ],
      {
        1: "who: a logged-in user, not an admin",
        2: "what: one action on one note",
        3: "why: this decides the sort order",
      },
    ),
    keyPoints(
      "Who, what and why, in the user's words.",
      "One story, one small feature you can finish.",
      "The why points at the real requirement: order.",
    ),
  ),

  part(
    "criteria",
    "Acceptance criteria",
    explain(
      "A story is vague on purpose. [[acceptance-criteria|Acceptance criteria]] make it exact: the checks that decide when you're done, written before you build. Each should be something you can test. “Pinning feels nice” isn't; “a pinned note shows above unpinned ones” is. Write the unhappy cases too: someone else's note, a bad value.",
    ),
    keyPoints(
      "A pinned note shows above unpinned ones.",
      "Pinning survives a page refresh and a new login.",
      "Unpinning puts the note back in date order.",
      "No one can pin another user's note.",
      "A bad value gets a 400 and changes nothing.",
    ),
    quickCheck(
      "Which of these is a good acceptance criterion for pinning?",
      [
        "Pinning should be fast and intuitive",
        "After a refresh, a pinned note is still first",
        "Use a boolean column",
      ],
      1,
      "It can be checked with a yes or no, and it says what the user sees. “Fast and intuitive” can't be tested as written, and the column type is a design decision, not a criterion.",
    ),
  ),

  part(
    "criterion-to-check",
    "A criterion becomes a check",
    explain(
      "Because a criterion is exact, you can turn it into code that answers yes or no. Here's the first one, “a pinned note shows above unpinned ones”, checked against some notes. Later, the same check becomes a real test.",
    ),
    trace(
      "Checking criterion 1",
      [
        "const notes = [",
        '  { id: 7, title: "Milk", pinned: false },',
        '  { id: 4, title: "Keys", pinned: true },',
        "];",
        "const byPin = (a, b) =>",
        "  Number(b.pinned) - Number(a.pinned);",
        "const shown = [...notes].sort(byPin);",
        "const ok = shown[0].pinned === true;",
        'console.log(ok ? "passes" : "fails");',
      ],
      [
        {
          line: 1,
          note: "Two notes, newest first, as the API sends them today. Keys is pinned but older, so it's second.",
          vars: [["notes", "[Milk, Keys]"]],
        },
        {
          line: 5,
          note: "The order the design asks for: compare `pinned` as numbers (true is 1, false is 0), bigger first.",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["byPin", "(a, b) => …"],
          ],
        },
        {
          line: 7,
          note: "Sort a copy. Keys (1) beats Milk (0), so Keys moves up. Equal notes keep their date order, because sort is stable.",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["byPin", "(a, b) => …"],
            ["shown", "[Keys, Milk]"],
          ],
        },
        {
          line: 8,
          note: "The criterion as a yes-or-no question: is the first note shown a pinned one?",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["byPin", "(a, b) => …"],
            ["shown", "[Keys, Milk]"],
            ["ok", "true"],
          ],
        },
        {
          line: 9,
          note: "It passes. Written this way, the criterion is already half a test.",
          vars: [
            ["notes", "[Milk, Keys]"],
            ["byPin", "(a, b) => …"],
            ["shown", "[Keys, Milk]"],
            ["ok", "true"],
          ],
          output: "passes",
        },
      ],
    ),
  ),

  part(
    "walk-the-layers",
    "Walk the layers as one slice",
    explain(
      "Now walk the [[app-layers|five layers]] and ask, for each, “what changes?” Then plan to build a [[vertical-slice|vertical slice]]: the smallest version that works through every layer at once, not the whole database first and the screen last. A thin slice shows early that the layers fit; then you polish it.",
    ),
    diagram([
      ["Database", "pinned column"],
      ["Express", "PATCH, sort"],
      ["API code", "setPinned()"],
      ["React", "Pin button"],
    ]),
    keyPoints(
      "Ask every layer: what changes, what crosses the boundary?",
      "The network layer itself doesn't change: it's still JSON over HTTP.",
      "Slice first, polish second: no icons until it works end to end.",
    ),
  ),

  part(
    "data",
    "The data: one column",
    explain(
      "The database is the [[source-of-truth|source of truth]], so pinning must live there, or it vanishes on refresh. One new column does it. Give it a default so every existing row is valid at once, and so old code that never mentions `pinned` keeps working: the expand step of [[expand-contract-migration|expand and contract]].",
    ),
    code(
      "sql",
      "The planned change (a migration)",
      [
        "ALTER TABLE notes",
        "  ADD COLUMN pinned BOOLEAN",
        "  NOT NULL DEFAULT false;",
      ],
      {
        2: "true or false, nothing else",
        3: "old rows become unpinned",
      },
    ),
    keyPoints(
      "State that must survive a refresh belongs in the database.",
      "A default makes old rows valid and old code safe.",
      "This is a [[db-migration|migration]]: plan it, review it, run it once.",
    ),
  ),

  part(
    "contract",
    "The API contract",
    explain(
      "Next, the [[data-contract|data contract]]. The Notes App's PUT needs a title, so reusing it would force the screen to resend the whole note. A small `PATCH /api/notes/:id` that takes only `{ pinned }` fits better. It returns the updated note, now with `pinned`. Adding a field isn't a [[breaking-change|breaking change]]: old clients just ignore it.",
    ),
    anatomy(
      "The new request",
      [
        "PATCH /api/notes/7",
        "Cookie: token=eyJ…",
        "Content-Type: application/json",
        '{ "pinned": true }',
      ],
      [
        [
          "PATCH",
          "change part",
          "PATCH changes some fields; PUT replaces the note.",
        ],
        [
          "7",
          "which note",
          "A path parameter. Not the owner: the server works that out.",
        ],
        [
          "token=eyJ…",
          "who's asking",
          "requireAuth already guards every notes route.",
        ],
        [
          '"pinned": true',
          "the only field",
          "Anything else is rejected with a 400.",
        ],
      ],
    ),
    reference("The contract, written down", [
      [
        "200",
        "The updated note, with pinned.",
        '{ "id": 7, "pinned": true, … }',
      ],
      ["400", "pinned is missing or not a boolean.", '{ "error": "…" }'],
      ["401", "No valid login cookie.", '{ "error": "Please log in" }'],
      [
        "404",
        "No such note, or someone else's.",
        '{ "error": "Note not found" }',
      ],
      [
        "GET /api/notes",
        "Every note now has pinned; pinned first, then newest.",
        "ORDER BY pinned DESC, created_at DESC",
      ],
    ]),
  ),

  part(
    "screen",
    "The screen and its state",
    explain(
      "On the screen: a Pin button on each `NoteCard`, and a function in `useNotes` that calls the API, then puts the saved note into state in the right place. Decide now whether to wait for the server or show the pin at once with an [[optimistic-update|optimistic update]]. The Notes App waits everywhere else, so pinning should too: one rule, fewer surprises.",
    ),
    keyPoints(
      "The button shows Pin or Unpin from note.pinned.",
      "useNotes replaces the note and re-sorts: pinned first.",
      "Waiting for the server means the screen never lies.",
      "aria-pressed tells screen readers whether it's pinned.",
    ),
  ),

  part(
    "security",
    "Security decisions",
    explain(
      "Decide the security rules before the code, because they shape the SQL. The route sits behind `requireAuth`, so `req.user` is known. The UPDATE must include `user_id`, an [[ownership-check|ownership check]], so another user's note gets 404. And the body is [[untrusted-input|untrusted input]]: accept only a real boolean `pinned`, never other fields like `user_id`.",
    ),
    code(
      "sql",
      "The planned UPDATE",
      [
        "UPDATE notes SET pinned = $1",
        " WHERE id = $2 AND user_id = $3",
        " RETURNING id, title, pinned;",
      ],
      {
        1: "a parameter, never glued into the SQL",
        2: "user_id from req.user, not the body",
        3: "the contract: send pinned back",
      },
    ),
    quickCheck(
      "Ben sends `PATCH /api/notes/7` for Ana's note. What should he get?",
      ["403 Forbidden", "404 Note not found", "200, but nothing changes"],
      1,
      "The Notes App answers 404 for notes you don't own, the same as for notes that don't exist, so nobody can learn which ids exist. With user_id in the WHERE, no row matches and the controller sends 404.",
    ),
  ),

  part(
    "tests-and-deploy",
    "Tests and the deploy plan",
    explain(
      "Each criterion becomes a test at the lowest layer that can show it. The order rule is server logic: an API test with supertest. The button is a component test. Surviving a refresh needs the whole stack: one browser check. Then the deploy plan: migration first, then code, then a [[smoke-test|smoke test]] in production.",
    ),
    reference("Criterion → test", [
      [
        "Pinned shows first",
        "API test: pin one, GET the list, check the order.",
        "list.body[0].title === 'Keys'",
      ],
      [
        "Other users can't pin",
        "API test with Ben's cookie on Ana's note.",
        "expect 404",
      ],
      ["Bad value → 400", "Unit test of the validation.", "{ pinned: 'yes' }"],
      [
        "Button toggles",
        "Component test with a mocked API.",
        "click Pin → setPinned(7, true)",
      ],
      [
        "Survives refresh",
        "Browser check through every layer.",
        "pin, reload, still first",
      ],
    ]),
    keyPoints(
      "Migration before code: old code ignores the new column.",
      "Code before the button is used: the API must exist first.",
      "Smoke test: pin a note in production, refresh, unpin.",
    ),
  ),

  part(
    "notes-app",
    "Pinning and the Notes App",
    explain(
      "Pinning is not in the Notes App. Nothing here exists yet: no column, no route, no button. That's the point: it's your next feature, and the next module builds it. Look at where each change will go, so the plan points at real files.",
    ),
    inTheNotesApp(
      "The notes table has no pinned column yet. A migration will add it, and this file needs it too, so new setups and the tests get it.",
      { fileId: "database/schema.sql" },
    ),
    inTheNotesApp(
      "`listNotes` sorts by `created_at DESC` only, and every RETURNING list will need `pinned` added.",
      { fileId: "backend/src/controllers/notesController.js" },
    ),
    inTheNotesApp(
      "`replaceNote` swaps one note in. Pinning needs the same, plus a re-sort.",
      { fileId: "frontend/src/hooks/useNotes.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Pinning only in React state",
      wrong: [
        "setNotes((current) =>",
        "  current.map((n) => n.id === id",
        "    ? { ...n, pinned: true } : n));",
      ],
      problem:
        "It looks done, until a refresh loads the notes from the API and the pin is gone. The database never heard of it.",
      right: [
        "const saved = await setPinned(id, true);",
        "setNotes((current) =>",
        "  current.map((n) =>",
        "    n.id === saved.id ? saved : n));",
      ],
      why: "The database is the source of truth. React's notes are a copy, updated from what the server returns.",
    }),
    mistake({
      title: "A new column without a default",
      language: "sql",
      wrong: ["ALTER TABLE notes", "  ADD COLUMN pinned BOOLEAN NOT NULL;"],
      problem:
        "Every existing note would be NULL, which NOT NULL forbids, so PostgreSQL refuses the migration on a table with rows.",
      right: [
        "ALTER TABLE notes",
        "  ADD COLUMN pinned BOOLEAN",
        "  NOT NULL DEFAULT false;",
      ],
      why: "The default fills in old rows and covers INSERTs from code that doesn't know about pinned.",
    }),
    mistake({
      title: "Forgetting the owner in the UPDATE",
      language: "sql",
      wrong: ["UPDATE notes SET pinned = $1", " WHERE id = $2;"],
      problem:
        "Any logged-in user can pin anyone's note by guessing ids. requireAuth only proves who you are, not what you own.",
      right: [
        "UPDATE notes SET pinned = $1",
        " WHERE id = $2 AND user_id = $3;",
      ],
      why: "Every notes query in the app filters by user_id. A new query must too.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Check the contract",
      task: 'Write `checkPinBody(body)` for the PATCH contract. Return `null` when `body` has only `pinned`, and it\'s `true` or `false`. If any other key is present, return `"Only pinned can change"`. Otherwise return `"pinned must be true or false"`.',
      starter: ["function checkPinBody(body) {", "  return null;", "}"],
      tests: [
        ["checkPinBody({ pinned: true })", "null"],
        ["checkPinBody({ pinned: false })", "null"],
        ['checkPinBody({ pinned: "yes" })', '"pinned must be true or false"'],
        ["checkPinBody({})", '"pinned must be true or false"'],
        [
          "checkPinBody({ pinned: true, user_id: 2 })",
          '"Only pinned can change"',
        ],
      ],
      hint: 'Check the keys first: `Object.keys(body).some((k) => k !== "pinned")`. Then `typeof body.pinned !== "boolean"`.',
      solution: [
        "function checkPinBody(body) {",
        "  const keys = Object.keys(body);",
        '  if (keys.some((k) => k !== "pinned")) {',
        '    return "Only pinned can change";',
        "  }",
        '  if (typeof body.pinned !== "boolean") {',
        '    return "pinned must be true or false";',
        "  }",
        "  return null;",
        "}",
      ],
    }),
    yourTurn({
      title: "Criterion 1 as code",
      task: "Write `pinnedFirst(notes)`. Each note has a `pinned` boolean. Return `true` if no unpinned note appears before a pinned one, else `false`. An empty list passes.",
      starter: ["function pinnedFirst(notes) {", "  return true;", "}"],
      tests: [
        ["pinnedFirst([])", "true"],
        ["pinnedFirst([{ pinned: true }, { pinned: false }])", "true"],
        ["pinnedFirst([{ pinned: false }, { pinned: true }])", "false"],
        ["pinnedFirst([{ pinned: false }, { pinned: false }])", "true"],
        [
          "pinnedFirst([{ pinned: true }, { pinned: false }, { pinned: true }])",
          "false",
        ],
      ],
      hint: "Walk the list with a flag. Set it when you see an unpinned note; a pinned note after that means it fails.",
      solution: [
        "function pinnedFirst(notes) {",
        "  let seenUnpinned = false;",
        "  for (const note of notes) {",
        "    if (!note.pinned) seenUnpinned = true;",
        "    else if (seenUnpinned) return false;",
        "  }",
        "  return true;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Designing a feature", [
      [
        "User story",
        "Who wants what, and why, before any code.",
        "As a user, I want to pin a note…",
      ],
      [
        "Acceptance criteria",
        "Testable checks that decide when it's done, unhappy cases too.",
        "Pinning survives a refresh.",
      ],
      [
        "Walk the layers",
        "For each layer: what changes, what crosses the boundary?",
        "column → PATCH → setPinned → button",
      ],
      [
        "Data",
        "State that must last lives in the database, with a safe default.",
        "pinned BOOLEAN NOT NULL DEFAULT false",
      ],
      [
        "Contract",
        "Method, URL, body, every status and its JSON.",
        "PATCH /api/notes/:id { pinned }",
      ],
      [
        "Security",
        "Owner in the WHERE, only allowed fields, parameters.",
        "WHERE id = $2 AND user_id = $3",
      ],
      [
        "Tests",
        "Each criterion at the lowest layer that can show it.",
        "order → API test; refresh → browser",
      ],
      [
        "Deploy plan",
        "Migration, then code, then a smoke test.",
        "pin, refresh, unpin in production",
      ],
      [
        "Vertical slice",
        "Thin version through every layer first, then improve.",
        "no icons until it works end to end",
      ],
    ]),
    quickCheck(
      "You have a day. Which plan is a vertical slice?",
      [
        "Day 1: the full database design",
        "A plain Pin button working from table to screen",
        "The button and its styles, with a fake API",
      ],
      1,
      "A vertical slice is thin but goes through every layer, so you learn at once whether the column, the route, the API code and the screen fit together. The other plans finish one layer and leave the joins untested.",
    ),
  ),
);
