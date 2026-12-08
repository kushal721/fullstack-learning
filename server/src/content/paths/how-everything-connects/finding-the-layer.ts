import {
  analogy,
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

// Which layer is it?: symptom and cause, the boundaries you can look at,
// symptoms and their usual layers, bisecting the layers, a bisect step by
// step, who wrote the error message, a worked example, where the Notes App
// helps, mistakes, practice and a recap.
export const findingTheLayerModule = moduleLesson(
  "finding-the-layer",
  "Which layer is it?",
  40,
  [
    "Tell a bug's symptom apart from its cause, and say why they're often in different layers.",
    "Name the boundaries between the layers and how to look at the data crossing each one.",
    "Bisect the layers: check the middle boundary first, then halve the search.",
    "Tell from an error message which layer wrote it.",
    "Map common Notes App symptoms to the layer that usually causes them.",
  ],

  part(
    "symptom",
    "Where you see it isn't where it is",
    explain(
      "Every bug shows up somewhere: a blank card, a wrong list, an error under the form. That's the **symptom**, and in a web app it's nearly always on the screen. The **cause** is the first place the data went wrong, and it can be in any layer. Keeping [[symptom-vs-cause|symptom and cause]] apart is the first skill of full-stack debugging.",
    ),
    analogy(
      "A wet patch on the ceiling is the symptom. The leak is in the pipe upstairs. Painting the ceiling doesn't stop the water.",
    ),
    keyPoints(
      "Symptom: what you see go wrong, usually on the screen.",
      "Cause: the first layer where the data went wrong.",
      "“The note vanished after refresh” can start in React, Express or SQL.",
      "Fix the cause; the symptom goes with it.",
    ),
  ),

  part(
    "boundaries",
    "The boundaries you can look at",
    explain(
      "You can't see inside a layer easily, but you can see what crosses between two of them. Four boundaries matter: the request leaving the browser, the SQL reaching the database, the rows coming back, and the response arriving in the browser. Each one has a tool that shows it. If the data is right on one side and wrong on the other, the bug is between them.",
    ),
    diagram([
      ["Screen", "React state"],
      ["API code", "request.js"],
      ["Network", "request + response"],
      ["Server", "Express"],
      ["Database", "notes rows"],
    ]),
    reference("Where to look at each boundary", [
      [
        "State → screen",
        "What React holds and draws. Log it in the component.",
        "console.log(notes)",
      ],
      [
        "Browser ⇄ server",
        "The request sent and the response received.",
        "DevTools → Network → /api/notes",
      ],
      [
        "Server → database",
        "The SQL and its values. Log them in the controller.",
        "console.log(req.body, req.user)",
      ],
      [
        "In the database",
        "The rows as they really are, the source of truth.",
        "SELECT id, title FROM notes;",
      ],
    ]),
  ),

  part(
    "symptoms",
    "Symptoms and their usual layers",
    explain(
      "Many bugs look alike, so you'll soon recognise them. Each symptom below points at a likely layer. It's a first guess, not proof: you still look at the boundary to confirm it before you change any code.",
    ),
    reference("Symptom → first suspect", [
      [
        "Click Save, nothing happens",
        "No request in the Network panel: the screen layer (handler, form).",
      ],
      [
        "Error: Please log in",
        "A 401 from requireAuth: the cookie is missing or expired.",
      ],
      [
        "Error: Title is required",
        "A 400 from validateNote: check the request body's shape.",
      ],
      [
        "Error: Something went wrong",
        "A 500 or a body that isn't JSON: read the server's terminal.",
      ],
      [
        "Error: Failed to fetch",
        "No response at all: the dev server is down, or you're offline.",
      ],
      [
        "Saved, but the list didn't change",
        "201 came back fine: the state update in React.",
      ],
      [
        "Shows after Save, gone on refresh",
        "The INSERT, the user_id, or the SELECT that reads it back.",
      ],
    ]),
  ),

  part(
    "bisect",
    "Bisecting the layers",
    explain(
      "[[bisecting-layers|Bisecting the layers]] means checking the data at one boundary, then throwing away the half of the app where it's already right. Start in the middle: the Network panel. Wrong request? The bug is in the browser. Right request, wrong response? It's in the server or the database, so check the rows next. Two or three looks and you're in the right file.",
    ),
    keyPoints(
      "First look: the request and response in DevTools.",
      "Request wrong: screen or API code. Server is innocent.",
      "Response wrong: check the rows to split server from database.",
      "Response right but screen wrong: React state or rendering.",
    ),
    analogy(
      "Guess a number from 1 to 100: ask “is it over 50?”, not “is it 1?”. Each answer throws away half.",
    ),
  ),

  part(
    "bisect-trace",
    "A bisect, step by step",
    explain(
      "Here the bisect is a small function. `seen` records what you saw at each boundary: was the request right, was the response right, and is the row right in the database. Follow the checks for a note that shows after Save but is missing from the refreshed list.",
    ),
    trace(
      "Which layer, from three looks",
      [
        "function findLayer(seen) {",
        '  if (!seen.request) return "browser";',
        "  if (!seen.response) {",
        '    if (!seen.row) return "database";',
        '    return "server";',
        "  }",
        '  return "screen";',
        "}",
        "const seen = {",
        "  request: true,",
        "  response: false,",
        "  row: true,",
        "};",
        "console.log(findLayer(seen));",
      ],
      [
        {
          line: 9,
          note: "The request looked right, the list response didn't, and psql shows the row is there.",
          vars: [
            ["findLayer", "ƒ findLayer(seen)"],
            ["seen", "{ request: true, response: false, row: true }"],
          ],
        },
        {
          line: 2,
          note: "The request was right, so the browser's code is ruled out.",
          vars: [["seen", "{ request: true, response: false, row: true }"]],
          stack: ["findLayer"],
        },
        {
          line: 3,
          note: "The response was wrong: the bug is in the server or the database.",
          vars: [["seen", "{ request: true, response: false, row: true }"]],
          stack: ["findLayer"],
        },
        {
          line: 4,
          note: "The row is fine in the database, so the database is ruled out too.",
          vars: [["seen", "{ request: true, response: false, row: true }"]],
          stack: ["findLayer"],
        },
        {
          line: 5,
          note: "Only one place is left: the server code that reads the rows and sends them.",
          vars: [["seen", "{ request: true, response: false, row: true }"]],
          stack: ["findLayer"],
        },
        {
          line: 14,
          note: "Three looks, and you open one file: the notes controller.",
          vars: [
            ["findLayer", "ƒ findLayer(seen)"],
            ["seen", "{ request: true, response: false, row: true }"],
          ],
          output: "server",
        },
      ],
    ),
    quickCheck(
      "The Network panel shows `POST /api/notes` with the right body, and the response is `201` with the new note. The list on screen didn't change. Where do you look next?",
      [
        "The INSERT query",
        "The React state update after the save",
        "The requireAuth middleware",
      ],
      1,
      "The request and the response were both right, so the server and the database did their part. What's left is the screen side: what the form does with the saved note, such as `onSaved(note)` and `addNote`.",
    ),
  ),

  part(
    "who-wrote-it",
    "Who wrote the error message?",
    explain(
      "An error message on the screen tells you which layer made it, if you know where each one comes from. In the Notes App every API call goes through `request()`. When the status isn't 2xx it throws the server's own `error` text, so the form shows exactly what the server said. Only when there's no JSON body does it fall back to its own message.",
    ),
    anatomy(
      "Where the form's error text comes from",
      [
        "if (!response.ok) {",
        "  throw new Error(",
        '    data?.error ?? "Something went wrong");',
        "}",
      ],
      [
        [
          "!response.ok",
          "not 2xx",
          "A 400, 401, 404 or 500. fetch itself didn't fail: the server answered.",
        ],
        [
          "data?.error",
          "the server's words",
          "“Title is required” from validateNote, “Please log in” from requireAuth.",
        ],
        [
          '"Something went wrong"',
          "no message",
          "Either the error handler's 500, or a body that wasn't JSON. Read the terminal.",
        ],
      ],
    ),
    inTheNotesApp(
      "`request()` turns every non-2xx response into an Error carrying the server's message; the components just show `err.message`.",
      { fileId: "frontend/src/services/request.js" },
    ),
    keyPoints(
      "“Failed to fetch”: fetch threw, no response arrived at all.",
      "A server message: the server answered and said why.",
      "“Something went wrong”: a 500 or no JSON. Check the terminal.",
    ),
  ),

  part(
    "worked",
    "A worked example: the title that wasn't",
    explain(
      "Suppose a teammate edits `notesApi.js` and renames a field. Now every save shows “Title is required”, even with a title typed in. The message is the server's, so the server rejected the note. But is the server wrong? Bisect: open the Network panel and look at the request body the browser really sent.",
    ),
    code(
      "http",
      "The request, as the Network panel shows it",
      [
        "POST /api/notes",
        "Content-Type: application/json",
        "",
        '{"name":"Shopping","content":"Milk"}',
      ],
      {
        4: "name, not title: the browser broke the contract",
      },
    ),
    keyPoints(
      "Symptom: an error under the form, on the screen.",
      "Evidence: the request body has `name`, not `title`.",
      "Cause: the browser's API code broke the data contract.",
      "The server was right to answer 400. Don't touch it.",
    ),
    inTheNotesApp(
      "The real `createNote` sends `{ title, content }`, exactly the shape `validateNote` checks. The bug above is planted, not in the app.",
      { fileId: "frontend/src/services/notesApi.js" },
    ),
  ),

  part(
    "first-look",
    "Look before you change anything",
    explain(
      "It's tempting to open the file you suspect and start editing. Each edit made without evidence can add a second bug and hide the first. Look first, at the boundary, and write down what you saw: “request right, response 500, terminal says column ‘titel’ does not exist”. One sentence like that usually names the file and the line.",
    ),
    quickCheck(
      "After a refresh, the dashboard shows “Please log in” in red, but you logged in a minute ago. Which layer wrote that text?",
      [
        "The Dashboard component",
        "requireAuth on the server, via a 401",
        "The browser itself",
      ],
      1,
      "“Please log in” is the body of the 401 that `requireAuth` sends. `request()` threw it and `useNotes` stored it as `error`. So the request reached the server without a valid `token` cookie: check the Cookie header in the Network panel.",
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Patching the symptom on the screen",
      wrong: [
        "// hide the blank cards",
        "notes",
        "  .filter((note) => note.title)",
        "  .map((note) => <NoteCard … />)",
      ],
      problem:
        "Blank notes are still saved in the database. They come back in the API, in exports, everywhere else.",
      right: [
        "// validateNote on the server",
        "const title = typeof body?.title ===",
        '  "string" ? body.title.trim() : "";',
        'if (!title) return "Title is required";',
      ],
      why: "The cause was the server accepting a blank title. Fix it there and no blank note is ever stored.",
    }),
    mistake({
      title: "Expecting fetch to throw on a 400",
      wrong: [
        "try {",
        '  await fetch("/api/notes", options);',
        "  onSaved();",
        "} catch (err) {",
        "  setError(err.message);",
        "}",
      ],
      problem:
        "A 400 or 500 is still a response, so fetch doesn't throw. onSaved runs and the error is never shown.",
      right: [
        "try {",
        '  const note = await request("/api/notes",',
        "    options);",
        "  onSaved(note);",
        "} catch (err) {",
        "  setError(err.message);",
        "}",
      ],
      why: "`request()` checks `response.ok` and throws the server's message, so errors from any layer reach the form.",
    }),
    mistake({
      title: "Changing several layers at once",
      wrong: [
        "// edited NoteForm.jsx, notesApi.js,",
        "// notesController.js and schema.sql",
        "// … now it works? Or a new bug?",
      ],
      problem:
        "You don't know which change fixed it, and the other changes may have broken something new.",
      right: [
        "// 1. look: request has name, not title",
        "// 2. change notesApi.js only",
        "// 3. look again: 201, note on screen",
      ],
      why: "One look, one change, one look again. The evidence tells you which layer to touch.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Which layer?",
      task: 'Write `findLayer(seen)`. `seen` has three booleans: `request`, `response` and `row`. Return `"browser"` if the request was wrong; `"database"` if the response and the row were both wrong; `"server"` if the response was wrong but the row was right; otherwise `"screen"`.',
      starter: [
        "function findLayer(seen) {",
        '  if (!seen.response) return "server";',
        '  return "screen";',
        "}",
      ],
      tests: [
        [
          "findLayer({ request: false, response: false, row: false })",
          '"browser"',
        ],
        [
          "findLayer({ request: true, response: false, row: true })",
          '"server"',
        ],
        [
          "findLayer({ request: true, response: false, row: false })",
          '"database"',
        ],
        ["findLayer({ request: true, response: true, row: true })", '"screen"'],
      ],
      hint: "Check the request first: if it's wrong, nothing after it matters. Then, only when the response is wrong, let the row decide.",
      solution: [
        "function findLayer(seen) {",
        '  if (!seen.request) return "browser";',
        "  if (!seen.response) {",
        '    return seen.row ? "server" : "database";',
        "  }",
        '  return "screen";',
        "}",
      ],
    }),
    yourTurn({
      title: "Who wrote this message?",
      task: 'Write `whoWrote(message)`. Return `"network"` for `"Failed to fetch"`, `"terminal"` for `"Something went wrong"` (check the server\'s logs), and `"server"` for any other message, because the server sent it.',
      starter: ["function whoWrote(message) {", '  return "server";', "}"],
      tests: [
        ['whoWrote("Failed to fetch")', '"network"'],
        ['whoWrote("Something went wrong")', '"terminal"'],
        ['whoWrote("Title is required")', '"server"'],
        ['whoWrote("Please log in")', '"server"'],
      ],
      hint: "Two exact messages are special; compare with `===` and return early.",
      solution: [
        "function whoWrote(message) {",
        '  if (message === "Failed to fetch") {',
        '    return "network";',
        "  }",
        '  if (message === "Something went wrong") {',
        '    return "terminal";',
        "  }",
        '  return "server";',
        "}",
      ],
    }),
    yourTurn({
      title: "Bisect the stops",
      task: "`stops` lists the boundaries in order. The data is right up to some stop and wrong from there on. `isRight(stop)` tells you if it's right at one stop. Write `firstWrong(stops, isRight)` returning the first wrong stop (or `null` if all are right). Halve the search: check the middle each time.",
      starter: [
        "function firstWrong(stops, isRight) {",
        "  return stops[0];",
        "}",
      ],
      tests: [
        [
          'firstWrong(["form", "request", "rows", "response", "state"], (s) => ["form", "request", "rows"].includes(s))',
          '"response"',
        ],
        ['firstWrong(["form", "request", "rows"], () => false)', '"form"'],
        ['firstWrong(["form", "request"], () => true)', "null"],
        [
          '(() => { let looks = 0; const stops = ["a", "b", "c", "d", "e", "f", "g", "h"]; firstWrong(stops, (s) => { looks++; return s < "f"; }); return looks <= 4; })()',
          "true",
        ],
      ],
      hint: "Keep `low` and `high` indexes. Look at `mid`: if it's right, the first wrong stop is after it (`low = mid + 1`); if not, it's at `mid` or before (`high = mid`).",
      solution: [
        "function firstWrong(stops, isRight) {",
        "  let low = 0;",
        "  let high = stops.length;",
        "  while (low < high) {",
        "    const mid = Math.floor((low + high) / 2);",
        "    if (isRight(stops[mid])) low = mid + 1;",
        "    else high = mid;",
        "  }",
        "  return stops[low] ?? null;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Finding the layer cheat sheet", [
      [
        "Symptom",
        "What you see go wrong, usually on the screen.",
        "a blank card, an error under the form",
      ],
      [
        "Cause",
        "The first layer where the data went wrong.",
        "validateNote accepted a blank title",
      ],
      [
        "Bisect",
        "Check one boundary, drop the half that's fine.",
        "Network panel first",
      ],
      [
        "Request wrong",
        "Bug in the browser: form, state or API code.",
        '{"name":"Shopping"}',
      ],
      [
        "Response wrong, row right",
        "Bug in the server code that reads or sends.",
        "SELECT … or res.json(…)",
      ],
      [
        "Row wrong",
        "Bug in what wrote it: the INSERT or UPDATE.",
        "SELECT * FROM notes;",
      ],
      [
        "Both right, screen wrong",
        "Bug in React: state update or rendering.",
        "addNote(note)",
      ],
      [
        "Server's message",
        "The server answered and said why.",
        "Title is required, Please log in",
      ],
      [
        "Failed to fetch",
        "No response at all: server down or offline.",
        "TypeError: Failed to fetch",
      ],
    ]),
    quickCheck(
      "A note shows after Save but is gone after refresh. In psql the row is there, but its `user_id` is Ben's, not Ana's. Which layer do you suspect?",
      [
        "React, because that's where it disappears",
        "Whatever wrote it: the INSERT",
        "The Network panel",
      ],
      1,
      "The screen is only the symptom. The row itself is wrong, so the cause is whatever wrote it: the INSERT in `createNote` and the `user_id` value passed to it. The screen showed the note because it added what the response said.",
    ),
  ),
);
