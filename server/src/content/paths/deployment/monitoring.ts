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

// Monitoring: finding out before your users do, a health endpoint taken
// apart, uptime checks, counting uptime step by step, the four numbers to
// watch, measuring every request, error tracking, alerts people trust, the
// Notes App, mistakes, practice and a recap.
export const monitoringModule = moduleLesson(
  "monitoring",
  "Monitoring",
  45,
  [
    "Explain why you need to know the app is broken before your users tell you.",
    "Point an uptime check at a health endpoint that reports the running version.",
    "Watch the four basic metrics: traffic, errors, latency and saturation.",
    "Collect errors with an error tracker that shows the stack trace and the release.",
    "Alert on what users feel, after a few failures in a row, not on every blip.",
  ],

  part(
    "why",
    "Finding out before your users do",
    explain(
      "The Notes App is live. One night the database runs out of space and every save fails. Without monitoring, you find out in the morning from an angry email. With it, your phone buzzes two minutes later. Monitoring is three tools working together: something that checks the site from outside, numbers over time, and a list of the errors that happened.",
    ),
    keyPoints(
      "Uptime check: is the site answering at all?",
      "Metrics: is it fast and healthy, compared with normal?",
      "Error tracking: what broke, where, and since which release?",
      "Logs fill in the detail of a single request.",
    ),
    explain(
      "You already write [[structured-logging|structured logs]] with a [[request-id|request id]] from Backend. Logs answer “what happened to this one request?” Monitoring answers “is something wrong right now?”, and points you to the logs to find out why.",
    ),
  ),

  part(
    "health-endpoint",
    "A health endpoint worth checking",
    explain(
      "Every check starts with a [[health-check|health endpoint]]: a cheap URL that answers 200 when the app is running. Make it report the version too. Then a check, a dashboard or a deploy script can see exactly which release is live, and you can tell whether an error started with the last deploy.",
    ),
    anatomy(
      "A health endpoint that reports its version",
      [
        "const version = process.env.APP_VERSION;",
        'app.get("/api/health", (_, res) =>',
        '  res.json({ status: "ok", version }),',
        ");",
      ],
      [
        [
          "process.env.APP_VERSION",
          "set at build",
          "CI passes the commit into the image, e.g. 3f9a1c2…",
        ],
        [
          '"/api/health"',
          "fixed path",
          "Checks, the host and deploy scripts all call this one URL.",
        ],
        [
          'status: "ok"',
          "alive",
          "Answering at all proves the process runs and Express works.",
        ],
        [
          "version",
          "which release",
          "Shows what's live, so you can match errors to a deploy.",
        ],
      ],
    ),
    keyPoints(
      "Keep it fast and free of side effects: it's called every minute.",
      "No secrets or settings in the answer: it's public.",
      "A 200 here should mean users can use the app.",
    ),
  ),

  part(
    "uptime",
    "Uptime checks",
    explain(
      "An [[uptime-check|uptime check]] is a service outside your host that requests a URL every minute or so, from several places in the world. When it gets no answer, or an error status, a few times in a row, it alerts you. Because it runs elsewhere, it still works when your whole host is down, which is exactly when you need it.",
    ),
    code(
      "bash",
      "What an uptime check does, every minute",
      [
        "curl -fsS --max-time 10 \\",
        "  https://notes.example.com/api/health",
        '# {"status":"ok","version":"3f9a1c2"}',
      ],
      {
        1: "-f: fail on 4xx/5xx; give up after 10 s",
        2: "the real public URL, through DNS and HTTPS",
      },
    ),
    keyPoints(
      "Check the public URL, so DNS, HTTPS and the host are tested too.",
      "Alert after 2–3 failures in a row, not one.",
      "Its history is your real uptime, e.g. 99.9% this month.",
    ),
  ),

  part(
    "uptime-trace",
    "Counting uptime, step by step",
    explain(
      "An uptime percentage is just passed checks divided by all checks. Step through four results: three 200s and one 503 from the night the database was full.",
    ),
    trace(
      "Uptime from four checks",
      [
        "const checks = [200, 200, 503, 200];",
        "let up = 0;",
        "for (const status of checks) {",
        "  if (status === 200) up++;",
        "}",
        "const pct = (up / checks.length) * 100;",
        'console.log(pct + "%");',
      ],
      [
        {
          line: 1,
          note: "Four results from the uptime check, oldest first.",
          vars: [["checks", "[200, 200, 503, 200]"]],
        },
        {
          line: 2,
          note: "No passed checks counted yet.",
          vars: [
            ["checks", "[200, 200, 503, 200]"],
            ["up", "0"],
          ],
        },
        {
          line: 4,
          note: "First check: 200, so up becomes 1.",
          vars: [
            ["checks", "[200, 200, 503, 200]"],
            ["up", "1"],
            ["status", "200"],
          ],
        },
        {
          line: 4,
          note: "Second check: 200 again. up is 2.",
          vars: [
            ["checks", "[200, 200, 503, 200]"],
            ["up", "2"],
            ["status", "200"],
          ],
        },
        {
          line: 4,
          note: "503: the app answered, but with an error. It counts as down, so up stays 2.",
          vars: [
            ["checks", "[200, 200, 503, 200]"],
            ["up", "2"],
            ["status", "503"],
          ],
        },
        {
          line: 4,
          note: "The last check passes: up is 3.",
          vars: [
            ["checks", "[200, 200, 503, 200]"],
            ["up", "3"],
            ["status", "200"],
          ],
        },
        {
          line: 6,
          note: "The loop is done, so status is gone. 3 of 4 checks passed.",
          vars: [
            ["checks", "[200, 200, 503, 200]"],
            ["up", "3"],
            ["pct", "75"],
          ],
        },
        {
          line: 7,
          note: "75% uptime. Real checks run every minute, so a month has about 43,000 of them.",
          vars: [
            ["checks", "[200, 200, 503, 200]"],
            ["up", "3"],
            ["pct", "75"],
          ],
          output: "75%",
        },
      ],
    ),
  ),

  part(
    "metrics",
    "The four numbers to watch",
    explain(
      "[[metrics|Metrics]] are numbers measured over time and drawn as graphs. Most hosts already graph CPU, memory and requests for you. Four numbers tell you most of what matters. Learn what normal looks like for each, so a spike after a deploy stands out at a glance.",
    ),
    reference("The four basic metrics", [
      ["Traffic", "How many requests arrive.", "120 requests per minute"],
      ["Errors", "How many of them fail: the error rate.", "0.2% answered 5xx"],
      [
        "Latency",
        "How long answers take; watch the slow ones too.",
        "p95: 180 ms",
      ],
      [
        "Saturation",
        "How full the machine is.",
        "CPU 85%, memory 450 of 512 MB",
      ],
    ]),
    explain(
      "For [[latency]], an average hides the slow requests. p95 means 95% of requests were faster than this; the slowest 5% are the users who complain. A p95 that jumps from 180 ms to 2 s after a deploy is a clue, even with no errors.",
    ),
  ),

  part(
    "measuring",
    "Measuring every request",
    explain(
      "Hosts measure from outside the app. To see each route's numbers, log one structured line per request with its path, status and time. A log or metrics tool can then count and graph them: error rate per route, p95 per route.",
    ),
    code(
      "js",
      "One line per request (not in the Notes App)",
      [
        "app.use((req, res, next) => {",
        "  const start = performance.now();",
        '  res.on("finish", () => {',
        "    const ms = performance.now() - start;",
        "    console.log(JSON.stringify({",
        "      path: req.path,",
        "      status: res.statusCode,",
        "      ms: Math.round(ms),",
        "    }));",
        "  });",
        "  next();",
        "});",
      ],
      {
        2: "the clock starts as the request arrives",
        3: "runs once the answer has been sent",
        5: "JSON: easy for tools to count and graph",
      },
    ),
    quickCheck(
      "After a deploy, there are no new errors, but p95 latency jumped from 180 ms to 2 s. What does that tell you?",
      [
        "Nothing: no errors means it's fine",
        "Something in the release made some requests slow",
        "The uptime check is broken",
      ],
      1,
      "Users feel slowness even when nothing fails. A jump that lines up with a deploy points at that release; check which route got slow, for example a query that lost its index.",
    ),
  ),

  part(
    "error-tracking",
    "Error tracking",
    explain(
      "[[error-tracking|Error tracking]] tools like Sentry collect every error from the server and the browser, group repeats of the same error, and show how often each happens. Give them the release and they show which deploy brought an error in. Upload [[source-map|source maps]] and a browser error points at `NoteForm.jsx:42` instead of minified code.",
    ),
    code(
      "js",
      "instrument.js, loaded first (not in the Notes App)",
      [
        'import * as Sentry from "@sentry/node";',
        "",
        "Sentry.init({",
        "  dsn: process.env.SENTRY_DSN,",
        "  release: process.env.APP_VERSION,",
        "  environment: process.env.NODE_ENV,",
        "});",
      ],
      {
        4: "where to send errors; set on the host",
        5: "tags each error with the commit",
        6: "keeps staging errors apart from production",
      },
    ),
    keyPoints(
      "Grouped: 500 copies of one bug show as one issue.",
      "Each error has its stack trace, route and release.",
      "Errors are reported even when nobody writes in.",
    ),
  ),

  part(
    "alerts",
    "Alerts people trust",
    explain(
      "An alert should mean “a person must act now”. Alert on what users feel: the site is down, the error rate is above 2% for five minutes, p95 is over 2 s. Don't alert on every single failed check or a short CPU spike. If alerts keep firing for nothing, people mute them, just like a flaky test teaches people to ignore red.",
    ),
    reference("Good alerts", [
      [
        "Site down",
        "Uptime check failed 3 times in a row.",
        "GET /api/health: no answer",
      ],
      [
        "Error rate",
        "Above a threshold for some minutes.",
        "5xx above 2% for 5 minutes",
      ],
      ["Slow", "p95 latency over a limit.", "p95 above 2 s for 10 minutes"],
      [
        "New error",
        "An error the tracker has never seen, after a deploy.",
        "TypeError in notesController",
      ],
    ]),
    quickCheck(
      "Your uptime check alerts on every single failed request. It wakes you twice a week, and each time the site is fine. What's the best change?",
      [
        "Turn the alert off",
        "Alert only after 3 failures in a row",
        "Check every 10 seconds instead",
      ],
      1,
      "One failed check is often a network blip. Requiring a few failures in a row keeps real outages and drops the noise, so people still trust the alert when it fires.",
    ),
  ),

  part(
    "notes-app",
    "Monitoring the Notes App",
    explain(
      "The Notes App has no monitoring yet: no uptime check, no metrics, no error tracking. Errors only reach `console.error` in its error middleware, so they sit in the host's logs until someone looks. Its health endpoint answers `{ status: \"ok\" }` without a version. This learning site's `/api/health` also returns `version` and `uptime`, and its release workflow polls it until the new commit is live.",
    ),
    inTheNotesApp(
      '`GET /api/health` returns `{ status: "ok" }`. Adding `version` from `APP_VERSION` is the first step towards monitoring it.',
      { fileId: "backend/src/app.js" },
    ),
    inTheNotesApp(
      "The `HEALTHCHECK` calls `/api/health` from inside the container. That helps Docker and the host, but it can't tell you the public site is unreachable.",
      { fileId: "backend/Dockerfile" },
    ),
    keyPoints(
      "Add version to /api/health.",
      "Point an outside uptime check at the public URL.",
      "Add an error tracker with the release set.",
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "A health check that checks nothing",
      wrong: [
        'app.get("/api/health", (_, res) =>',
        "  res.sendStatus(200),",
        ");",
        "// database down: still 200",
      ],
      problem:
        "Every save fails because the database is unreachable, yet the health check stays green and nobody is alerted.",
      right: [
        'app.get("/api/health", async (_, res) => {',
        '  await pool.query("SELECT 1");',
        '  res.json({ status: "ok" });',
        "});",
      ],
      why: "If the query throws, Express 5 passes the error on and the answer is 500, so the check fails when users would.",
    }),
    mistake({
      title: "Watching only from inside",
      language: "bash",
      wrong: ["# Docker HEALTHCHECK only", "curl localhost:3000/api/health"],
      problem:
        "The container is healthy, but the domain's DNS record is wrong. Users see nothing and no check notices.",
      right: [
        "# an outside service, every minute",
        "curl -fsS https://notes.example.com/api/health",
      ],
      why: "A check from outside goes through DNS, HTTPS and the host, just like a user.",
    }),
    mistake({
      title: "Errors without a release",
      wrong: ["Sentry.init({", "  dsn: process.env.SENTRY_DSN,", "});"],
      problem:
        "A new error appears, but you can't tell whether today's deploy caused it or it's been there for weeks.",
      right: [
        "Sentry.init({",
        "  dsn: process.env.SENTRY_DSN,",
        "  release: process.env.APP_VERSION,",
        "});",
      ],
      why: "With the release set, the tracker shows the first release that had each error: the one to roll back.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Error rate from status codes",
      task: "Write `errorRate(statuses)`. `statuses` is a list of HTTP status codes from one minute of requests. Return the percentage that are server errors (500 or above), as a number. Return 0 for an empty list. A 404 is the user's mistake, not an outage.",
      starter: ["function errorRate(statuses) {", "  return 0;", "}"],
      tests: [
        ["errorRate([200, 500, 200, 503])", "50"],
        ["errorRate([200, 404, 201, 200])", "0"],
        ["errorRate([502])", "100"],
        ["errorRate([])", "0"],
      ],
      hint: "Count the codes with `status >= 500`, divide by `statuses.length` and multiply by 100. Check for an empty list first, or you divide by zero.",
      solution: [
        "function errorRate(statuses) {",
        "  if (statuses.length === 0) return 0;",
        "  const errors = statuses.filter(",
        "    (status) => status >= 500,",
        "  ).length;",
        "  return (errors / statuses.length) * 100;",
        "}",
      ],
    }),
    yourTurn({
      title: "Alert after failures in a row",
      task: "Write `shouldAlert(results, n)`. `results` is a list of uptime check results, oldest first, each `true` (passed) or `false` (failed). Return `true` only if the last `n` checks all failed. If there are fewer than `n` results, return `false`.",
      starter: [
        "function shouldAlert(results, n) {",
        "  return results.includes(false);",
        "}",
      ],
      tests: [
        ["shouldAlert([true, false, false, false], 3)", "true"],
        ["shouldAlert([false, true, false, false], 3)", "false"],
        ["shouldAlert([false, false, false, true], 3)", "false"],
        ["shouldAlert([false, false], 3)", "false"],
        ["shouldAlert([true, false], 1)", "true"],
      ],
      hint: "`results.slice(-n)` gives the last n results. Check its length is n, then use `.every((ok) => !ok)`.",
      solution: [
        "function shouldAlert(results, n) {",
        "  const last = results.slice(-n);",
        "  return (",
        "    last.length === n &&",
        "    last.every((ok) => !ok)",
        "  );",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Monitoring cheat sheet", [
      [
        "Health endpoint",
        "A cheap URL that answers 200 and the running version.",
        'GET /api/health → { status: "ok", version }',
      ],
      [
        "Uptime check",
        "An outside service calls the public URL every minute.",
        "curl -fsS https://notes.example.com/api/health",
      ],
      [
        "Uptime",
        "Passed checks divided by all checks.",
        "99.9% ≈ 43 minutes down a month",
      ],
      ["Traffic", "Requests per second or minute.", "120 req/min"],
      ["Error rate", "Share of answers that are 5xx.", "0.2%"],
      ["Latency p95", "95% of requests are faster than this.", "180 ms"],
      ["Saturation", "How full CPU and memory are.", "CPU 85%"],
      [
        "Error tracking",
        "Groups errors with stack trace and release.",
        "release: process.env.APP_VERSION",
      ],
      [
        "Good alert",
        "On what users feel, after a few failures, needs action.",
        "5xx above 2% for 5 minutes",
      ],
    ]),
    quickCheck(
      "Ten minutes after a deploy, the error tracker shows a new TypeError on every save. Which part of monitoring tells you which release brought it in?",
      [
        "The uptime check",
        "The release tag on each tracked error",
        "The CPU graph",
      ],
      1,
      "The uptime check only sees that /api/health answers, and CPU is about load. The error tracker records the release with each error, so it shows the error first appeared in the new deploy.",
    ),
  ),
);
