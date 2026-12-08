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
  scene,
  trace,
  yourTurn,
} from "../blocks.js";

// Saving a note, end to end: the whole trip, the click, out of the browser,
// through the middleware, into the database, the way back, when it fails, a
// save step by step, why it waits for the server, mistakes, practice and a
// recap.
export const savingANoteModule = moduleLesson(
  "saving-a-note",
  "Saving a note, end to end",
  45,
  [
    "Follow one click on Save through every layer of the Notes App and back.",
    "Name the file and function that handles the note at each hop.",
    "Explain what the user sees on a 400, a 401, a 500 and a network failure.",
    "Explain why the Notes App waits for the server instead of updating the screen first.",
  ],

  part(
    "overview",
    "One save, every layer",
    explain(
      "You type “Milk” and click Save. A second later it's at the top of your list. In between, the note crosses all five layers and comes back: that whole journey is its [[request-lifecycle]]. Step through it below, then this module follows each hop in the real code.",
    ),
    scene("one-note"),
    keyPoints(
      "Down: NoteForm → notesApi → request → fetch → Express → SQL.",
      "Back: row → JSON → note object → new state → redraw.",
      "Any step can stop it and send an error back instead.",
    ),
  ),

  part(
    "click",
    "The click",
    explain(
      "Clicking Save submits the form, and React calls `handleSave` in `NoteForm.jsx`. It stops the browser's own submit, which would reload the page, marks the form as saving and hands the controlled inputs' values to the API code. Then it waits.",
    ),
    anatomy(
      "The start of handleSave",
      [
        "event.preventDefault();",
        "setIsSaving(true);",
        "const note =",
        "  await createNote({ title, content });",
      ],
      [
        [
          "preventDefault",
          "no reload",
          "Without it the browser would send the form itself and reload.",
        ],
        [
          "setIsSaving(true)",
          "busy",
          "The button turns into a disabled “Saving…”.",
        ],
        [
          "await",
          "wait",
          "handleSave pauses here until the answer comes back.",
        ],
        [
          "createNote",
          "API code",
          "From notesApi.js: the screen never builds HTTP itself.",
        ],
      ],
    ),
  ),

  part(
    "out",
    "Out of the browser",
    explain(
      '`createNote` calls `request("/api/notes", { method: "POST", body })`, and `request.js` calls fetch with the body as JSON and `credentials: "include"`. The browser adds the `token` cookie by itself: no code in the app can even read it. In development, Vite\'s proxy passes the request on to Express on port 3000.',
    ),
    code(
      "http",
      "The request that leaves the browser",
      [
        "POST /api/notes HTTP/1.1",
        "Content-Type: application/json",
        "Cookie: token=eyJhbGciOi…",
        "",
        '{ "title": "Milk", "content": "" }',
      ],
      {
        1: "POST: make something new",
        3: "proof of who you are",
        5: "no user_id: the server works it out",
      },
    ),
  ),

  part(
    "middleware",
    "Through the middleware",
    explain(
      "Express runs the [[express-middleware|middleware]] in the order `app.js` lists it. `express.json()` turns the body into `req.body`, `cookieParser()` turns the Cookie header into `req.cookies`, the `/api/notes` router matches, and `requireAuth` checks the token. If it's missing, forged or expired, the request stops right there with `401`. Otherwise `req.user` is `{ id: 7 }` and the controller runs.",
    ),
    diagram([
      ["express.json", "req.body"],
      ["cookieParser", "req.cookies"],
      ["requireAuth", "req.user or 401"],
      ["createNote", "the controller"],
    ]),
    inTheNotesApp(
      "`notesRoutes.use(requireAuth)` comes before every route, so no notes code runs without a logged-in user.",
      { fileId: "backend/src/routes/notes.js" },
    ),
  ),

  part(
    "controller",
    "Into the database",
    explain(
      "The controller checks the note with `validateNote`: a blank title is a `400` and nothing is saved. Then one [[sql-insert|INSERT]] saves it, with `req.user.id` as the owner and the values passed as `$1, $2, $3`. [[sql-returning|RETURNING]] hands back the new row, so the server doesn't need a second query to learn the id. It answers `201` with that row.",
    ),
    code(
      "js",
      "createNote in notesController.js (inside)",
      [
        "const error = validateNote(req.body);",
        "if (error) {",
        "  return res.status(400).json({ error });",
        "}",
        'const { title, content = "" } = req.body;',
        "const result = await pool.query(",
        "  `INSERT INTO notes",
        "     (user_id, title, content)",
        "   VALUES ($1, $2, $3)",
        "   RETURNING id, title, content,",
        "     created_at, updated_at`,",
        "  [req.user.id, title.trim(), content],",
        ");",
        "res.status(201).json(result.rows[0]);",
      ],
      {
        3: "stop before the database",
        9: "values never glued into the SQL",
        10: "the row, with its new id",
        12: "owner from the cookie, not the body",
        14: "201 Created + the note as JSON",
      },
    ),
    quickCheck(
      "Where does the new note's `user_id` come from?",
      [
        "The request body",
        "req.user.id, set by requireAuth from the cookie",
        "The database picks a user",
      ],
      1,
      "The browser never sends a user id. requireAuth verifies the signed cookie and sets req.user, and the controller uses req.user.id, so nobody can save a note into another account.",
    ),
  ),

  part(
    "back",
    "The way back",
    explain(
      "The `201` response travels back. `request()` sees `response.ok`, reads the JSON and returns it, so `await createNote(...)` finally has the saved note, id and all. `handleSave` calls `onSaved(note)`, which is `addNote` from `useNotes`: it puts the note first in a [[immutable-update|new array]], and React redraws. One [[round-trip]], and the form clears.",
    ),
    code(
      "jsx",
      "After the await: NoteForm.jsx, then useNotes.js",
      [
        "onSaved(note);",
        'setTitle("");',
        'setContent("");',
        "// …finally: setIsSaving(false);",
        "",
        "function addNote(note) {",
        "  setNotes((current) => [note, ...current]);",
        "}",
      ],
      {
        1: "Dashboard passed addNote as onSaved",
        2: "cleared only after a success",
        7: "a new array, so React re-renders",
      },
    ),
    keyPoints(
      "The list gets the server's note, not what you typed.",
      "No second request: the 201 already holds the full note.",
      "While it waits, the button says “Saving…”.",
    ),
  ),

  part(
    "failures",
    "When it goes wrong",
    explain(
      "Every failure lands in the same place. `request()` throws, `handleSave`'s `catch` puts `err.message` into the form's error state, and `finally` turns the button back on. The note isn't added, and what you typed stays, because clearing the fields comes after the `await`. Only the message differs, and it tells you which layer stopped the request.",
    ),
    keyPoints(
      "400: the title was only spaces. The server says “Title is required”.",
      "401: the cookie is missing or expired. requireAuth says “Please log in”.",
      "500: the query threw. The error handler logs it and says “Something went wrong”.",
      "Network down: fetch itself rejects, with a browser message like “Failed to fetch”.",
    ),
    quickCheck(
      "You type “   ” (three spaces) as a title and click Save. Which layer rejects it?",
      [
        "The screen: the input is required",
        "The server: validateNote trims it and finds it empty",
        "The database: title is NOT NULL",
      ],
      1,
      "The browser's required check accepts spaces. validateNote trims the title, finds nothing left and the controller answers 400 before any SQL runs.",
    ),
  ),

  part(
    "step-by-step",
    "Two saves, step by step",
    explain(
      "A model of the front end's half. `save` stands for `request()` plus `handleSave`: an error status throws with the server's message, and only a success changes the list. The first response is a `400`, the second a `201`.",
    ),
    trace(
      "A failed save, then a good one",
      [
        "function save(notes, res) {",
        "  try {",
        "    if (res.status >= 400)",
        "      throw new Error(res.body.error);",
        "    return [res.body, ...notes];",
        "  } catch (err) {",
        "    console.log(err.message);",
        "    return notes;",
        "  }",
        "}",
        "const bad = { status: 400,",
        '  body: { error: "Title is required" } };',
        "const ok = { status: 201, body: { id: 8 } };",
        "let notes = save([], bad);",
        "notes = save(notes, ok);",
      ],
      [
        {
          line: 14,
          note: "Two fake responses: a 400 with an error, a 201 with the saved note.",
          vars: [
            ["bad", '{ status: 400, body: { error: "Title is required" } }'],
            ["ok", "{ status: 201, body: { id: 8 } }"],
          ],
        },
        {
          line: 3,
          note: "400 is an error status, so this is true.",
          vars: [
            ["notes", "[]"],
            ["res", '{ status: 400, body: { error: "Title is required" } }'],
          ],
          stack: ["save"],
        },
        {
          line: 4,
          note: "Throw with the server's own message. Line 5 never runs.",
          vars: [
            ["notes", "[]"],
            ["res", '{ status: 400, body: { error: "Title is required" } }'],
          ],
          stack: ["save"],
        },
        {
          line: 7,
          note: "The catch shows the message. In NoteForm it goes into the error state.",
          vars: [
            ["notes", "[]"],
            ["res", '{ status: 400, body: { error: "Title is required" } }'],
            ["err", 'Error("Title is required")'],
          ],
          stack: ["save"],
          output: "Title is required",
        },
        {
          line: 8,
          note: "The list comes back unchanged: nothing was saved, so nothing is shown.",
          vars: [
            ["notes", "[]"],
            ["res", '{ status: 400, body: { error: "Title is required" } }'],
            ["err", 'Error("Title is required")'],
          ],
          stack: ["save"],
        },
        {
          line: 15,
          note: "The user fixes the title and saves again.",
          vars: [
            ["bad", '{ status: 400, body: { error: "Title is required" } }'],
            ["ok", "{ status: 201, body: { id: 8 } }"],
            ["notes", "[]"],
          ],
        },
        {
          line: 5,
          note: "201 isn't an error. The saved note goes first in a new array.",
          vars: [
            ["notes", "[]"],
            ["res", "{ status: 201, body: { id: 8 } }"],
          ],
          stack: ["save"],
        },
        {
          line: 15,
          note: "The list now holds the note the server saved, with its real id.",
          vars: [
            ["bad", '{ status: 400, body: { error: "Title is required" } }'],
            ["ok", "{ status: 201, body: { id: 8 } }"],
            ["notes", "[{ id: 8 }]"],
          ],
        },
      ],
    ),
  ),

  part(
    "waiting",
    "Why it waits for the server",
    explain(
      "Some apps add the note to the screen at once and undo it if the save fails: an [[optimistic-update]]. It feels instant, but it needs a temporary id and undo code. The Notes App doesn't do this. It waits for the `201` and adds the note the server returned, so the screen only ever shows what was really saved. Locally the wait is a few milliseconds.",
    ),
    code(
      "jsx",
      "An optimistic save: NOT how the Notes App works",
      [
        'const temp = { id: "temp-1", title };',
        "addNote(temp);",
        "try {",
        "  const saved =",
        "    await createNote({ title, content });",
        "  replaceTemp(temp, saved);",
        "} catch (err) {",
        "  removeNote(temp.id);",
        "  setError(err.message);",
        "}",
      ],
      {
        1: "a made-up id until the server answers",
        6: "swap in the real note",
        8: "undo: the save failed",
      },
    ),
    inTheNotesApp(
      "`handleSave` awaits `createNote`, then calls `onSaved(note)`: no optimistic update, no refetch.",
      { fileId: "frontend/src/components/NoteForm.jsx" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Clearing the form before the save worked",
      wrong: [
        'setTitle("");',
        'setContent("");',
        "const note =",
        "  await createNote({ title, content });",
      ],
      problem:
        "If the save fails with a 401 or a network error, the user's text is already gone and they have to type it again.",
      right: [
        "const note =",
        "  await createNote({ title, content });",
        "onSaved(note);",
        'setTitle("");',
      ],
      why: "Clear the inputs only after the await succeeds. A thrown error skips those lines.",
    }),
    mistake({
      title: "Adding what you typed instead of what was saved",
      wrong: [
        "await createNote({ title, content });",
        "onSaved({ title, content });",
      ],
      problem:
        "That object has no id and no created_at. The list's keys clash, and editing or deleting it sends /api/notes/undefined.",
      right: [
        "const note =",
        "  await createNote({ title, content });",
        "onSaved(note);",
      ],
      why: "The server's response is the saved row, with the id the database gave it. Show that.",
    }),
    mistake({
      title: "Expecting fetch to throw on a 400",
      wrong: ["const res = await fetch(path, options);", "return res.json();"],
      problem:
        'A 400 or 401 still resolves, so `{ error: "Please log in" }` comes back as if it were a note.',
      right: [
        "if (!response.ok) {",
        "  throw new Error(data?.error ??",
        '    "Something went wrong");',
        "}",
      ],
      why: "fetch only rejects when the network fails. request.js checks the status and throws the server's message.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Save, then update the list",
      task: 'Write `async function saveNote(notes, form, createNote)`. Await `createNote(form)`. On success return `{ notes, error, form }` with the saved note first in a new list, `error: null` and an empty form `{ title: "", content: "" }`. If it throws, return the old `notes`, the error\'s message and the form unchanged.',
      starter: [
        "async function saveNote(notes, form, createNote) {",
        "  await createNote(form);",
        "  const list = [form, ...notes];",
        '  const empty = { title: "", content: "" };',
        "  return { notes: list, error: null, form: empty };",
        "}",
      ],
      tests: [
        [
          'saveNote([], { title: "Milk", content: "" }, async (f) => ({ id: 8, ...f }))',
          '{ notes: [{ id: 8, title: "Milk", content: "" }], error: null, form: { title: "", content: "" } }',
        ],
        [
          'saveNote([{ id: 1 }], { title: "Milk", content: "" }, async () => { throw new Error("Please log in"); })',
          '{ notes: [{ id: 1 }], error: "Please log in", form: { title: "Milk", content: "" } }',
        ],
        [
          'saveNote([{ id: 1 }], { title: "Eggs", content: "x" }, async (f) => ({ id: 2, ...f })).then((r) => r.notes.map((n) => n.id))',
          "[2, 1]",
        ],
      ],
      hint: "Wrap the `await` in `try`/`catch`. Build the success result only after the await, from the note it returned.",
      solution: [
        "async function saveNote(notes, form, createNote) {",
        "  try {",
        "    const saved = await createNote(form);",
        "    return {",
        "      notes: [saved, ...notes],",
        "      error: null,",
        '      form: { title: "", content: "" },',
        "    };",
        "  } catch (err) {",
        "    return { notes, error: err.message, form };",
        "  }",
        "}",
      ],
    }),
    yourTurn({
      title: "Which status comes back?",
      task: "Write `statusFor(req)`, a model of the server's order. `req` is `{ loggedIn, body }`. Not logged in: `401`, before anything else. Otherwise a title that is missing, blank after trimming or over 100 characters: `400`. Otherwise `201`.",
      starter: [
        "function statusFor(req) {",
        '  const title = (req.body.title ?? "").trim();',
        "  if (!title) return 400;",
        "  if (!req.loggedIn) return 401;",
        "  return 201;",
        "}",
      ],
      tests: [
        ['statusFor({ loggedIn: true, body: { title: "Milk" } })', "201"],
        ['statusFor({ loggedIn: false, body: { title: "" } })', "401"],
        ['statusFor({ loggedIn: true, body: { title: "   " } })', "400"],
        [
          'statusFor({ loggedIn: true, body: { title: "x".repeat(101) } })',
          "400",
        ],
        ["statusFor({ loggedIn: true, body: {} })", "400"],
      ],
      hint: "requireAuth runs before the controller, so check `loggedIn` first. Then trim the title and check it's not empty and not longer than 100.",
      solution: [
        "function statusFor(req) {",
        "  if (!req.loggedIn) return 401;",
        '  const title = (req.body.title ?? "").trim();',
        "  if (!title || title.length > 100) {",
        "    return 400;",
        "  }",
        "  return 201;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Every hop of a save", [
      [
        "NoteForm handleSave",
        "Stops the reload, sets saving, awaits createNote.",
        "await createNote({ title, content })",
      ],
      [
        "notesApi + request.js",
        "Sends POST with JSON and the cookie; throws on an error status.",
        'request("/api/notes", { method: "POST" })',
      ],
      [
        "Network",
        "The request as text; the browser adds the cookie.",
        "POST /api/notes + Cookie: token=…",
      ],
      [
        "Middleware",
        "Body, cookies, then requireAuth: 401 if not logged in.",
        "req.user = { id: 7 }",
      ],
      [
        "Controller",
        "validateNote (400), then INSERT … RETURNING.",
        "res.status(201).json(row)",
      ],
      [
        "Database",
        "Stores the row and makes its id and times.",
        "notes: id 8, user_id 7",
      ],
      [
        "Back in React",
        "addNote puts the saved note first; the form clears.",
        "[note, ...current]",
      ],
      [
        "On any failure",
        "The form shows err.message and keeps the text.",
        "“Please log in”",
      ],
    ]),
    quickCheck(
      "Your login expired. You type a note and click Save. What happens?",
      [
        "The note appears, then vanishes on refresh",
        "requireAuth answers 401 and the form shows “Please log in”, keeping your text",
        "The note is saved without an owner",
      ],
      1,
      "requireAuth runs before the controller, so no SQL runs. request() throws the server's message, the catch shows it, and the fields keep your text because they're only cleared after a success.",
    ),
  ),
);
