import {
  anatomy,
  code,
  explain,
  inTheNotesApp,
  keyPoints,
  mistake,
  moduleLesson,
  pageYourTurn,
  part,
  quickCheck,
  reference,
  trace,
  yourTurn,
} from "../blocks.js";

// Browser tests: the whole app in a real browser, Playwright, a browser
// test taken apart, locators, auto-waiting, waiting step by step, headless
// browsers and starting the app, what deserves a browser test, a browser
// test for the Notes App, mistakes, practice and a recap.
export const browserTestsModule = moduleLesson(
  "browser-tests",
  "Browser tests",
  45,
  [
    "Explain what an end-to-end test proves that API and component tests can't.",
    "Write a Playwright test that opens a page, types, clicks and checks the result.",
    "Find elements with locators by role, label and text, not CSS classes.",
    "Rely on auto-waiting instead of fixed sleeps.",
    "Run browser tests headless, and keep them for a few main journeys.",
  ],

  part(
    "whole-app",
    "The whole app, in a real browser",
    explain(
      "Your NoteForm tests ran in jsdom with a fake API; your API tests sent requests with no page at all. Neither proves a person can open the site, log in and add a note. An [[e2e-test|end-to-end test]] does: it drives a real browser against the running frontend, backend and database, clicking and typing like a user.",
    ),
    keyPoints(
      "Real browser, real frontend, real API, real database.",
      "A pass means the journey works for real.",
      "Slow: seconds per test, not milliseconds.",
      "So keep a handful, for the journeys that matter most.",
    ),
  ),

  part(
    "playwright",
    "Playwright",
    explain(
      "Playwright is a test runner that controls Chromium, Firefox and WebKit. Each test gets a fresh `page`, like a new private window. You tell the page where to go and what to do, then `expect` what should be on screen. This site's own browser check uses it; the Notes App has no browser tests yet.",
    ),
    code(
      "bash",
      "Setting it up and running it",
      [
        "npm init playwright@latest",
        "npx playwright test",
        "npx playwright test --headed",
        "npx playwright test --ui",
      ],
      {
        1: "installs it, the browsers and a config",
        2: "runs every test in e2e/",
        3: "with a visible window",
        4: "step through each action and see the page",
      },
    ),
  ),

  part(
    "anatomy",
    "A browser test taken apart",
    explain(
      "A browser test reads like instructions to a person: go to the page, fill in the title, click Save, the note should appear. Every action is `await`ed, because the browser runs in another process.",
    ),
    anatomy(
      "One step of a journey",
      [
        'await page.goto("/");',
        'await page.getByLabel("Title")',
        '  .fill("Shopping");',
        'await expect(page.getByText("Shopping"))',
      ],
      [
        [
          'page.goto("/")',
          "open a page",
          "Relative to the baseURL in the config.",
        ],
        [
          'getByLabel("Title")',
          "find a field",
          "The input whose label says Title, as a person would find it.",
        ],
        ['.fill("Shopping")', "type", "Clears the field and types the text."],
        [
          "await expect(",
          "check, and wait",
          "Then .toBeVisible(): retried until the text shows or time runs out.",
        ],
      ],
    ),
  ),

  part(
    "locators",
    "Locators: find it like a person",
    explain(
      "A [[locator]] says how to find an element. Find it the way a user would: a button by its role and name, a field by its label, a note by its text. These are the same queries React Testing Library uses. A class like `.button-primary` can change in any restyle; the word Save on the button rarely does.",
    ),
    reference("Locators, best first", [
      [
        "getByRole",
        "A role and its accessible name.",
        'page.getByRole("button", { name: "Save" })',
      ],
      ["getByLabel", "A form field by its label.", 'page.getByLabel("Title")'],
      ["getByText", "Any element by its text.", 'page.getByText("Shopping")'],
      [
        "getByTestId",
        "A data-testid you added. Last resort.",
        'page.getByTestId("note-card")',
      ],
      [
        "locator(css)",
        "A CSS selector. Breaks when markup changes.",
        'page.locator(".button-primary")',
      ],
    ]),
    quickCheck(
      'A save button is `<div class="btn" onclick="save()">Save</div>`. Why can\'t `getByRole("button", { name: "Save" })` find it?',
      [
        "The text is wrong",
        "A div has no button role",
        "Locators can't read text",
      ],
      1,
      "Roles come from the element: a `<button>` is a button, a `<div>` isn't. A real button also works with the keyboard and screen readers, so a test that finds it by role also checks it's usable.",
    ),
  ),

  part(
    "auto-waiting",
    "Auto-waiting",
    explain(
      "After you click Save, the note appears only once the API answers. With [[auto-waiting]], Playwright waits for you: before a click it waits until the button is visible and enabled, and `expect(…).toBeVisible()` keeps looking until the note shows up, up to a timeout (5 seconds by default). So you never write a fixed sleep.",
    ),
    code(
      "js",
      "Waiting for a note to appear",
      [
        "await page",
        '  .getByRole("button", { name: "Save" })',
        "  .click();",
        "",
        "await expect(",
        '  page.getByRole("heading",',
        '    { name: "Shopping" }),',
        ").toBeVisible();",
      ],
      {
        3: "waits until the button can be clicked",
        5: "retried until it passes or times out",
        6: "each note card's title is an h2",
      },
    ),
    keyPoints(
      "Actions wait until the element is ready.",
      "expect on a locator retries until it passes.",
      "No waitForTimeout: fixed sleeps are slow and still flaky.",
    ),
  ),

  part(
    "wait-step",
    "Waiting, step by step",
    explain(
      "Under the hood, auto-waiting is a loop: look, and if it isn't there yet, look again, until a limit. Here the note appears on the third look, the way it would once the API answers.",
    ),
    trace(
      "Polling until the note shows",
      [
        "let looks = 0;",
        "function noteShown() {",
        "  looks++;",
        "  return looks >= 3;",
        "}",
        "function waitFor(check, max) {",
        "  for (let i = 1; i <= max; i++) {",
        "    if (check()) return i;",
        "  }",
        '  throw new Error("Timed out");',
        "}",
        "const tries = waitFor(noteShown, 10);",
        "console.log(tries);",
      ],
      [
        {
          line: 12,
          note: "Start waiting, at most 10 looks.",
          vars: [
            ["looks", "0"],
            ["noteShown", "ƒ noteShown()"],
            ["waitFor", "ƒ waitFor(check, max)"],
          ],
        },
        {
          line: 8,
          note: "First look: the API hasn't answered, so not shown yet.",
          vars: [
            ["check", "ƒ noteShown()"],
            ["max", "10"],
            ["i", "1"],
          ],
          stack: ["waitFor"],
        },
        {
          line: 8,
          note: "Second look: still not there. Keep going.",
          vars: [
            ["check", "ƒ noteShown()"],
            ["max", "10"],
            ["i", "2"],
          ],
          stack: ["waitFor"],
        },
        {
          line: 8,
          note: "Third look: `looks` is 3, the note is shown, so return 3.",
          vars: [
            ["check", "ƒ noteShown()"],
            ["max", "10"],
            ["i", "3"],
          ],
          stack: ["waitFor"],
        },
        {
          line: 13,
          note: "It waited exactly as long as needed. A fixed sleep would wait too long or not long enough.",
          vars: [
            ["looks", "3"],
            ["noteShown", "ƒ noteShown()"],
            ["waitFor", "ƒ waitFor(check, max)"],
            ["tries", "3"],
          ],
          output: "3",
        },
      ],
    ),
  ),

  part(
    "headless",
    "Headless, with the app running",
    explain(
      "On a server there's no screen, so tests run in a [[headless-browser|headless browser]]: the real browser, without a window. Playwright does that by default. The app must be running too: `webServer` in the config starts it and waits for its URL before any test runs. The Notes App would also need PostgreSQL with a test database.",
    ),
    code(
      "js",
      "playwright.config.js (not in the Notes App)",
      [
        "export default defineConfig({",
        '  testDir: "e2e",',
        "  use: {",
        '    baseURL: "http://localhost:5173",',
        "  },",
        "  webServer: [",
        '    { command: "npm run dev",',
        '      cwd: "backend", port: 3000 },',
        '    { command: "npm run dev",',
        '      cwd: "frontend", port: 5173 },',
        "  ],",
        "});",
      ],
      {
        4: 'so page.goto("/") opens the frontend',
        7: "start the API, wait until port 3000 answers",
        9: "start Vite, which forwards /api to the API",
      },
    ),
    keyPoints(
      "Headless by default; --headed to watch.",
      "This site's CI runs its browser check headless, split over 3 machines.",
      "Each test opens a fresh page: no cookies left from the last one.",
    ),
  ),

  part(
    "what-deserves",
    "What deserves a browser test",
    explain(
      "Browser tests are the top of the pyramid: slow, and with many moving parts. Write one for each journey that must never break: register, log in, add a note, delete it. Test every validation rule and error message lower down, where it takes milliseconds. Give each test its own new user, so it never depends on data another test left.",
    ),
    quickCheck(
      "Which of these is best as a browser test?",
      [
        "A 101-character title is rejected",
        "A new user can register and add a note",
        "validateNote returns an array",
      ],
      1,
      "Registering and adding a note crosses every part of the app, which only a browser test covers. The title rule is faster and clearer as a unit test of validateNote.",
    ),
  ),

  part(
    "notes-app",
    "A browser test for the Notes App",
    explain(
      "The Notes App has no browser tests. Here's what its main journey would look like in `e2e/notes.spec.js`. Its forms already use the `Input` component, which links every label to its field, and real `<button>`s with clear text, so role and label locators work without changes.",
    ),
    code(
      "js",
      "A fresh user, every run",
      [
        "async function registerNewUser(page) {",
        "  const email = `u${Date.now()}@example.com`;",
        '  await page.goto("/");',
        '  await page.getByRole("button",',
        '    { name: "Register" }).click();',
        '  await page.getByLabel("Email").fill(email);',
        "  await page.getByLabel(/^Password/)",
        '    .fill("long-password");',
        '  await page.getByRole("button",',
        '    { name: "Register" }).click();',
        "}",
      ],
      {
        2: "a new email each time",
        4: "the login page's link to Register",
        7: "the label starts with Password",
        9: "submit: the app logs you in",
      },
    ),
    code(
      "js",
      "e2e/notes.spec.js (not in the Notes App)",
      [
        'test("a new user adds a note",',
        "  async ({ page }) => {",
        "    await registerNewUser(page);",
        '    await page.getByLabel("Title")',
        '      .fill("Milk");',
        "    await page",
        '      .getByRole("button", { name: "Save" })',
        "      .click();",
        "    await expect(",
        '      page.getByRole("heading",',
        '        { name: "Milk" }),',
        "    ).toBeVisible();",
        "  });",
      ],
      {
        3: "its own user: depends on no other test",
        4: "the dashboard's note form",
        10: "the new note card's title",
      },
    ),
    inTheNotesApp(
      "NoteForm's fields are labelled Title and Note, and its button says Save: exactly what the locators look for.",
      { fileId: "frontend/src/components/NoteForm.jsx" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Sleeping a fixed time",
      wrong: [
        "await page.waitForTimeout(2000);",
        'expect(await page.textContent("h2"))',
        '  .toBe("Milk");',
      ],
      problem:
        "Two seconds is wasted when the note shows in 100 ms, and too short when the server is slow.",
      right: [
        "await expect(",
        '  page.getByRole("heading", { name: "Milk" }),',
        ").toBeVisible();",
      ],
      why: "A web-first expect waits exactly as long as needed and retries until it passes.",
    }),
    mistake({
      title: "Finding elements by CSS",
      wrong: ['await page.click(".button-primary");'],
      problem:
        "Rename a class or wrap the button in a div and the test breaks, though the app works fine.",
      right: [
        'await page.getByRole("button", { name: "Save" })',
        "  .click();",
      ],
      why: "Role and name are what the user sees; they change only when the behaviour changes.",
    }),
    mistake({
      title: "Tests that depend on each other",
      wrong: ['test("registers ana", …);', 'test("ana adds a note", …);'],
      problem:
        "The second test fails when run alone, or when the first one fails, or when they run in parallel.",
      right: [
        'test("ana adds a note", async ({ page }) => {',
        "  await registerNewUser(page);",
        "  // …",
        "});",
      ],
      why: "Each test makes its own user, so it passes alone, in any order.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Wait for it",
      task: 'Write `waitFor(check, max)`. Call `check()` up to `max` times. As soon as it returns `true`, return the attempt number (1 for the first try). If it never does, return `"timeout"`.',
      starter: [
        "function waitFor(check, max) {",
        '  return check() ? 1 : "timeout";',
        "}",
      ],
      tests: [
        ["(() => { let n = 0; return waitFor(() => ++n === 3, 10); })()", "3"],
        ["waitFor(() => false, 5)", '"timeout"'],
        ["waitFor(() => true, 5)", "1"],
        [
          "(() => { let n = 0; waitFor(() => { n++; return false; }, 4); return n; })()",
          "4",
        ],
      ],
      hint: 'Loop `for (let i = 1; i <= max; i++)` and return `i` when `check()` is true. After the loop, return `"timeout"`.',
      solution: [
        "function waitFor(check, max) {",
        "  for (let i = 1; i <= max; i++) {",
        "    if (check()) return i;",
        "  }",
        '  return "timeout";',
        "}",
      ],
    }),
    yourTurn({
      title: "Find by role and name",
      task: 'Write `getByRole(elements, role, name)`. `elements` is an array like `{ role: "button", name: "Save" }`. Return the one element with that role and name. If none match, throw an `Error` with the message `"No " + role + " named " + name`.',
      starter: [
        "function getByRole(elements, role, name) {",
        "  return elements.find((el) => el.name === name);",
        "}",
      ],
      tests: [
        [
          'getByRole([{ role: "heading", name: "Save" }, { role: "button", name: "Save" }], "button", "Save")',
          '{ role: "button", name: "Save" }',
        ],
        [
          '(() => { try { getByRole([{ role: "link", name: "Save" }], "button", "Save"); return "found"; } catch (e) { return e.message; } })()',
          '"No button named Save"',
        ],
      ],
      hint: "Match both `el.role === role` and `el.name === name`. If `find` gives `undefined`, throw.",
      solution: [
        "function getByRole(elements, role, name) {",
        "  const found = elements.find(",
        "    (el) => el.role === role && el.name === name,",
        "  );",
        '  if (!found) throw new Error("No " + role + " named " + name);',
        "  return found;",
        "}",
      ],
    }),
    pageYourTurn({
      title: "Make it findable",
      task: 'A test wants `getByLabel("Title")` and `getByRole("button", { name: "Save" })`, but this page has a placeholder instead of a label and a `div` instead of a button. Add `<label for="title">Title</label>` before the input and make `#save` a real `<button type="button">`. The script should still add the note.',
      starter: [
        '<input id="title" placeholder="Title">',
        '<div id="save" class="btn">Save</div>',
        '<ul id="notes"></ul>',
        "<script>",
        '  const input = document.querySelector("#title");',
        '  document.querySelector("#save").addEventListener("click", () => {',
        '    const li = document.createElement("li");',
        "    li.textContent = input.value;",
        '    document.querySelector("#notes").append(li);',
        "  });",
        "</script>",
      ],
      checks: [
        {
          kind: "exists",
          label: "The input has a label",
          selector: 'label[for="title"]',
        },
        {
          kind: "exists",
          label: "Save is a real button",
          selector: "button#save",
        },
        {
          kind: "text",
          label: "The button says Save",
          selector: "#save",
          text: "Save",
        },
        {
          kind: "type",
          label: "Type a title",
          selector: "#title",
          value: "Milk",
        },
        { kind: "click", label: "Click Save", selector: "#save" },
        {
          kind: "text",
          label: "The note appears",
          selector: "#notes li",
          text: "Milk",
        },
      ],
      hint: 'Swap `<div id="save" class="btn">` for `<button id="save" type="button">`, and put the label in front of the input. The script finds both by id, so it needs no changes.',
      solution: [
        '<label for="title">Title</label>',
        '<input id="title">',
        '<button id="save" type="button">Save</button>',
        '<ul id="notes"></ul>',
        "<script>",
        '  const input = document.querySelector("#title");',
        '  document.querySelector("#save").addEventListener("click", () => {',
        '    const li = document.createElement("li");',
        "    li.textContent = input.value;",
        '    document.querySelector("#notes").append(li);',
        "  });",
        "</script>",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Browser testing cheat sheet", [
      [
        "End-to-end test",
        "A real browser through the whole app.",
        "register, add a note, see it",
      ],
      ["page.goto", "Open a page.", 'await page.goto("/")'],
      [
        "getByRole",
        "Find by role and name. Best choice.",
        'getByRole("button", { name: "Save" })',
      ],
      ["getByLabel", "A field by its label.", 'getByLabel("Title")'],
      ["fill / click", "Type into a field; click.", '.fill("Milk"), .click()'],
      [
        "expect + locator",
        "Retried until it passes.",
        "await expect(note).toBeVisible()",
      ],
      [
        "Auto-waiting",
        "Waits until the element is ready.",
        "no waitForTimeout",
      ],
      [
        "Headless",
        "A real browser with no window.",
        "the default; --headed to watch",
      ],
      [
        "webServer",
        "Starts the app before the tests.",
        'command: "npm run dev"',
      ],
      [
        "Few and important",
        "Main journeys only; details lower down.",
        "login, add, delete",
      ],
    ]),
    quickCheck(
      "After clicking Save, your test checks for the note straight away and sometimes fails. What's the fix?",
      [
        "Add waitForTimeout(3000) before the check",
        "Use await expect(locator).toBeVisible()",
        "Run the test with a visible window",
      ],
      1,
      "A web-first expect keeps retrying until the note appears or the timeout runs out, so it waits exactly as long as the API takes. A fixed sleep is slow and still fails when the server is slower than you guessed.",
    ),
  ),
);
