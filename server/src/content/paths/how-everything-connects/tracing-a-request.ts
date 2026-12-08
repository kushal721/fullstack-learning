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

// Tracing a request: three places to look, a minimal reproduction, the
// Network panel, a request taken apart, reading the response, the server's
// terminal, the database with psql, a worked bug (the vanishing oldest
// note), the bug step by step, mistakes, practice and a recap.
export const tracingARequestModule = moduleLesson(
  "tracing-a-request",
  "Tracing a request",
  45,
  [
    "Turn a vague bug report into a minimal reproduction that fails every time.",
    "Read a request and its response in the Network panel: method, URL, status, headers, body.",
    "Find what the server did from its terminal, adding a temporary log where there is none.",
    "Check the rows in the database with psql and compare them with the response.",
    "Follow one real bug from report to the line that causes it.",
  ],

  part(
    "three-places",
    "Three places to look",
    explain(
      "In the last lesson you learned to bisect the layers. This one is about the tools for each look. A request leaves a trail in three places: the browser's DevTools, the server's terminal and the database. You follow one request through all three and compare what each one saw.",
    ),
    diagram([
      ["Network panel", "what was sent and received"],
      ["Server terminal", "what the server did"],
      ["psql", "what's really stored"],
    ]),
    keyPoints(
      "One request at a time: the one that misbehaves.",
      "At each place, write down what you saw.",
      "Where two places disagree, the bug is between them.",
    ),
  ),

  part(
    "repro",
    "First, a minimal reproduction",
    explain(
      "A report like “notes sometimes go missing” can't be traced: which request? First find a [[minimal-reproduction|minimal reproduction]]: the fewest steps that make the bug happen every time. Try it, then drop one step at a time and see if it still happens. What's left tells you a lot already, and it's how you'll prove the fix later.",
    ),
    code(
      "bash",
      "From a vague report to a reproduction",
      [
        "# Report: “my notes sometimes vanish”",
        "",
        "# Reproduction:",
        "# 1. Log in as demo@example.com",
        "# 2. Have exactly 20 notes",
        "# 3. Save a 21st note",
        "# 4. Refresh the page",
        "# Expected: 21 notes",
        "# Actual: 20; the oldest is gone",
      ],
      {
        5: "found by trying 5, 19, 20 and 21 notes",
        9: "the evidence starts here",
      },
    ),
    quickCheck(
      "Which of these is a minimal reproduction?",
      [
        "“The app is broken sometimes.”",
        "“Log in, save a note with a 101-character title: no error shows.”",
        "“I clicked around for ten minutes and then a note was gone.”",
      ],
      1,
      "It names the exact steps and input, and it happens every time. The others can't be repeated on purpose, so you couldn't trace them or prove a fix.",
    ),
  ),

  part(
    "network-panel",
    "The Network panel",
    explain(
      "Open [[devtools|DevTools]] (F12), pick the [[network-panel|Network panel]] and filter by **Fetch/XHR** so only API calls show. Reproduce the bug and each request appears as a row. It sits right on the boundary between browser and server, so it answers the big question first: did the browser send the right thing, and what exactly came back?",
    ),
    reference("What the Network panel shows", [
      [
        "Name and status",
        "The URL and the status code. Red rows failed.",
        "notes   201",
      ],
      [
        "(failed)",
        "No response at all: nothing listening, or offline.",
        "status (failed), no body",
      ],
      [
        "Headers",
        "Method, URL, request and response headers.",
        "Cookie: token=eyJhbGci…",
      ],
      [
        "Payload",
        "The body the browser sent.",
        '{"title":"Shopping","content":"Milk"}',
      ],
      [
        "Response",
        "The body that came back, as text.",
        '{"error":"Please log in"}',
      ],
      ["Timing", "How long the round trip took.", "Waiting: 38 ms"],
    ]),
    keyPoints(
      "Tick **Preserve log** so a refresh doesn't clear the list.",
      "No row at all: the request was never sent. The bug is in React.",
      "Right-click a row → Copy as cURL to resend it outside the app.",
    ),
  ),

  part(
    "request",
    "A request, taken apart",
    explain(
      "Click a row and read the request against the [[data-contract|data contract]]: the method and path the route expects, a JSON body with the right field names, and the login cookie. Each part has a layer that made it, so a wrong part points straight at its file.",
    ),
    anatomy(
      "Saving a note, as the Network panel shows it",
      [
        "POST /api/notes",
        "Content-Type: application/json",
        "Cookie: token=eyJhbGci…",
        '{"title":"Shopping","content":"Milk"}',
      ],
      [
        [
          "POST /api/notes",
          "method and path",
          'Set by `createNote` in notesApi.js. Must match `notesRoutes.post("/")`.',
        ],
        [
          "Content-Type: application/json",
          "body format",
          "Set by `request()`. Without it, `express.json()` leaves `req.body` empty.",
        ],
        [
          "Cookie: token=eyJhbGci…",
          "who you are",
          'Added by the browser because of `credentials: "include"`. Missing: 401.',
        ],
        [
          '{"title":"Shopping","content":"Milk"}',
          "the note",
          "From the form's state. The field names must be the ones `validateNote` reads.",
        ],
      ],
    ),
  ),

  part(
    "response",
    "Reading the response",
    explain(
      "Then read what came back. The status says how it went, the body says what the server meant. A `201` with the note means it's stored. A `4xx` with an `error` is the server refusing on purpose. A `500` means the server crashed somewhere: the body hides the details on purpose, so the next place to look is the server's terminal.",
    ),
    code(
      "http",
      "The response to the save",
      [
        "HTTP/1.1 201 Created",
        "Content-Type: application/json",
        "",
        '{"id":21,"title":"Shopping",',
        ' "content":"Milk",',
        ' "created_at":"2026-12-08T09:14:03Z",',
        ' "updated_at":"2026-12-08T09:14:03Z"}',
      ],
      {
        1: "stored: the INSERT worked",
        4: "the id the database gave it",
      },
    ),
    quickCheck(
      "Saving shows “Something went wrong”. The Network panel shows `POST /api/notes` with status 500. Where do you look next?",
      [
        "The response body, for the details",
        "The terminal running the backend",
        "The form's state",
      ],
      1,
      "The error handler sends only `Something went wrong` so it leaks nothing, and logs the real error with `console.error(err)`. That log is in the terminal where the backend runs.",
    ),
  ),

  part(
    "server",
    "The server's terminal",
    explain(
      "The backend runs with `npm run dev` in a terminal, and that's where its output goes. The Notes App logs very little: no line per request, only `console.error(err)` in the error handler when something throws. So a crash shows its error and stack there, but a request that “works wrongly” leaves no trace. To see one, add a temporary log, reproduce, read it, then remove it.",
    ),
    code(
      "js",
      "A temporary log in the controller",
      [
        "export async function listNotes(req, res) {",
        "  const result = await pool.query(…);",
        "  console.log(",
        '    "listNotes", req.user.id,',
        "    result.rowCount,",
        "  );",
        "  res.json(result.rows);",
        "}",
      ],
      {
        3: "temporary: remove it once you know",
        4: "who asked",
        5: "how many rows the query returned",
      },
    ),
    inTheNotesApp(
      "The only server logging is `console.error(err)` in the error handler, before it answers 500 or “Invalid JSON”. There is no request logging.",
      { fileId: "backend/src/app.js" },
    ),
  ),

  part(
    "psql",
    "The database with psql",
    explain(
      "The `notes` table is the [[source-of-truth|source of truth]], so look at it directly with [[psql|psql]], not through the app. Connect with the same `DATABASE_URL` the backend uses and run a `SELECT` that asks exactly your question. If the rows are right and the response is wrong, the server's code is to blame; if the rows are wrong, look at what wrote them.",
    ),
    code(
      "sql",
      "Questions to ask the table",
      [
        '-- psql "$DATABASE_URL"',
        "SELECT id, email FROM users;",
        "",
        "SELECT count(*) FROM notes",
        " WHERE user_id = 1;",
        "",
        "SELECT id, title, created_at",
        "  FROM notes WHERE user_id = 1",
        " ORDER BY created_at",
        " LIMIT 3;",
      ],
      {
        2: "which id is the user you logged in as?",
        4: "how many notes are really stored",
        7: "the oldest three",
      },
    ),
  ),

  part(
    "worked",
    "A worked bug: the vanishing oldest note",
    explain(
      "Now the reproduction from earlier. Suppose a teammate added `LIMIT 20` to `listNotes` to “make it faster”. Follow the GET after the refresh. Network panel: `GET /api/notes`, status 200, 20 notes in the body, and the oldest, “Welcome to your notes”, isn't among them. psql: `count` says 21. Stored but not sent: the bug is in the server's read.",
    ),
    code(
      "sql",
      "The query in listNotes, with the planted bug",
      [
        "SELECT id, title, content,",
        "       created_at, updated_at",
        "  FROM notes",
        " WHERE user_id = $1",
        " ORDER BY created_at DESC",
        " LIMIT 20",
      ],
      { 5: "newest first", 6: "the 21st, the oldest, is cut off" },
    ),
    keyPoints(
      "Request: right. GET /api/notes with the cookie.",
      "Rows: right. 21 in the table.",
      "Response: wrong. Only 20 sent.",
      "So the cause is between rows and response: the SELECT.",
    ),
    inTheNotesApp(
      "The real `listNotes` has no `LIMIT`: it returns all of the user's notes, newest first. The bug here is planted.",
      { fileId: "backend/src/controllers/notesController.js" },
    ),
  ),

  part(
    "worked-trace",
    "The bug, step by step",
    explain(
      "Here the database is an array and the query is a function, with a limit of 2 instead of 20 so it fits. Compare the two counts at the end: what's stored and what's sent. That comparison is exactly what you did with psql and the Network panel.",
    ),
    trace(
      "Stored three, sent two",
      [
        "function listNotes(rows, userId) {",
        "  const mine = rows.filter(",
        "    (r) => r.userId === userId);",
        "  return mine.slice(0, 2);",
        "}",
        "const rows = [",
        "  { id: 3, userId: 1 },",
        "  { id: 2, userId: 1 },",
        "  { id: 1, userId: 1 },",
        "];",
        "const sent = listNotes(rows, 1);",
        "console.log(rows.length, sent.length);",
      ],
      [
        {
          line: 6,
          note: "The table: three notes for user 1, newest first.",
          vars: [
            ["listNotes", "ƒ listNotes(rows, userId)"],
            ["rows", "[{ id: 3, … }, { id: 2, … }, { id: 1, … }]"],
          ],
        },
        {
          line: 2,
          note: "WHERE user_id = $1: all three are user 1's.",
          vars: [
            ["rows", "[{ id: 3, … }, { id: 2, … }, { id: 1, … }]"],
            ["userId", "1"],
            ["mine", "[{ id: 3, … }, { id: 2, … }, { id: 1, … }]"],
          ],
          stack: ["listNotes"],
        },
        {
          line: 4,
          note: "LIMIT 2: the oldest note, id 1, is dropped here.",
          vars: [
            ["rows", "[{ id: 3, … }, { id: 2, … }, { id: 1, … }]"],
            ["userId", "1"],
            ["mine", "[{ id: 3, … }, { id: 2, … }, { id: 1, … }]"],
          ],
          stack: ["listNotes"],
        },
        {
          line: 11,
          note: "The response body: two notes.",
          vars: [
            ["listNotes", "ƒ listNotes(rows, userId)"],
            ["rows", "[{ id: 3, … }, { id: 2, … }, { id: 1, … }]"],
            ["sent", "[{ id: 3, … }, { id: 2, … }]"],
          ],
        },
        {
          line: 12,
          note: "Stored 3, sent 2. The bug is in the read, not the save.",
          vars: [
            ["listNotes", "ƒ listNotes(rows, userId)"],
            ["rows", "[{ id: 3, … }, { id: 2, … }, { id: 1, … }]"],
            ["sent", "[{ id: 3, … }, { id: 2, … }]"],
          ],
          output: "3 2",
        },
      ],
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Trusting the screen as the database",
      wrong: ["// 20 cards on screen,", "// so 20 notes are stored"],
      problem:
        "The screen shows a copy, filtered by the API and React. It can't tell you what's stored.",
      right: [
        "// psql:",
        "// SELECT count(*) FROM notes",
        "//  WHERE user_id = 1;",
      ],
      why: "Ask the source of truth directly. Then compare it with the response.",
    }),
    mistake({
      title: "Leaving the debug log in",
      wrong: [
        "console.log(",
        '  "body", req.body, "cookies", req.cookies,',
        ");",
      ],
      problem:
        "Left in, it prints every user's notes and login token into the server's logs.",
      right: [
        "// removed once the bug was found;",
        "// a test now guards the behaviour",
      ],
      why: "Temporary logs are for one investigation. Logs that stay must never hold secrets or private data.",
    }),
    mistake({
      title: "Tracing without a reproduction",
      wrong: ["// refresh again and again,", "// hoping it happens this time"],
      problem:
        "You can't tell which request to look at, or whether a change fixed it.",
      right: [
        "// 1. 20 notes  2. save one",
        "// 3. refresh   4. count the cards",
      ],
      why: "A minimal reproduction makes the bug happen on demand, so every look is at the right request.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Read a Network panel row",
      task: 'Write `readEntry(entry)`. If `entry.failed` is true, return `"no response"`. Otherwise use `entry.status`: 401 → `"cookie"`, 400 → `"body"`, 500 or more → `"terminal"`, anything else → `"ok"`.',
      starter: [
        "function readEntry(entry) {",
        '  if (entry.status === 401) return "cookie";',
        '  return "ok";',
        "}",
      ],
      tests: [
        ["readEntry({ failed: true })", '"no response"'],
        ["readEntry({ status: 401 })", '"cookie"'],
        ["readEntry({ status: 400 })", '"body"'],
        ["readEntry({ status: 502 })", '"terminal"'],
        ["readEntry({ status: 201 })", '"ok"'],
      ],
      hint: "Check `failed` first: a failed row has no status at all. Then compare the status, with `>= 500` for server errors.",
      solution: [
        "function readEntry(entry) {",
        '  if (entry.failed) return "no response";',
        '  if (entry.status === 401) return "cookie";',
        '  if (entry.status === 400) return "body";',
        '  if (entry.status >= 500) return "terminal";',
        '  return "ok";',
        "}",
      ],
    }),
    yourTurn({
      title: "Stored but not sent",
      task: "Write `missingIds(rows, body)`. `rows` is what psql shows and `body` is the response's list of notes; both are arrays of objects with an `id`. Return the ids that are in `rows` but not in `body`, in the order of `rows`.",
      starter: ["function missingIds(rows, body) {", "  return [];", "}"],
      tests: [
        [
          "missingIds([{ id: 3 }, { id: 2 }, { id: 1 }], [{ id: 3 }, { id: 2 }])",
          "[1]",
        ],
        ["missingIds([{ id: 1 }], [{ id: 1 }])", "[]"],
        ["missingIds([{ id: 5 }, { id: 4 }], [])", "[5, 4]"],
      ],
      hint: "Make a list of the ids in `body`, then keep the rows whose id isn't in it, and map them to their ids.",
      solution: [
        "function missingIds(rows, body) {",
        "  const sent = body.map((note) => note.id);",
        "  return rows",
        "    .filter((row) => !sent.includes(row.id))",
        "    .map((row) => row.id);",
        "}",
      ],
    }),
    yourTurn({
      title: "Shrink the reproduction",
      task: "Write `minimize(steps, stillFails)`. Go through `steps` once, in order. Try leaving each step out of what you've kept so far: if `stillFails(withoutIt)` is true, drop it for good. Return the steps you kept.",
      starter: [
        "function minimize(steps, stillFails) {",
        "  return steps;",
        "}",
      ],
      tests: [
        [
          'minimize(["log in", "open menu", "have 20 notes", "change theme", "save a note", "refresh"], (s) => s.includes("have 20 notes") && s.includes("save a note") && s.includes("refresh"))',
          '["have 20 notes", "save a note", "refresh"]',
        ],
        [
          'minimize(["log in", "save a note"], (s) => s.length === 2)',
          '["log in", "save a note"]',
        ],
        ['minimize(["a", "b", "c"], () => true)', "[]"],
      ],
      hint: "Keep a `kept` array. For each step, build `kept.filter((s) => s !== step)` and replace `kept` with it when the bug still happens.",
      solution: [
        "function minimize(steps, stillFails) {",
        "  let kept = steps;",
        "  for (const step of steps) {",
        "    const without = kept.filter(",
        "      (s) => s !== step);",
        "    if (stillFails(without)) kept = without;",
        "  }",
        "  return kept;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Tracing cheat sheet", [
      [
        "Minimal reproduction",
        "The fewest steps that fail every time.",
        "20 notes, save one, refresh",
      ],
      [
        "Network panel",
        "DevTools → Network → Fetch/XHR.",
        "GET /api/notes   200",
      ],
      ["Payload", "The body the browser sent.", '{"title":"Shopping"}'],
      ["Response", "The body that came back.", '{"error":"Please log in"}'],
      [
        "(failed)",
        "No response: nothing listening, or offline.",
        "TypeError: Failed to fetch",
      ],
      [
        "Server terminal",
        "Where console.error(err) prints a crash.",
        "npm run dev",
      ],
      [
        "Temporary log",
        "Add, reproduce, read, remove.",
        "console.log(result.rowCount)",
      ],
      [
        "psql",
        "Ask the source of truth directly.",
        "SELECT count(*) FROM notes;",
      ],
      [
        "Stored ≠ sent",
        "Rows right, response wrong: the server's read.",
        "21 rows, 20 in the body",
      ],
    ]),
    quickCheck(
      "Saving a note: the Network panel shows the request with no `Cookie` header, and the response is 401. Which layer do you look at?",
      [
        "The SQL INSERT",
        "The browser side: how the request is sent",
        "The validation rules",
      ],
      1,
      'The server answered 401 correctly: no cookie, no user. The request itself was wrong, so the cause is on the browser side, such as a fetch that skips `request()` and its `credentials: "include"`, or a login cookie that expired or was never set.',
    ),
  ),
);
