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

// Loading the notes, end to end: the whole trip, the effect that starts it,
// the request on the wire, the server's side, the JSON that comes back, one
// load step by step, loading, error, empty and loaded, when a hop fails,
// stale copies, mistakes, practice and a recap.
export const loadingTheNotesModule = moduleLesson(
  "loading-the-notes",
  "Loading the notes, end to end",
  40,
  [
    "Follow the notes from the dashboard appearing, through GET /api/notes and SQL, back to the list.",
    "Name what crosses each boundary: the cookie, the user id, the rows, the JSON array.",
    "Show a loading state, an error, an empty state and the list, each at the right time.",
    "Say what the screen shows when the cookie, the server or the network fails.",
    "Explain why the notes on screen are a copy that can go stale.",
  ],

  part(
    "the-trip",
    "From an empty page to your list",
    explain(
      "Saving sends one note up. Loading brings all of yours down. The dashboard appears, `useNotes` asks the API for the notes, the server checks the cookie, runs one SELECT for your rows and answers with a JSON array. React stores it in state and draws a card per note. Every [[app-layers|layer]] takes part, in the same order as a save.",
    ),
    diagram([
      ["Dashboard", "useNotes()"],
      ["getNotes()", "GET /api/notes"],
      ["Express", "requireAuth"],
      ["listNotes", "SELECT …"],
      ["State", "notes list"],
    ]),
    inTheNotesApp(
      "`Dashboard.jsx` never fetches anything itself. It calls `useNotes()` and only decides what to show from `notes`, `isLoading` and `error`.",
      { fileId: "frontend/src/pages/Dashboard.jsx" },
    ),
  ),

  part(
    "the-effect",
    "The effect that starts it",
    explain(
      'Nothing loads until the dashboard is on screen. Then the effect in `useNotes` runs once (the empty `[]` at the end) and calls `getNotes()`, which is just `request("/api/notes")`. Whatever happens, one of three setters runs. The `ignore` flag drops a late answer if the dashboard has gone, for example after you log out.',
    ),
    code(
      "js",
      "The load in useNotes.js",
      [
        "useEffect(() => {",
        "  let ignore = false;",
        "  getNotes()",
        "    .then((loaded) => {",
        "      if (!ignore) setNotes(loaded);",
        "    })",
        "    .catch((err) => {",
        "      if (!ignore) setError(err.message);",
        "    })",
        "    .finally(() => {",
        "      if (!ignore) setIsLoading(false);",
        "    });",
        "  return () => { ignore = true; };",
        "}, []);",
      ],
      {
        3: 'request("/api/notes"): a GET',
        5: "success: the array from the server",
        8: "failure: the message request() threw",
        11: "either way, loading is over",
        14: "[]: once, when the dashboard appears",
      },
    ),
  ),

  part(
    "on-the-wire",
    "What crosses the network",
    explain(
      'A GET has no body. The only thing the browser sends besides the URL is the login cookie, added by itself because `request()` sets `credentials: "include"`. The request says nothing about which user you are: the server works that out from the token. In development, Vite\'s proxy forwards `/api` from port 5173 to the API on 3000.',
    ),
    anatomy(
      "The request getNotes() sends",
      ["GET /api/notes HTTP/1.1", "Cookie: token=eyJhbGciOiJIUzI1NiJ9…"],
      [
        ["GET", "method", "Read only: nothing changes on the server."],
        [
          "/api/notes",
          "the collection",
          "All of the logged-in user's notes, not one note.",
        ],
        [
          "Cookie",
          "added by the browser",
          "Page code never touches it; it's httpOnly.",
        ],
        [
          "token=",
          "the signed JWT",
          "The only proof of who is asking. No user id in the URL.",
        ],
      ],
    ),
  ),

  part(
    "server-side",
    "The server's side",
    explain(
      "`express.json()` has nothing to read, `cookieParser()` turns the Cookie header into `req.cookies`, and `requireAuth` verifies the token and sets `req.user`. Then `listNotes` runs one [[parameterized-query|parameterized query]]. The user id comes from the token, never from the request, so you can only ever load your own rows.",
    ),
    code(
      "js",
      "listNotes in notesController.js (rewrapped)",
      [
        "export async function listNotes(req, res) {",
        "  const result = await pool.query(",
        "    `SELECT id, title, content,",
        "            created_at, updated_at",
        "       FROM notes",
        "      WHERE user_id = $1",
        "      ORDER BY created_at DESC`,",
        "    [req.user.id],",
        "  );",
        "  res.json(result.rows);",
        "}",
      ],
      {
        3: "user_id is not selected: it stays on the server",
        6: "only your rows",
        7: "newest first, decided by the database",
        8: "set by requireAuth from the token",
        10: "200 and the rows as a JSON array",
      },
    ),
  ),

  part(
    "the-answer",
    "The JSON that comes back",
    explain(
      "`result.rows` is an array of plain objects, one per row. `res.json` turns it into text, and the timestamps, which pg gives as `Date` objects, become ISO strings on the way. That array is the [[data-contract|contract]] for this route: `NoteCard` reads exactly these fields. No notes yet is still a `200`, with `[]`.",
    ),
    code(
      "http",
      "The response, with one note shown in full",
      [
        "HTTP/1.1 200 OK",
        "Content-Type: application/json",
        "",
        "[{",
        '  "id": 2,',
        '  "title": "Milk",',
        '  "content": "",',
        '  "created_at": "2026-12-08T09:12:00.000Z",',
        '  "updated_at": "2026-12-08T09:12:00.000Z"',
        '}, { "id": 1, "title": "Ideas", … }]',
      ],
      {
        4: "an array, even for one note",
        5: "the key React uses for each card",
        8: "a string now, not a Date",
      },
    ),
    keyPoints(
      "Up: a URL and a cookie. Down: an array of notes.",
      "The order comes from ORDER BY, not from React.",
      "An empty list is 200 with [], not 404.",
    ),
  ),

  part(
    "step-by-step",
    "One load, step by step",
    explain(
      "A model of the trip with no network: an array stands in for the table, `listNotes` filters and picks columns like the SELECT, and `JSON.stringify` and `JSON.parse` are the two ends of the wire. User 7 loads their notes.",
    ),
    trace(
      "A load, from table to state",
      [
        "let isLoading = true;",
        "let notes = [];",
        "const rows = [",
        '  { id: 1, user_id: 7, title: "Milk" },',
        '  { id: 2, user_id: 8, title: "Rent" },',
        "];",
        "function listNotes(userId) {",
        "  const mine = rows",
        "    .filter((r) => r.user_id === userId)",
        "    .map(({ id, title }) => ({ id, title }));",
        "  return JSON.stringify(mine);",
        "}",
        "const body = listNotes(7);",
        "notes = JSON.parse(body);",
        "isLoading = false;",
      ],
      [
        {
          line: 1,
          note: "The first render: loading, and no notes yet.",
          vars: [["isLoading", "true"]],
        },
        {
          line: 2,
          note: "notes starts as an empty array, so the list draws nothing.",
          vars: [
            ["isLoading", "true"],
            ["notes", "[]"],
          ],
        },
        {
          line: 3,
          note: "The notes table: one row for user 7, one for user 8.",
          vars: [
            ["isLoading", "true"],
            ["notes", "[]"],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
          ],
        },
        {
          line: 13,
          note: "The request arrives; requireAuth found user 7 in the token.",
          vars: [
            ["isLoading", "true"],
            ["notes", "[]"],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
          ],
        },
        {
          line: 9,
          note: "WHERE user_id = $1: user 8's note is left out.",
          vars: [
            ["isLoading", "true"],
            ["notes", "[]"],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
            ["userId", "7"],
          ],
          stack: ["listNotes"],
        },
        {
          line: 10,
          note: "Only the selected columns: user_id never leaves.",
          vars: [
            ["isLoading", "true"],
            ["notes", "[]"],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
            ["userId", "7"],
            ["mine", '[{ id: 1, title: "Milk" }]'],
          ],
          stack: ["listNotes"],
        },
        {
          line: 11,
          note: "res.json: the array becomes text to send.",
          vars: [
            ["isLoading", "true"],
            ["notes", "[]"],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
            ["userId", "7"],
            ["mine", '[{ id: 1, title: "Milk" }]'],
          ],
          stack: ["listNotes"],
        },
        {
          line: 13,
          note: "Text is all that crosses the network.",
          vars: [
            ["isLoading", "true"],
            ["notes", "[]"],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
            ["body", '\'[{"id":1,"title":"Milk"}]\''],
          ],
        },
        {
          line: 14,
          note: "request() parses it; useNotes calls setNotes.",
          vars: [
            ["isLoading", "true"],
            ["notes", '[{ id: 1, title: "Milk" }]'],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
            ["body", '\'[{"id":1,"title":"Milk"}]\''],
          ],
        },
        {
          line: 15,
          note: "finally: loading is over. React redraws with one card.",
          vars: [
            ["isLoading", "false"],
            ["notes", '[{ id: 1, title: "Milk" }]'],
            ["rows", "[{ id: 1, … }, { id: 2, … }]"],
            ["body", '\'[{"id":1,"title":"Milk"}]\''],
          ],
        },
      ],
    ),
  ),

  part(
    "four-screens",
    "Loading, error, empty and loaded",
    explain(
      "Before the answer, `notes` is `[]` just like a user with no notes, so the dashboard can't use the list alone. It shows a [[loading-state|loading state]] while `isLoading` is true, the error if there is one, and an [[empty-state|empty state]] only when loading finished, nothing failed and the list is really empty.",
    ),
    code(
      "jsx",
      "Dashboard.jsx (shortened)",
      [
        "const { notes, isLoading, error } =",
        "  useNotes();",
        "// …",
        "{isLoading && <p>Loading notes…</p>}",
        '{error && <p role="alert">{error}</p>}',
        "{!isLoading && !error &&",
        "  notes.length === 0 && (",
        "  <p>",
        "    No notes yet. Write your first one above.",
        "  </p>",
        ")}",
        "{notes.map((note) => (",
        "  <NoteCard key={note.id} note={note} />",
        "))}",
      ],
      {
        4: "until the request finishes",
        5: "the message request() threw",
        6: "all three must be true",
        12: "nothing to map while loading",
      },
    ),
    quickCheck(
      "The request worked and the server answered 200 with []. What does the dashboard show?",
      [
        "Loading notes…",
        "No notes yet. Write your first one above.",
        "An error",
      ],
      1,
      "isLoading is false after finally, error is still null and the list is empty, so only the empty state shows. 200 with [] is a success, not an error.",
    ),
  ),

  part(
    "when-it-fails",
    "When a hop fails",
    explain(
      "Any hop can fail, and each failure arrives in the same place: `request()` throws, `.catch` puts `err.message` in `error`, and the dashboard shows it. The Notes App doesn't send you back to the login page on a 401 here; you just see the message. Only the next page load, through `/api/auth/me`, would show the login page.",
    ),
    keyPoints(
      'Cookie missing or expired: requireAuth answers 401, you see "Please log in".',
      'Database down: pool.query throws, the error handler answers 500 "Something went wrong".',
      'No network: fetch itself rejects, you see the browser\'s message, e.g. "Failed to fetch".',
      "In every case isLoading still ends false, so the loading text goes away.",
    ),
    inTheNotesApp(
      "`request()` turns any response that isn't ok into an `Error` with the server's `error` text, so `useNotes` only needs one `.catch`.",
      { fileId: "frontend/src/services/request.js" },
    ),
  ),

  part(
    "stale",
    "A copy that can go stale",
    explain(
      "The `notes` state is a copy of your rows, taken once when the dashboard appeared. The table is the [[source-of-truth|source of truth]]. If you delete a note in another tab, this tab still shows it: [[stale-data|stale data]]. The Notes App doesn't refetch on focus or on a timer. It keeps its own changes in step by using what the server sends back.",
    ),
    keyPoints(
      "Save: addNote puts the server's saved note at the top.",
      "Edit: replaceNote swaps in the server's updated note.",
      "Delete: removeNote waits for the DELETE, then filters it out.",
      "Changes from elsewhere show only after a reload.",
    ),
    inTheNotesApp(
      "Every change in `useNotes` makes a new array from the server's answer, so the copy never drifts from what this tab did.",
      { fileId: "frontend/src/hooks/useNotes.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Starting with isLoading false",
      language: "jsx",
      wrong: ["const [isLoading, setIsLoading] =", "  useState(false);"],
      problem:
        'The first render has no notes and isn\'t "loading", so "No notes yet" flashes before your notes appear.',
      right: ["const [isLoading, setIsLoading] =", "  useState(true);"],
      why: "The load starts straight away, so the first render is already waiting.",
    }),
    mistake({
      title: "An empty state that ignores loading and errors",
      language: "jsx",
      wrong: ["{notes.length === 0 && <p>No notes yet.</p>}"],
      problem:
        'While loading, and after a failure, notes is [] too, so the page says "No notes yet" to a user who has fifty.',
      right: [
        "{!isLoading && !error &&",
        "  notes.length === 0 && <p>No notes yet.</p>}",
      ],
      why: "Empty means the request worked and returned nothing.",
    }),
    mistake({
      title: "Taking the user id from the request",
      wrong: [
        "const userId = req.query.userId;",
        "pool.query(",
        '  "SELECT … WHERE user_id = $1", [userId]);',
      ],
      problem:
        "Anyone can change ?userId=7 to 8 in the URL and read someone else's notes.",
      right: [
        "pool.query(",
        '  "SELECT … WHERE user_id = $1",',
        "  [req.user.id]);",
      ],
      why: "req.user comes from the signed token, which the browser can't fake.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Which screen?",
      task: 'Write `screenFor({ isLoading, error, notes })` returning `"loading"`, `"error"`, `"empty"` or `"list"`. Loading wins over everything, then an error, then an empty list.',
      starter: [
        "function screenFor({ isLoading, error, notes }) {",
        '  if (notes.length === 0) return "empty";',
        '  return "list";',
        "}",
      ],
      tests: [
        ["screenFor({ isLoading: true, error: null, notes: [] })", '"loading"'],
        [
          'screenFor({ isLoading: false, error: "Please log in", notes: [] })',
          '"error"',
        ],
        ["screenFor({ isLoading: false, error: null, notes: [] })", '"empty"'],
        [
          'screenFor({ isLoading: false, error: null, notes: [{ id: 1, title: "Milk" }] })',
          '"list"',
        ],
      ],
      hint: "Check `isLoading` first, then `error`, then `notes.length`.",
      solution: [
        "function screenFor({ isLoading, error, notes }) {",
        '  if (isLoading) return "loading";',
        '  if (error) return "error";',
        '  if (notes.length === 0) return "empty";',
        '  return "list";',
        "}",
      ],
    }),
    yourTurn({
      title: "Load and settle",
      task: 'Write `async loadNotes(fetchNotes)` returning `{ isLoading, error, notes }` once the load is over. `fetchNotes()` resolves to `{ ok, json }` (where `json()` is async) or rejects if the network fails. Not ok: `error` is the body\'s `error`, or `"Something went wrong"`. A rejection: `error` is its message. `isLoading` always ends `false`.',
      starter: [
        "async function loadNotes(fetchNotes) {",
        "  const res = await fetchNotes();",
        "  const notes = await res.json();",
        "  return { isLoading: false, error: null, notes };",
        "}",
      ],
      tests: [
        [
          'loadNotes(async () => ({ ok: true, json: async () => [{ id: 1, title: "Milk" }] }))',
          '{ isLoading: false, error: null, notes: [{ id: 1, title: "Milk" }] }',
        ],
        [
          'loadNotes(async () => ({ ok: false, json: async () => ({ error: "Please log in" }) }))',
          '{ isLoading: false, error: "Please log in", notes: [] }',
        ],
        [
          "loadNotes(async () => ({ ok: false, json: async () => null }))",
          '{ isLoading: false, error: "Something went wrong", notes: [] }',
        ],
        [
          'loadNotes(async () => { throw new TypeError("Failed to fetch"); })',
          '{ isLoading: false, error: "Failed to fetch", notes: [] }',
        ],
      ],
      hint: "Wrap it in `try`/`catch`. After `json()`, `throw new Error(data?.error ?? …)` when `!res.ok`, and set `error` from `err.message` in the catch.",
      solution: [
        "async function loadNotes(fetchNotes) {",
        "  const state = { isLoading: true, error: null, notes: [] };",
        "  try {",
        "    const res = await fetchNotes();",
        "    const data = await res.json();",
        "    if (!res.ok) {",
        '      throw new Error(data?.error ?? "Something went wrong");',
        "    }",
        "    state.notes = data;",
        "  } catch (err) {",
        "    state.error = err.message;",
        "  }",
        "  state.isLoading = false;",
        "  return state;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Loading the notes, hop by hop", [
      [
        "Starts it",
        "The effect in useNotes, once, when the dashboard appears.",
        "useEffect(() => { … }, [])",
      ],
      [
        "API code",
        "getNotes() calls request() with a GET.",
        'request("/api/notes")',
      ],
      [
        "On the wire",
        "No body. The browser adds the cookie.",
        "GET /api/notes\nCookie: token=…",
      ],
      [
        "Server",
        "requireAuth sets req.user from the token.",
        "req.user = { id: 7 }",
      ],
      [
        "Database",
        "Your rows only, newest first.",
        "WHERE user_id = $1\nORDER BY created_at DESC",
      ],
      [
        "Answer",
        "200 and an array; [] when there are none.",
        '[{ "id": 2, "title": "Milk", … }]',
      ],
      [
        "Back in React",
        "setNotes, then setIsLoading(false) in finally.",
        "setNotes(loaded)",
      ],
      [
        "Four screens",
        "Loading, error, empty, list, checked in that order.",
        "!isLoading && !error && …",
      ],
      [
        "Failures",
        "401, 500 and network errors all end in error.",
        '"Please log in"',
      ],
      ["Stale copy", "State is a copy; other tabs' changes need a reload."],
    ]),
    quickCheck(
      "You log in as user 7 and load the dashboard. How does the server know to return only user 7's notes?",
      [
        "getNotes() sends the user id in the URL",
        "requireAuth reads it from the signed token in the cookie",
        "React filters the list after it arrives",
      ],
      1,
      "The request carries only the cookie. requireAuth verifies the token and sets req.user, and listNotes puts req.user.id in WHERE user_id = $1, so other users' rows never leave the database.",
    ),
  ),
);
