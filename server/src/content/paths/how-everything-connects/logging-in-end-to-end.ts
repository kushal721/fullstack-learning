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

// Logging in, end to end: two journeys, from the form to the request, the
// request on the wire, the server's check, the answer and its cookie, back
// in React, a login step by step, a page refresh, when /me says 401,
// mistakes, practice and a recap.
export const loggingInEndToEndModule = moduleLesson(
  "logging-in-end-to-end",
  "Logging in, end to end",
  40,
  [
    "Follow a login from the form's submit to the dashboard, through every layer.",
    "Name the two things the login answer carries: a cookie for the browser, JSON for the page.",
    "Explain how the next requests prove who you are without sending the password again.",
    "Follow a page refresh through getCurrentUser, /api/auth/me and requireAuth.",
    "Say which page shows when /api/auth/me answers a user, a 401 or nothing at all.",
  ],

  part(
    "two-journeys",
    "Two journeys",
    explain(
      "Logging in is really two trips. The first happens once: you send your [[credentials]], the server checks them and hands the browser a signed cookie. The second happens on every page load: React has forgotten everything, so it asks the server who you are. The Authentication topic built both; here you follow them across the layers.",
    ),
    diagram([
      ["Login form", "email, password"],
      ["POST /login", "JSON body"],
      ["Server", "bcrypt, jwt"],
      ["Set-Cookie", "token"],
      ["Dashboard", "page state"],
    ]),
    inTheNotesApp(
      "`App.jsx` holds both ends: `handleLoggedIn` after a login, and the effect that calls `getCurrentUser()` when the page loads. There's no router: a `page` state picks the screen.",
      { fileId: "frontend/src/App.jsx" },
    ),
  ),

  part(
    "the-form",
    "From the form to the request",
    explain(
      "`Login.jsx` keeps the email and password in state as you type. On submit it stops the browser's own form send, clears the last error and calls `login()` from `authApi.js`. That's one line: `request()` with POST and the two fields. If anything fails, the thrown message lands in `error` under the form.",
    ),
    code(
      "jsx",
      "handleSubmit in Login.jsx",
      [
        "async function handleSubmit(event) {",
        "  event.preventDefault();",
        "  setError(null);",
        "  try {",
        "    const user =",
        "      await login({ email, password });",
        "    onLoggedIn(user);",
        "  } catch (err) {",
        "    setError(err.message);",
        "  }",
        "}",
      ],
      {
        2: "no page reload: React handles it",
        6: "POST /api/auth/login, JSON body",
        7: "App's handleLoggedIn",
        9: '"Invalid email or password"',
      },
    ),
  ),

  part(
    "on-the-wire",
    "What crosses the network",
    explain(
      "This is the only request that ever carries your password. It travels as JSON in the body, never in the URL, where it would end up in logs and history. In production HTTPS encrypts it on the way. There's no cookie yet, and `/login` has no `requireAuth`: you can't be logged in before you log in.",
    ),
    anatomy(
      "The login request",
      [
        "POST /api/auth/login HTTP/1.1",
        "Content-Type: application/json",
        "",
        '{"email":"ann@x.io","password":"…"}',
      ],
      [
        ["POST", "method", "It creates something: a logged-in session."],
        [
          "/api/auth/login",
          "the route",
          "authRoutes.post, with no requireAuth in front.",
        ],
        [
          "application/json",
          "body type",
          "Tells express.json() to parse the body.",
        ],
        ["email", "who", "Trimmed and lowercased by the server."],
        ["password", "the secret", "Checked against a hash, then forgotten."],
      ],
    ),
  ),

  part(
    "server-check",
    "The server checks",
    explain(
      "`express.json()` fills `req.body`, the router sends it to `login`, and the controller finds the user by email, then lets [[bcrypt]] compare the typed password with the stored hash. No user or no match: the same `401` and the same message, so nobody can learn which emails have accounts ([[user-enumeration]]).",
    ),
    code(
      "js",
      "login in authController.js (shortened)",
      [
        "const result = await pool.query(",
        '  "SELECT id, email, password_hash',
        '   FROM users WHERE email = $1",',
        "  [email],",
        ");",
        "const user = result.rows[0];",
        "const passwordMatches = user &&",
        "  (await bcrypt.compare(password,",
        "    user.password_hash));",
        "if (!passwordMatches) {",
        "  return res.status(401).json({",
        '    error: "Invalid email or password",',
        "  });",
        "}",
      ],
      {
        2: "the hash is read here and nowhere else",
        8: "slow on purpose",
        11: "request() turns this into an Error",
      },
    ),
  ),

  part(
    "the-answer",
    "One answer, two passengers",
    explain(
      "The password matched, so the server signs a [[jwt|JWT]] with `{ sub: user.id }` and puts it in a [[secure-cookies|secure cookie]]. The response carries two things for two layers. The `Set-Cookie` header is for the browser, which stores the token where page code can't read it. The JSON body is for React: just `{ id, email }`, never the token.",
    ),
    code(
      "http",
      "The login response (shortened)",
      [
        "HTTP/1.1 200 OK",
        "Set-Cookie: token=eyJhbGciOiJIUzI1NiJ9…;",
        "  Max-Age=604800; Path=/;",
        "  HttpOnly; SameSite=Lax",
        "Content-Type: application/json",
        "",
        '{"id":7,"email":"ann@x.io"}',
      ],
      {
        2: "for the browser: jwt.sign({ sub: 7 }, …)",
        3: "7 days, the same as the token",
        4: "page JavaScript can't read it",
        7: "for React: who you are",
      },
    ),
    keyPoints(
      "The browser keeps the cookie and sends it on every /api request.",
      "React keeps the JSON in user state for the navbar.",
      "From now on the cookie, not the password, proves who you are.",
    ),
  ),

  part(
    "back-in-react",
    "Back in React",
    explain(
      "`login()` resolves with `{ id, email }` and `Login.jsx` passes it to `onLoggedIn`, which is `App`'s `handleLoggedIn`. Two setters run, App re-renders, and `page` now picks the dashboard. The dashboard appears, `useNotes` loads, and that GET carries the new cookie: the previous module's trip, now allowed through `requireAuth`.",
    ),
    code(
      "jsx",
      "App.jsx (shortened)",
      [
        "function handleLoggedIn(loggedInUser) {",
        "  setUser(loggedInUser);",
        '  setPage("dashboard");',
        "}",
        "// …",
        '{page === "login" && (',
        "  <Login onLoggedIn={handleLoggedIn} … />",
        ")}",
        '{page === "dashboard" && <Dashboard />}',
      ],
      {
        2: "the navbar shows the email",
        3: "the next render shows Dashboard",
        9: "mounting it starts GET /api/notes",
      },
    ),
  ),

  part(
    "step-by-step",
    "A login, step by step",
    explain(
      "A model with no network: `server` stands for the whole back end, `jar` for the browser's cookie store, and `page` for App's state. Ann gets her password wrong once, then right.",
    ),
    trace(
      "Two logins, from form to page",
      [
        "const jar = {};",
        'let page = "login";',
        "function server(email, password) {",
        '  if (password !== "secret") {',
        "    return { status: 401 };",
        "  }",
        '  jar.token = "jwt-for-7";',
        "  return { status: 200, id: 7 };",
        "}",
        'let res = server("ann@x.io", "oops");',
        'if (res.status === 200) page = "dashboard";',
        'res = server("ann@x.io", "secret");',
        'if (res.status === 200) page = "dashboard";',
      ],
      [
        {
          line: 1,
          note: "The browser has no cookie yet.",
          vars: [["jar", "{}"]],
        },
        {
          line: 2,
          note: "App shows the login page.",
          vars: [
            ["jar", "{}"],
            ["page", '"login"'],
          ],
        },
        {
          line: 4,
          note: "First try: bcrypt.compare says no.",
          vars: [
            ["jar", "{}"],
            ["page", '"login"'],
            ["email", '"ann@x.io"'],
            ["password", '"oops"'],
          ],
          stack: ["server"],
        },
        {
          line: 5,
          note: "401, and no Set-Cookie: nothing is stored.",
          vars: [
            ["jar", "{}"],
            ["page", '"login"'],
            ["email", '"ann@x.io"'],
            ["password", '"oops"'],
          ],
          stack: ["server"],
        },
        {
          line: 11,
          note: "request() throws; Login shows the error and page stays.",
          vars: [
            ["jar", "{}"],
            ["page", '"login"'],
            ["res", "{ status: 401 }"],
          ],
        },
        {
          line: 7,
          note: "Second try matches. Set-Cookie: the browser stores the token.",
          vars: [
            ["jar", '{ token: "jwt-for-7" }'],
            ["page", '"login"'],
            ["res", "{ status: 401 }"],
            ["email", '"ann@x.io"'],
            ["password", '"secret"'],
          ],
          stack: ["server"],
        },
        {
          line: 8,
          note: "The body says who logged in.",
          vars: [
            ["jar", '{ token: "jwt-for-7" }'],
            ["page", '"login"'],
            ["res", "{ status: 401 }"],
            ["email", '"ann@x.io"'],
            ["password", '"secret"'],
          ],
          stack: ["server"],
        },
        {
          line: 13,
          note: "handleLoggedIn: the dashboard shows, and its requests carry the cookie.",
          vars: [
            ["jar", '{ token: "jwt-for-7" }'],
            ["page", '"dashboard"'],
            ["res", "{ status: 200, id: 7 }"],
          ],
        },
      ],
    ),
  ),

  part(
    "refresh",
    "Then you press refresh",
    explain(
      "A refresh wipes React's memory: `user` is `null` and `page` is `\"loading\"` again. The cookie survives in the browser, but page code can't read it. So App does a [[current-user-check|who-am-I check]]: `getCurrentUser()` sends `GET /api/auth/me`, the browser adds the cookie, `requireAuth` verifies it, and `currentUser` looks the id up and answers `{ id, email }`.",
    ),
    code(
      "js",
      "The /me trip (shortened)",
      [
        "// App.jsx, on first load",
        "getCurrentUser().then((current) => {",
        "  setUser(current);",
        '  setPage(current ? "dashboard" : "login");',
        "});",
        "// routes/auth.js",
        'authRoutes.get("/me", requireAuth,',
        "  authController.currentUser);",
        "// requireAuth",
        "const payload = jwt.verify(token,",
        "  process.env.JWT_SECRET);",
        "req.user = { id: payload.sub };",
      ],
      {
        2: "GET /api/auth/me, with the cookie",
        4: "a user or null decides the page",
        10: "checks the signature and the expiry",
        12: "currentUser then runs SELECT … WHERE id",
      },
    ),
    inTheNotesApp(
      'Until `/me` answers, `page` is `"loading"` and App shows “Loading…”, so a logged-in user never sees the login form flash.',
      { fileId: "frontend/src/App.jsx" },
    ),
  ),

  part(
    "four-answers",
    "When /me says no",
    explain(
      'No cookie, an expired token, a forged one: `requireAuth` answers `401 "Please log in"`. A token for a deleted user gets past it, but `currentUser` finds no row and also answers 401. `getCurrentUser` catches the error and returns `null`, so App shows the login page. It catches every error, so if the API is down you see the login page too, not an error.',
    ),
    keyPoints(
      "200 with { id, email }: dashboard.",
      "401 from requireAuth or currentUser: login page.",
      "Network down or a 500: also the login page, quietly.",
      "Logging out clears the cookie, so the next /me is a 401.",
    ),
    quickCheck(
      "Ann logged in 8 days ago and comes back. The cookie and token last 7 days. What does she see?",
      [
        "The dashboard, because the browser remembers her",
        "The login page, after a moment of Loading…",
        "An error saying the token expired",
      ],
      1,
      "The cookie's Max-Age has passed, so the browser doesn't send it. /me gets no token, requireAuth answers 401, getCurrentUser returns null and App shows the login page.",
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Reading the token in the page",
      wrong: ["const loggedIn =", '  document.cookie.includes("token=");'],
      problem:
        "The cookie is httpOnly, so document.cookie never shows it and everyone looks logged out.",
      right: [
        "const user = await getCurrentUser();",
        "const loggedIn = user !== null;",
      ],
      why: "Only the server can read and verify the token, so ask it.",
    }),
    mistake({
      title: "Starting on the login page",
      language: "jsx",
      wrong: ['const [page, setPage] = useState("login");'],
      problem:
        "Before /me answers, a logged-in user sees the login form flash, then the dashboard.",
      right: ['const [page, setPage] = useState("loading");'],
      why: "You don't know who's there until the server says, so show a loading state.",
    }),
    mistake({
      title: "Sending the token back in the JSON",
      wrong: ["res.json({ id: user.id, token });"],
      problem:
        "Now page code holds the token and will likely store it in localStorage, where any XSS bug can steal it.",
      right: [
        'res.cookie("token", token, cookieOptions);',
        "res.json({ id: user.id, email: user.email });",
      ],
      why: "An httpOnly cookie keeps the token away from page JavaScript.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Which page on load?",
      task: 'Write `async startApp(fetchMe)` returning `{ user, page }`. `fetchMe()` resolves to `{ ok, json }` (with an async `json()`) or rejects when the network fails. Ok: `user` is the body and `page` is `"dashboard"`. Not ok, or a rejection: `user` is `null` and `page` is `"login"`.',
      starter: [
        "async function startApp(fetchMe) {",
        "  const res = await fetchMe();",
        "  const user = await res.json();",
        '  return { user, page: "dashboard" };',
        "}",
      ],
      tests: [
        [
          'startApp(async () => ({ ok: true, json: async () => ({ id: 7, email: "ann@x.io" }) }))',
          '{ user: { id: 7, email: "ann@x.io" }, page: "dashboard" }',
        ],
        [
          'startApp(async () => ({ ok: false, json: async () => ({ error: "Please log in" }) }))',
          '{ user: null, page: "login" }',
        ],
        [
          'startApp(async () => { throw new TypeError("Failed to fetch"); })',
          '{ user: null, page: "login" }',
        ],
      ],
      hint: "Use `try`/`catch` like `getCurrentUser`: throw when `!res.ok`, and return the login result from the `catch`.",
      solution: [
        "async function startApp(fetchMe) {",
        "  try {",
        "    const res = await fetchMe();",
        "    const user = await res.json();",
        "    if (!res.ok) throw new Error(user?.error);",
        '    return { user, page: "dashboard" };',
        "  } catch {",
        '    return { user: null, page: "login" };',
        "  }",
        "}",
      ],
    }),
    yourTurn({
      title: "The server's side of /me",
      task: 'Write `me(cookies, verify, users)` returning `{ status, body }`. `verify(token)` returns `{ sub }` or throws for a missing, forged or expired token. `users` is a Map from id to `{ id, email }`. Bad token, or no user with that id: 401 `{ error: "Please log in" }`. Else 200 with the user.',
      starter: [
        "function me(cookies, verify, users) {",
        "  const payload = verify(cookies.token);",
        "  const user = users.get(payload.sub);",
        "  return { status: 200, body: user };",
        "}",
      ],
      tests: [
        [
          '(() => { const users = new Map([[7, { id: 7, email: "ann@x.io" }]]); return me({ token: "t7" }, () => ({ sub: 7 }), users); })()',
          '{ status: 200, body: { id: 7, email: "ann@x.io" } }',
        ],
        [
          '(() => { const users = new Map([[7, { id: 7, email: "ann@x.io" }]]); return me({}, () => { throw new Error("jwt must be provided"); }, users); })()',
          '{ status: 401, body: { error: "Please log in" } }',
        ],
        [
          '(() => { const users = new Map(); return me({ token: "t9" }, () => ({ sub: 9 }), users); })()',
          '{ status: 401, body: { error: "Please log in" } }',
        ],
      ],
      hint: "Put `verify` in a `try` and return the 401 from the `catch`. Then check `users.get(payload.sub)` before answering 200.",
      solution: [
        'const NO = { status: 401, body: { error: "Please log in" } };',
        "function me(cookies, verify, users) {",
        "  let payload;",
        "  try {",
        "    payload = verify(cookies.token);",
        "  } catch {",
        "    return NO;",
        "  }",
        "  const user = users.get(payload.sub);",
        "  if (!user) return NO;",
        "  return { status: 200, body: user };",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Logging in, hop by hop", [
      [
        "The form",
        "handleSubmit stops the reload and calls login().",
        "await login({ email, password })",
      ],
      [
        "On the wire",
        "The password, once, as JSON. No cookie yet.",
        "POST /api/auth/login",
      ],
      [
        "Server check",
        "Find by email, bcrypt.compare; one 401 for both failures.",
        '"Invalid email or password"',
      ],
      [
        "The answer",
        "Set-Cookie for the browser, { id, email } for React.",
        "Set-Cookie: token=…; HttpOnly",
      ],
      [
        "Back in React",
        "handleLoggedIn sets user and page.",
        'setPage("dashboard")',
      ],
      [
        "Later requests",
        "The browser adds the cookie; requireAuth sets req.user.",
        "req.user = { id: 7 }",
      ],
      [
        "Page refresh",
        'React forgets; page starts at "loading".',
        "GET /api/auth/me",
      ],
      ["/me answers a user", "Dashboard.", '{ "id": 7, "email": "ann@x.io" }'],
      [
        "/me fails",
        "Any error, 401 or not: getCurrentUser returns null.",
        'setPage("login")',
      ],
    ]),
    quickCheck(
      "After logging in, how does GET /api/notes prove it's Ann asking?",
      [
        "request() adds her password to every call",
        "The browser sends the token cookie, and requireAuth verifies it",
        "React sends user.id from state in the URL",
      ],
      1,
      "The login answer's Set-Cookie stored a signed token. The browser sends it with every /api request, and requireAuth verifies the signature and sets req.user from it.",
    ),
  ),
);
