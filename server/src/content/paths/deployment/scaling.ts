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

// Scaling: do you need to scale, scaling up, scaling out on a host, an
// autoscaling rule taken apart, how many copies step by step, scaling down
// and cooldowns, cold starts, the database is next, the Notes App, mistakes,
// practice and a recap.
export const scalingModule = moduleLesson(
  "scaling",
  "Scaling",
  45,
  [
    "Use metrics to find which limit you're hitting before you scale anything.",
    "Scale up with a bigger plan, and know why one Node process won't use extra cores.",
    "Run more copies on a host and set autoscaling with a minimum, a maximum and a target.",
    "Explain cold starts, and decide when to keep a copy always running.",
    "Keep the database within its connection limit as the number of copies grows.",
  ],

  part(
    "when",
    "Do you need to scale?",
    explain(
      "The Notes App gets popular and saving feels slow. Before paying for more, find out why. Your [[metrics]] tell you: CPU at 95% means the app needs more computing; memory near its limit means more memory; CPU low but slow answers usually means the database or a slow query. You met the ideas in Backend: a bigger machine, or [[horizontal-scaling|more copies]]. Here is how you do it on a host.",
    ),
    reference("What the graphs say", [
      [
        "CPU near 100%",
        "The app can't compute fast enough.",
        "more copies, or a bigger plan",
      ],
      [
        "Memory near the limit",
        "Restarts when it runs out.",
        "more memory, or find the leak",
      ],
      [
        "CPU low, still slow",
        "Waiting on something else.",
        "a slow query: add an index",
      ],
      [
        "Errors at peak only",
        "A limit is hit under load.",
        "database connections used up",
      ],
    ]),
  ),

  part(
    "up",
    "Scaling up",
    explain(
      "[[vertical-scaling|Vertical scaling]] means a bigger plan: more CPU and memory for the same copy. On most hosts it's one setting and no code changes. It has limits: the biggest plan is the ceiling, it's still one machine that can fail, and one Node process uses one CPU core. Extra cores help only with more processes, such as [[node-cluster|cluster]] or more copies.",
    ),
    keyPoints(
      "Easiest first step: change the plan.",
      "More memory helps a process that runs out.",
      "More cores need more Node processes to use them.",
      "Still one copy: if it fails, the app is down.",
    ),
  ),

  part(
    "out",
    "Scaling out on a host",
    explain(
      "Scaling out means more copies of the same image. The host runs them and puts its [[load-balancer|load balancer]] in front, so you just set a number. It only works if the app is [[stateless]]: no logins or data kept in one copy's memory, because the next request may land on another copy. Two copies also mean one can fail, or be replaced in a deploy, while the other serves.",
    ),
    code(
      "bash",
      "On Fly.io, for example (not in the Notes App)",
      ["fly scale count 3", "fly scale memory 1024"],
      {
        1: "out: three copies behind the load balancer",
        2: "up: 1 GB of memory for each copy",
      },
    ),
    quickCheck(
      "The API keeps each user's rate-limit counter in a JavaScript Map. You scale from 1 copy to 3. What happens?",
      [
        "Nothing changes",
        "Each copy counts separately, so the limit is about 3 times looser",
        "The host merges the Maps",
      ],
      1,
      "Each copy has its own memory, and requests spread across them. Shared state must live somewhere all copies reach, such as the database or Redis.",
    ),
  ),

  part(
    "autoscaling",
    "Autoscaling",
    explain(
      "Traffic isn't flat: busy in the evening, quiet at night. With [[autoscaling]], the host adds copies when a metric such as CPU goes above a target and removes them when it falls. You set a minimum, so there's always enough, and a maximum, so a traffic spike or a bug can't run up a huge bill or exhaust the database.",
    ),
    anatomy(
      "An autoscaling rule (the shape varies by host)",
      [
        "{",
        '  "minCopies": 2, "maxCopies": 6,',
        '  "metric": "cpu", "targetPercent": 70',
        "}",
      ],
      [
        [
          '"minCopies": 2',
          "the floor",
          "Never fewer: one can fail or deploy while the other serves.",
        ],
        [
          '"maxCopies": 6',
          "the ceiling",
          "Caps the cost and the database connections.",
        ],
        [
          '"metric": "cpu"',
          "what to watch",
          "Average CPU across all copies; some hosts use requests instead.",
        ],
        [
          '"targetPercent": 70',
          "the aim",
          "Add copies above it, remove them well below it. Leaves room for spikes.",
        ],
      ],
    ),
  ),

  part(
    "how-many",
    "How many copies, step by step",
    explain(
      "A common rule: wanted copies = current copies × current CPU ÷ target, rounded up, then kept between the minimum and maximum. Two copies at 90% CPU with a 70% target:",
    ),
    trace(
      "Working out the wanted copies",
      [
        "const current = 2;",
        "const cpu = 90;",
        "const target = 70;",
        "let want = Math.ceil(",
        "  (current * cpu) / target,",
        ");",
        "want = Math.min(6, Math.max(2, want));",
        'console.log("copies:", want);',
      ],
      [
        {
          line: 1,
          note: "Two copies are running now.",
          vars: [["current", "2"]],
        },
        {
          line: 3,
          note: "Average CPU is 90%; the rule aims for 70%.",
          vars: [
            ["current", "2"],
            ["cpu", "90"],
            ["target", "70"],
          ],
        },
        {
          line: 4,
          note: "2 × 90 = 180 “CPU-percent” of work. At 70% each, that needs 180 ÷ 70 ≈ 2.57 copies. Rounded up: 3.",
          vars: [
            ["current", "2"],
            ["cpu", "90"],
            ["target", "70"],
            ["want", "3"],
          ],
        },
        {
          line: 7,
          note: "Kept between min 2 and max 6. 3 is inside, so it stays 3.",
          vars: [
            ["current", "2"],
            ["cpu", "90"],
            ["target", "70"],
            ["want", "3"],
          ],
        },
        {
          line: 8,
          note: "The host starts one more copy. The work spreads over three: about 60% each.",
          vars: [
            ["current", "2"],
            ["cpu", "90"],
            ["target", "70"],
            ["want", "3"],
          ],
          output: "copies: 3",
        },
      ],
    ),
  ),

  part(
    "scale-down",
    "Scaling down and cooldowns",
    explain(
      "Adding copies should be quick; removing them should be slow. If the autoscaler removes a copy the moment CPU dips, load jumps on the rest and it adds one back: flapping. Hosts wait a cooldown, often several minutes, before scaling down. Each removed copy gets SIGTERM, which is one more reason for the graceful shutdown from the last step.",
    ),
    keyPoints(
      "Scale up fast, scale down slowly.",
      "A cooldown stops copies flapping on and off.",
      "Scaling down sends SIGTERM: shut down gracefully.",
      "A new copy needs time to start before it helps.",
    ),
  ),

  part(
    "cold-start",
    "Cold starts",
    explain(
      "A [[cold-start|cold start]] is the wait while a stopped app starts before it can answer. Free plans often put an idle app to sleep, so the first visitor in the morning waits many seconds. [[serverless|Serverless functions]] start cold after idle time too. Keep startup fast, and if that first wait matters, pay to keep at least one copy always running.",
    ),
    code(
      "bash",
      "Timing the first and second request",
      [
        'curl -o /dev/null -s -w "%{time_total}\\n" \\',
        "  https://notes.example.com/api/health",
        "# 14.2  (asleep: started cold)",
        "# 0.08  (the same request again)",
      ],
      {
        1: "print only how long the request took",
        3: "the host woke the app first",
      },
    ),
    keyPoints(
      "Do little at startup: no big caches built before listen.",
      "Minimum copies of 1 or more: never asleep.",
      "An uptime check every minute doesn't fix it reliably.",
    ),
  ),

  part(
    "database",
    "The database is next",
    explain(
      "Every copy has its own [[db-connection-pool|connection pool]], and `pg` keeps up to 10 connections per pool by default. Six copies can open 60 connections, but a small [[managed-database|managed database]] may allow only 25. Past that, requests fail with connection errors, at your busiest moment. Set each pool's `max` so all copies together stay under the limit.",
    ),
    code(
      "js",
      "db.js with a pool size for many copies",
      [
        "export const pool = new pg.Pool({",
        "  connectionString: process.env.DATABASE_URL,",
        "  max: Number(process.env.DB_POOL_MAX ?? 4),",
        "});",
        "// 6 copies × 4 = 24, under a limit of 25",
      ],
      { 3: "set per environment, from the host" },
    ),
    keyPoints(
      "Max copies × pool max must stay under the database's limit.",
      "Serve the built front end from a CDN, not the API copies.",
      "A slow query needs an index, not more copies.",
    ),
  ),

  part(
    "notes-app",
    "Scaling the Notes App",
    explain(
      "The Notes App is mostly ready to scale out. Logins are JWTs in a cookie, checked with `JWT_SECRET`, so any copy with the same secret can check any user, and notes live in PostgreSQL. Two gaps: `db.js` uses the default pool size, and `server.js` has no SIGTERM handler, so scaling down cuts off requests. It has no autoscaling setup; that lives on whichever host you choose.",
    ),
    inTheNotesApp(
      "One pool per process with the default max of 10. Add a max before running many copies.",
      { fileId: "backend/src/db.js" },
    ),
    inTheNotesApp(
      "The login token goes in a cookie, not in server memory, so every copy can check it.",
      { fileId: "backend/src/controllers/authController.js" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Keeping state in memory",
      wrong: [
        "const sessions = new Map();",
        "// login: sessions.set(id, user)",
      ],
      problem:
        "With three copies, a user logs in on one copy and the next request lands on another, which has never heard of them.",
      right: [
        "// a signed token in a cookie,",
        "// or sessions in the database",
        'res.cookie("token", token, options);',
      ],
      why: "Anything every copy needs must live outside the copies: in the request, the database or a shared cache.",
    }),
    mistake({
      title: "Autoscaling with no maximum",
      language: "json",
      wrong: ['{ "minCopies": 1, "metric": "cpu" }'],
      problem:
        "A bug loops on every request, CPU climbs and the host starts copy after copy. The bill grows and the database runs out of connections.",
      right: ['{ "minCopies": 2, "maxCopies": 6,', '  "metric": "cpu" }'],
      why: "A maximum caps cost and connections; an alert at the maximum tells you something is wrong.",
    }),
    mistake({
      title: "Scaling to fix a slow query",
      language: "sql",
      wrong: [
        "-- notes load slowly: add copies?",
        "SELECT * FROM notes",
        "  WHERE user_id = $1;",
      ],
      problem:
        "Without an index, every copy waits on the same slow scan. More copies send more slow queries and make the database slower still.",
      right: ["CREATE INDEX notes_user_id_idx", "  ON notes (user_id);"],
      why: "Low CPU with slow answers means the wait is elsewhere. Fix the query first; the Notes App already has this index.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "How many copies?",
      task: "Write `desiredCopies(cpus, rule)`. `cpus` is the CPU percentage of each running copy, e.g. `[90, 80]`. `rule` is `{ min, max, target }`. Return `Math.ceil(copies × average CPU ÷ target)`, kept between `min` and `max`.",
      starter: [
        "function desiredCopies(cpus, rule) {",
        "  return cpus.length;",
        "}",
      ],
      tests: [
        ["desiredCopies([90, 90], { min: 2, max: 6, target: 70 })", "3"],
        ["desiredCopies([20, 20, 20], { min: 2, max: 6, target: 70 })", "2"],
        [
          "desiredCopies([100, 100, 100, 100, 100], { min: 2, max: 6, target: 50 })",
          "6",
        ],
        ["desiredCopies([70, 70], { min: 1, max: 6, target: 70 })", "2"],
      ],
      hint: "Sum the CPUs: that's copies × average already. Divide by target, `Math.ceil`, then `Math.min(rule.max, Math.max(rule.min, want))`.",
      solution: [
        "function desiredCopies(cpus, rule) {",
        "  const total = cpus.reduce((a, b) => a + b, 0);",
        "  const want = Math.ceil(total / rule.target);",
        "  return Math.min(",
        "    rule.max,",
        "    Math.max(rule.min, want),",
        "  );",
        "}",
      ],
    }),
    yourTurn({
      title: "A pool size for many copies",
      task: "Write `poolMax(maxCopies, dbLimit, reserved)`. The database allows `dbLimit` connections; keep `reserved` free for you and migrations. Share the rest equally between `maxCopies` copies, rounding down. Return at least 1.",
      starter: [
        "function poolMax(maxCopies, dbLimit, reserved) {",
        "  return 10;",
        "}",
      ],
      tests: [
        ["poolMax(6, 25, 1)", "4"],
        ["poolMax(2, 25, 5)", "10"],
        ["poolMax(10, 10, 2)", "1"],
      ],
      hint: "`Math.floor((dbLimit - reserved) / maxCopies)`, then `Math.max(1, …)`.",
      solution: [
        "function poolMax(maxCopies, dbLimit, reserved) {",
        "  const each = Math.floor(",
        "    (dbLimit - reserved) / maxCopies,",
        "  );",
        "  return Math.max(1, each);",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Scaling cheat sheet", [
      [
        "Measure first",
        "CPU, memory, latency and errors say which limit you hit.",
        "CPU low but slow → the database",
      ],
      [
        "Vertical scaling",
        "A bigger plan for the same copy; has a ceiling.",
        "fly scale memory 1024",
      ],
      [
        "Scaling out",
        "More copies behind the load balancer; app must be stateless.",
        "fly scale count 3",
      ],
      [
        "Autoscaling",
        "Copies follow a metric, between a min and a max.",
        "min 2, max 6, CPU target 70%",
      ],
      [
        "Wanted copies",
        "Current × metric ÷ target, rounded up, then clamped.",
        "ceil(2 × 90 ÷ 70) = 3",
      ],
      [
        "Cooldown",
        "Wait before scaling down, so copies don't flap.",
        "5 minutes below target",
      ],
      [
        "Cold start",
        "The wait while a stopped app starts.",
        "14 s first request on a free plan",
      ],
      [
        "Pool size",
        "Max copies × pool max under the database's limit.",
        "6 × 4 = 24 < 25",
      ],
    ]),
    quickCheck(
      "Saving is slow at peak times. CPU stays at 30% on both copies, but the database graph shows queries taking seconds. What helps?",
      [
        "Autoscale to 10 copies",
        "Find and fix the slow query",
        "A bigger plan for the API",
      ],
      1,
      "The API copies are mostly waiting, so more or bigger copies only send more slow queries. The limit is the database: fix the query, for example with an index, first.",
    ),
  ),
);
