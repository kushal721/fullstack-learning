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

// The five layers: the map, the screen, the API code, the network, the
// server, the database, what crosses each boundary, the source of truth
// (step by step), mistakes, practice and a recap.
export const theFiveLayersModule = moduleLesson(
  "the-five-layers",
  "The five layers",
  40,
  [
    "Name the Notes App's five layers and the one job each of them owns.",
    "Place any file of the Notes App in its layer.",
    "Say what crosses each boundary between two layers, and in what shape.",
    "Explain why the notes table is the source of truth and React's state is a copy.",
  ],

  part(
    "map",
    "The map",
    explain(
      "You've learned every piece of the Notes App on its own. This topic puts them together. The app is five [[app-layers|layers]] in a row: the screen, the API code in the browser, the network, the server and the database. Each layer has one job and talks only to its neighbours. Once you know the map, you know where any code belongs and where to look when something breaks.",
    ),
    diagram(
      [
        ["Screen", "React"],
        ["API code", "notesApi.js"],
        ["Network", "HTTP"],
        ["Server", "Express"],
        ["Database", "PostgreSQL"],
      ],
      true,
    ),
    keyPoints(
      "Five layers, each with one job.",
      "A layer only talks to the one next to it.",
      "Requests go right, responses come back left.",
      "Every topic you studied lives in one of these boxes.",
    ),
  ),

  part(
    "screen",
    "Layer 1: the screen",
    explain(
      "The screen is React: [[react-component|components]] that draw what you see and [[react-state|state]] that remembers what you typed and which notes are shown. It owns the user's side: clicks, forms, “Loading…” and error messages. It never builds HTTP itself. `App.jsx` even picks the page with a `page` state, because the Notes App has no router library.",
    ),
    code(
      "jsx",
      "Dashboard.jsx (shortened)",
      [
        "const { notes, isLoading, error, addNote } =",
        "  useNotes();",
        "return (",
        '  <main className="dashboard">',
        "    <NoteForm onSaved={addNote} />",
        "    {notes.map((note) => (",
        "      <NoteCard key={note.id} note={note} />",
        "    ))}",
        "  </main>",
        ");",
      ],
      {
        2: "the custom hook holds the list",
        5: "the form hands saved notes up",
        6: "the screen only draws what state says",
      },
    ),
  ),

  part(
    "api-code",
    "Layer 2: the API code",
    explain(
      "Components don't call fetch. They call small functions like `createNote` in `notesApi.js`, and every one of those goes through `request.js`. That file is the only place that knows URLs, sends the cookie, turns the body into JSON and turns an error status into a thrown `Error`. The screen just gets a note back, or an error to show.",
    ),
    anatomy(
      "request.js (shortened)",
      [
        "const response = await fetch(path, {",
        '  method, credentials: "include", body });',
        "if (!response.ok)",
        '  throw new Error(data?.error ?? "…");',
      ],
      [
        [
          "fetch(path",
          "out to the network",
          "The only fetch call in the whole front end.",
        ],
        [
          'credentials: "include"',
          "send the cookie",
          "The login cookie goes with every request.",
        ],
        [
          "!response.ok",
          "check the status",
          "fetch doesn't fail on a 400 or 500, so this check does.",
        ],
        [
          "throw new Error",
          "into an error",
          "The server's message becomes err.message for the screen.",
        ],
      ],
    ),
  ),

  part(
    "network",
    "Layer 3: the network",
    explain(
      "Between the browser and the server there is only text: an [[http-request-response|HTTP request]] out and a response back. Everything the server learns about you crosses here: the method, the path, the headers (with the login cookie) and a JSON body. While you develop, Vite's proxy forwards `/api` from port 5173 to the API on port 3000, so both look like one site.",
    ),
    code(
      "http",
      "What actually crosses the network",
      [
        "POST /api/notes HTTP/1.1",
        "Content-Type: application/json",
        "Cookie: token=eyJhbGciOi…",
        "",
        '{ "title": "Milk", "content": "" }',
      ],
      {
        1: "method and path pick the route",
        3: "added by the browser, not your code",
        5: "the body: text, not a JS object",
      },
    ),
    inTheNotesApp(
      'The dev proxy: `"/api": "http://localhost:3000"`, so the cookie is sent.',
      { fileId: "frontend/vite.config.js" },
    ),
  ),

  part(
    "server",
    "Layer 4: the server",
    explain(
      "Express turns the text back into objects and decides what to do. [[express-middleware|Middleware]] runs in order: `express.json()` fills `req.body`, `cookieParser()` fills `req.cookies`, and `requireAuth` turns the cookie into `req.user`. Then the route runs a [[controller]], which validates the input and runs SQL. The server owns the rules: who you are, what's allowed and what's valid.",
    ),
    code(
      "js",
      "app.js: the order every request takes",
      [
        "app.use(express.json());",
        "app.use(cookieParser());",
        'app.get("/api/health", …);',
        'app.use("/api/auth", authRoutes);',
        'app.use("/api/notes", notesRoutes);',
        "app.use((err, req, res, next) => { … });",
      ],
      {
        1: "JSON body → req.body",
        2: "Cookie header → req.cookies",
        5: "requireAuth runs first in here",
        6: "last: turns errors into 500s",
      },
    ),
  ),

  part(
    "database",
    "Layer 5: the database",
    explain(
      "PostgreSQL keeps the data after the server restarts and the browser closes. It owns ids, timestamps and the rules written in the table: a title can't be NULL, a note must belong to a real user. The server reaches it through the `pg` pool, always with a [[parameterized-query]] and always with the logged-in user's id.",
    ),
    code(
      "sql",
      "schema.sql: the notes table (shortened)",
      [
        "CREATE TABLE notes (",
        "  id SERIAL PRIMARY KEY,",
        "  user_id INTEGER NOT NULL",
        "    REFERENCES users (id),",
        "  title TEXT NOT NULL,",
        "  content TEXT NOT NULL DEFAULT '',",
        "  created_at TIMESTAMPTZ NOT NULL",
        "    DEFAULT now()",
        ");",
      ],
      {
        2: "the database makes the id",
        3: "whose note it is",
        7: "the database sets the time",
      },
    ),
    quickCheck(
      "A note's `id` and `created_at`: which layer makes them?",
      [
        "The screen, when you click Save",
        "The server, in the controller",
        "The database, when the row is inserted",
      ],
      2,
      "SERIAL counts up and DEFAULT now() fills in the time when the row is inserted. That's why the front end has to wait for the saved note: it can't know its id before.",
    ),
  ),

  part(
    "contracts",
    "What crosses each boundary",
    explain(
      "Two layers agree on a shape for what they pass: a [[data-contract]]. `POST /api/notes` takes `{ title, content }` and answers `201` with the saved note, or an error status with `{ error }`. Notice what never crosses: the browser doesn't send `user_id` (the server takes it from the cookie), and the response leaves it out too. Change a contract on both sides at once, or one side breaks.",
    ),
    code(
      "json",
      "The response half of the contract",
      [
        "{",
        '  "id": 8,',
        '  "title": "Milk",',
        '  "content": "",',
        '  "created_at": "2026-12-08T09:30:00Z",',
        '  "updated_at": "2026-12-08T09:30:00Z"',
        "}",
      ],
      {
        2: "made by the database",
        5: "dates cross as text in JSON",
      },
    ),
    keyPoints(
      "Screen ⇄ API code: JS objects and thrown errors.",
      "API code ⇄ server: HTTP with JSON bodies and a cookie.",
      "Server ⇄ database: SQL with $1, $2 values, rows back.",
      "Errors always cross as { error: message }.",
    ),
  ),

  part(
    "source-of-truth",
    "Where a note really lives",
    explain(
      "A note exists in several places at once: a row in the `notes` table, JSON on the wire and an object in React's `notes` state. Only one is the [[source-of-truth]]: the table. The rest are copies made from it. If the screen and the table disagree, the table wins, and a refresh shows it. Step through a save, with each layer as a function that only calls its neighbour.",
    ),
    trace(
      "Each layer only calls the next one",
      [
        "const table = [];",
        "function database(row) {",
        "  const saved = { id: 8, ...row };",
        "  table.push(saved);",
        "  return saved;",
        "}",
        "function server(body) {",
        "  const note = database(body);",
        "  return { status: 201, json: note };",
        "}",
        "function apiCode(note) {",
        "  const res = server(note);",
        "  return res.json;",
        "}",
        'const notes = [apiCode({ title: "Milk" })];',
      ],
      [
        {
          line: 15,
          note: "The screen hands what you typed to the API code. The table is still empty.",
          vars: [["table", "[]"]],
        },
        {
          line: 12,
          note: "The API code passes it on. In the real app this is an HTTP request.",
          vars: [
            ["table", "[]"],
            ["note", '{ title: "Milk" }'],
          ],
          stack: ["apiCode"],
        },
        {
          line: 8,
          note: "The server never touches the screen. It hands the row to the database.",
          vars: [
            ["table", "[]"],
            ["body", '{ title: "Milk" }'],
          ],
          stack: ["apiCode", "server"],
        },
        {
          line: 3,
          note: "Only the database gives out ids.",
          vars: [
            ["table", "[]"],
            ["row", '{ title: "Milk" }'],
            ["saved", '{ id: 8, title: "Milk" }'],
          ],
          stack: ["apiCode", "server", "database"],
        },
        {
          line: 4,
          note: "The row is stored. This table is the source of truth.",
          vars: [
            ["table", '[{ id: 8, title: "Milk" }]'],
            ["row", '{ title: "Milk" }'],
            ["saved", '{ id: 8, title: "Milk" }'],
          ],
          stack: ["apiCode", "server", "database"],
        },
        {
          line: 9,
          note: "The server wraps the saved row in a response: 201 and the note.",
          vars: [
            ["table", '[{ id: 8, title: "Milk" }]'],
            ["body", '{ title: "Milk" }'],
            ["note", '{ id: 8, title: "Milk" }'],
          ],
          stack: ["apiCode", "server"],
        },
        {
          line: 13,
          note: "The API code unwraps the response and returns just the note.",
          vars: [
            ["table", '[{ id: 8, title: "Milk" }]'],
            ["note", '{ title: "Milk" }'],
            ["res", '{ status: 201, json: { id: 8, title: "Milk" } }'],
          ],
          stack: ["apiCode"],
        },
        {
          line: 15,
          note: "The screen now holds a copy, id included. If the two ever differ, the table wins.",
          vars: [
            ["table", '[{ id: 8, title: "Milk" }]'],
            ["notes", '[{ id: 8, title: "Milk" }]'],
          ],
        },
      ],
    ),
    quickCheck(
      "You change a note's title in React state, but the save request fails. Then you refresh. Which title do you see?",
      [
        "The new one, from React state",
        "The old one, from the database",
        "None: the note is gone",
      ],
      1,
      "A refresh throws away React's state and loads the notes again from the API, which reads the table. The table is the source of truth, and it still has the old title.",
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Calling fetch from a component",
      language: "jsx",
      wrong: [
        "// in NoteForm.jsx",
        'await fetch("/api/notes", {',
        '  method: "POST",',
        "  body: JSON.stringify({ title }),",
        "});",
      ],
      problem:
        "No Content-Type, so express.json() skips the body and the server answers 400. And fetch doesn't throw on a 400, so the form never shows it.",
      right: ["// in NoteForm.jsx", "await createNote({ title, content });"],
      why: "The screen calls the API code; only request.js talks to the network, so those rules are written once.",
    }),
    mistake({
      title: "Trusting the browser's checks",
      wrong: [
        "// the form has required and maxLength,",
        "// so the controller skips validation",
        "await pool.query(insertSql, [",
        "  req.user.id, req.body.title, content]);",
      ],
      problem:
        "Anyone can send a request without your form, with curl or DevTools. An empty or huge title goes straight into the table.",
      right: [
        "const error = validateNote(req.body);",
        "if (error) {",
        "  return res.status(400).json({ error });",
        "}",
      ],
      why: "The browser's checks are for comfort. The server is the layer that owns the rules, so it always checks again.",
    }),
    mistake({
      title: "Sending the user's id from the browser",
      wrong: ["createNote({ title, content, userId: 7 });"],
      problem:
        "Anyone can change a number in a request. If the server used it, they could save notes into someone else's account.",
      right: [
        "// server: from the verified cookie",
        "[req.user.id, title.trim(), content]",
      ],
      why: "Who you are crosses the network only as the signed cookie. The server works out the id itself.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "From one layer to another",
      task: 'Write `layersBetween(from, to)`. With `LAYERS` in order, return every layer a message passes through going from `from` to `to`, both included, in the order it visits them. It can go either way: a response travels from `"database"` back towards `"screen"`.',
      starter: [
        "const LAYERS = [",
        '  "screen", "api code", "network",',
        '  "server", "database",',
        "];",
        "function layersBetween(from, to) {",
        "  const a = LAYERS.indexOf(from);",
        "  const b = LAYERS.indexOf(to);",
        "  return LAYERS.slice(a, b + 1);",
        "}",
      ],
      tests: [
        [
          'layersBetween("screen", "database")',
          '["screen", "api code", "network", "server", "database"]',
        ],
        ['layersBetween("network", "server")', '["network", "server"]'],
        [
          'layersBetween("database", "api code")',
          '["database", "server", "network", "api code"]',
        ],
        ['layersBetween("server", "server")', '["server"]'],
      ],
      hint: "If `a` is after `b`, slice from `b` to `a` and reverse the result.",
      solution: [
        "const LAYERS = [",
        '  "screen", "api code", "network",',
        '  "server", "database",',
        "];",
        "function layersBetween(from, to) {",
        "  const a = LAYERS.indexOf(from);",
        "  const b = LAYERS.indexOf(to);",
        "  if (a <= b) return LAYERS.slice(a, b + 1);",
        "  return LAYERS.slice(b, a + 1).reverse();",
        "}",
      ],
    }),
    yourTurn({
      title: "Check the contract",
      task: "Write `matchesContract(note)`. It returns `true` only if a saved note from `POST /api/notes` has the agreed shape: `id` is a number, and `title`, `content` and `created_at` are strings. Anything else, such as a note with no `id`, returns `false`.",
      starter: [
        "function matchesContract(note) {",
        '  return typeof note.id === "number";',
        "}",
      ],
      tests: [
        [
          'matchesContract({ id: 8, title: "Milk", content: "", created_at: "2026-12-08T09:30:00Z" })',
          "true",
        ],
        ['matchesContract({ title: "Milk", content: "" })', "false"],
        ['matchesContract({ id: 8, title: "Milk", content: "" })', "false"],
        [
          'matchesContract({ id: 8, title: null, content: "", created_at: "x" })',
          "false",
        ],
      ],
      hint: 'Check each field with `typeof`, and join the checks with `&&`. For the strings, `["title", "content", "created_at"].every(...)` saves typing.',
      solution: [
        "function matchesContract(note) {",
        "  const texts = [",
        '    "title", "content", "created_at",',
        "  ];",
        "  return (",
        '    typeof note.id === "number" &&',
        "    texts.every(",
        '      (key) => typeof note[key] === "string",',
        "    )",
        "  );",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("The five layers", [
      [
        "Screen",
        "React components and state: what you see and type.",
        "Dashboard.jsx, NoteForm.jsx",
      ],
      [
        "API code",
        "Functions that send requests and turn errors into Errors.",
        "notesApi.js, request.js",
      ],
      [
        "Network",
        "HTTP text: method, path, headers, cookie, JSON body.",
        "POST /api/notes",
      ],
      [
        "Server",
        "Middleware, routes, controllers: who you are and what's valid.",
        "app.js, notesController.js",
      ],
      [
        "Database",
        "Tables that keep the data: the source of truth.",
        "notes, users",
      ],
      [
        "Data contract",
        "The agreed shape passed between two layers.",
        "{ title, content } → 201 note",
      ],
      [
        "Source of truth",
        "The one place data really lives; others are copies.",
        "the notes table",
      ],
    ]),
    inTheNotesApp(
      "Every front-end request goes through this one function: the border between the screen and the network.",
      { fileId: "frontend/src/services/request.js" },
    ),
    quickCheck(
      "Which layer decides that a title can't be longer than 100 characters, for every request?",
      [
        "The screen, with maxLength",
        "The server, with validateNote",
        "The network, with a header",
      ],
      1,
      "The form's maxLength helps people typing, but anyone can skip the form. validateNote in the server runs for every request, so the server is the layer that owns that rule.",
    ),
  ),
);
