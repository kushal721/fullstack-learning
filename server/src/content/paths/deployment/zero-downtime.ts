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

// Zero-downtime deploys: where downtime comes from, rolling deploys, a
// rolling deploy step by step, blue-green deploys, a readiness check taken
// apart, leaving gracefully, old and new code on one database, expand and
// contract, the Notes App, mistakes, practice and a recap.
export const zeroDowntimeModule = moduleLesson(
  "zero-downtime",
  "Zero-downtime deploys",
  50,
  [
    "Explain why stopping the old copy before the new one is ready causes downtime.",
    "Follow a rolling deploy and a blue-green deploy, and compare what each costs.",
    "Add a readiness check so traffic waits until a new copy can really serve.",
    "Let old copies finish their requests on SIGTERM before they stop.",
    "Change the database with expand and contract so old and new code both work.",
  ],

  part(
    "the-gap",
    "Where downtime comes from",
    explain(
      "The simplest deploy stops the old container and starts the new one. In between, nothing answers: a few seconds while Node starts and connects to the database, longer if it fails. Anyone saving a note right then gets an error. Deploy ten times a day and that adds up. The fix is to never have zero copies ready to serve.",
    ),
    diagram([
      ["Stop v1", "requests fail"],
      ["Start v2", "still failing"],
      ["v2 ready", "back up"],
    ]),
    keyPoints(
      "Start the new copy before stopping the old one.",
      "Send traffic only to copies that are ready.",
      "Let old copies finish what they started.",
      "Keep the database working for both versions.",
    ),
  ),

  part(
    "rolling",
    "Rolling deploys",
    explain(
      "A [[rolling-deploy|rolling deploy]] replaces copies one at a time. Start a v2 copy, wait until it's ready, let the [[load-balancer|load balancer]] send it traffic, then stop one v1 copy. Repeat until every copy is v2. Most hosts do this for you when you run more than one copy, and many do it even with one: start the new copy, switch, stop the old.",
    ),
    keyPoints(
      "Some copies always serve, so there is no gap.",
      "Little extra cost: one spare copy at a time.",
      "For a while, v1 and v2 serve users side by side.",
    ),
  ),

  part(
    "rolling-trace",
    "A rolling deploy, step by step",
    explain(
      "Three copies run v1. Watch each copy change to v2 in turn, and look at what serves users at each moment.",
    ),
    trace(
      "Three copies, one at a time",
      [
        'const copies = ["v1", "v1", "v1"];',
        "for (let i = 0; i < copies.length; i++) {",
        '  copies[i] = "v2";',
        '  console.log(copies.join(" "));',
        "}",
      ],
      [
        {
          line: 1,
          note: "Three copies of v1 behind the load balancer.",
          vars: [["copies", '["v1", "v1", "v1"]']],
        },
        {
          line: 3,
          note: "Copy 0 is replaced: a v2 copy started, passed its readiness check, and only then the old one stopped.",
          vars: [
            ["copies", '["v2", "v1", "v1"]'],
            ["i", "0"],
          ],
        },
        {
          line: 4,
          note: "v1 and v2 now serve users at the same time, from the same database.",
          vars: [
            ["copies", '["v2", "v1", "v1"]'],
            ["i", "0"],
          ],
          output: "v2 v1 v1",
        },
        {
          line: 4,
          note: "Copy 1 is replaced the same way. Still three copies serving.",
          vars: [
            ["copies", '["v2", "v2", "v1"]'],
            ["i", "1"],
          ],
          output: "v2 v2 v1",
        },
        {
          line: 4,
          note: "The last copy. At no point were fewer than three copies ready.",
          vars: [
            ["copies", '["v2", "v2", "v2"]'],
            ["i", "2"],
          ],
          output: "v2 v2 v2",
        },
        {
          line: 5,
          note: "Done: every copy runs v2. If v2 had failed its check, the deploy would stop with v1 still serving.",
          vars: [["copies", '["v2", "v2", "v2"]']],
        },
      ],
    ),
  ),

  part(
    "blue-green",
    "Blue-green deployments",
    explain(
      "A [[blue-green-deployment|blue-green deployment]] starts a full second set of copies. Blue (v1) serves everyone while green (v2) starts and is checked, even by hand. Then the load balancer switches all traffic at once. Rolling back is switching back, in seconds, because blue is still running. The cost: double the copies during the change.",
    ),
    diagram([
      ["Users", "notes.example.com"],
      ["Load balancer", "points at one set"],
      ["Blue: v1", "or green: v2"],
    ]),
    reference("Rolling or blue-green?", [
      [
        "Rolling",
        "One copy at a time; v1 and v2 mixed for a while.",
        "cheap, the usual default",
      ],
      [
        "Blue-green",
        "All at once; old set kept ready to switch back.",
        "double cost, instant rollback",
      ],
    ]),
    quickCheck(
      "During a blue-green deploy, green is live and errors start. Blue is still running. What's the rollback?",
      [
        "Redeploy v1 from the registry",
        "Switch traffic back to blue",
        "Restart green",
      ],
      1,
      "That's the point of keeping blue running: switching the load balancer back takes seconds, with no build and no start-up. Only after green has proven itself do you stop blue.",
    ),
  ),

  part(
    "readiness",
    "Ready, not just alive",
    explain(
      "A new copy that answers `/api/health` may still be starting: the database isn't connected yet, so its first requests fail. A [[readiness-check|readiness check]] answers 200 only when the copy can really serve. The host sends traffic only after it passes. It also turns 503 again while the copy shuts down, so new requests go elsewhere.",
    ),
    anatomy(
      "A readiness endpoint",
      [
        "let ready = false;",
        'app.get("/api/ready", (_, res) =>',
        "  res.sendStatus(ready ? 200 : 503),",
        ");",
      ],
      [
        [
          "let ready = false",
          "starts not ready",
          "Set to true only once startup has finished.",
        ],
        [
          '"/api/ready"',
          "for the host",
          "Set this path as the host's health or readiness check.",
        ],
        [
          "200",
          "send traffic",
          "The copy is connected and can serve requests.",
        ],
        [
          "503",
          "not yet",
          "Starting up or shutting down: the host sends requests elsewhere.",
        ],
      ],
    ),
  ),

  part(
    "shutdown",
    "Leaving gracefully",
    explain(
      "At the end of every deploy, the host sends the old copy SIGTERM. If the process just dies, requests in the middle of saving a note fail. You met [[graceful-shutdown|graceful shutdown]] in Backend. Put it together with readiness: become ready only after the database answers, and on SIGTERM stop being ready, finish what's in flight, then exit.",
    ),
    code(
      "js",
      "server.js, ready and graceful (not in the Notes App)",
      [
        'await pool.query("SELECT 1");',
        "const server = app.listen(port);",
        "ready = true;",
        "",
        'process.on("SIGTERM", () => {',
        "  ready = false;",
        "  server.close(async () => {",
        "    await pool.end();",
        "    process.exit(0);",
        "  });",
        "});",
      ],
      {
        1: "fails fast if the database is unreachable",
        3: "only now does /api/ready answer 200",
        6: "new requests go to other copies",
        7: "stop accepting; wait for open requests",
      },
    ),
    keyPoints(
      "Ready after the database answers, not before.",
      "On SIGTERM: not ready, finish requests, close the pool.",
      "Hosts wait some seconds, then force the exit.",
    ),
  ),

  part(
    "one-database",
    "Old and new code, one database",
    explain(
      "In a rolling deploy, v1 and v2 run side by side against the same database. In a rollback, v1 runs against whatever v2 changed. So every database change must work with both versions. Renaming `content` to `body` in one step breaks v1 the moment the migration runs. The safe way is [[expand-contract-migration|expand and contract]]: add first, switch, remove later.",
    ),
    keyPoints(
      "Expand: add the new thing; the old still works.",
      "Switch the code over, in its own release.",
      "Contract: remove the old thing once nothing uses it.",
    ),
  ),

  part(
    "expand-contract",
    "Renaming a column, safely",
    explain(
      "Here is renaming `notes.content` to `body`, spread over several releases. After each step, both the code before it and the code after it work, so every step can deploy without downtime and roll back on its own.",
    ),
    code(
      "sql",
      "Expand, switch, contract",
      [
        "-- 1. expand: add the new column",
        "ALTER TABLE notes ADD COLUMN body TEXT;",
        "-- release A writes content AND body",
        "",
        "-- 2. copy the old rows across",
        "UPDATE notes SET body = content",
        "  WHERE body IS NULL;",
        "-- release B reads and writes only body",
        "",
        "-- 3. contract, days later",
        "ALTER TABLE notes DROP COLUMN content;",
      ],
      {
        2: "nullable, so v1's inserts still work",
        3: "new rows get both while v1 may still run",
        8: "nothing reads content any more",
        11: "only now; can't be undone, so wait",
      },
    ),
    quickCheck(
      "Release B reads only `body`. It has run for a week. Is it now safe to drop `content`?",
      [
        "No: never drop columns",
        "Yes, if no running or rollback release uses it",
        "Only with blue-green deploys",
      ],
      1,
      "Contract is the last step, once no code you might run reads or writes the column. If you might still roll back to release A, which writes content, wait.",
    ),
  ),

  part(
    "notes-app",
    "Zero downtime and the Notes App",
    explain(
      "The Notes App isn't ready for zero-downtime deploys yet. `server.js` doesn't handle SIGTERM, so a deploy cuts off requests in flight. Its `/api/health` says ok before checking the database. And with no migrations tool, schema changes are SQL you run by hand, which makes expand and contract a checklist you follow, not something a tool does for you.",
    ),
    inTheNotesApp(
      "Starts listening at once and has no SIGTERM handler. Add the ready flag and graceful shutdown shown above.",
      { fileId: "backend/src/server.js" },
    ),
    inTheNotesApp(
      "`notes.content` is NOT NULL DEFAULT ''. Any change to it should go through expand and contract.",
      { fileId: "database/schema.sql" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Ready before the database is",
      wrong: [
        "const server = app.listen(port);",
        "ready = true;",
        "// database still connecting",
      ],
      problem:
        "The host sends traffic straight away, and the first requests fail with connection errors on every deploy.",
      right: [
        'await pool.query("SELECT 1");',
        "const server = app.listen(port);",
        "ready = true;",
      ],
      why: "Become ready only after the things a request needs are ready.",
    }),
    mistake({
      title: "Exiting at once on SIGTERM",
      wrong: ['process.on("SIGTERM", () => {', "  process.exit(0);", "});"],
      problem:
        "Every deploy cuts off the requests the old copy was handling. Notes being saved at that moment are lost.",
      right: [
        'process.on("SIGTERM", () => {',
        "  ready = false;",
        "  server.close(() => process.exit(0));",
        "});",
      ],
      why: "server.close stops new connections and waits for open requests to finish before exiting.",
    }),
    mistake({
      title: "Renaming a column in one step",
      language: "sql",
      wrong: ["ALTER TABLE notes", "  RENAME COLUMN content TO body;"],
      problem:
        "The v1 copies still running query content and fail until the rolling deploy finishes. A rollback fails too.",
      right: [
        "ALTER TABLE notes ADD COLUMN body TEXT;",
        "-- switch the code, then later:",
        "-- ALTER TABLE notes DROP COLUMN content;",
      ],
      why: "Expand and contract keeps the database working for every version that might run.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "A rolling deploy simulator",
      task: 'Write `rollingDeploy(copies, version)`. `copies` is a list of versions like `["v1", "v1"]`. Replace them one at a time, from the first, and return a list of snapshots: after each replacement, the copies joined with spaces. Don\'t change the array you were given.',
      starter: [
        "function rollingDeploy(copies, version) {",
        '  return [copies.join(" ")];',
        "}",
      ],
      tests: [
        ['rollingDeploy(["v1", "v1"], "v2")', '["v2 v1", "v2 v2"]'],
        [
          'rollingDeploy(["v1", "v1", "v1"], "v2")',
          '["v2 v1 v1", "v2 v2 v1", "v2 v2 v2"]',
        ],
        [
          '(() => { const c = ["v1"]; rollingDeploy(c, "v2"); return c; })()',
          '["v1"]',
        ],
      ],
      hint: 'Copy the array with `[...copies]`, loop over its indexes, set each one to `version` and push `current.join(" ")` after each change.',
      solution: [
        "function rollingDeploy(copies, version) {",
        "  const current = [...copies];",
        "  const snapshots = [];",
        "  for (let i = 0; i < current.length; i++) {",
        "    current[i] = version;",
        '    snapshots.push(current.join(" "));',
        "  }",
        "  return snapshots;",
        "}",
      ],
    }),
    yourTurn({
      title: "Safe to contract?",
      task: 'Write `canDrop(column, releases)`. Each release looks like `{ tag: "B", uses: ["title", "body"] }`: the columns its code reads or writes. `releases` are the ones running now or that you might roll back to. Return `true` only if none of them uses `column`.',
      starter: ["function canDrop(column, releases) {", "  return true;", "}"],
      tests: [
        ['canDrop("content", [{ tag: "B", uses: ["title", "body"] }])', "true"],
        [
          'canDrop("content", [{ tag: "A", uses: ["content", "body"] }, { tag: "B", uses: ["body"] }])',
          "false",
        ],
        ['canDrop("content", [])', "true"],
      ],
      hint: "Use `releases.some(...)` with `uses.includes(column)`, and return the opposite.",
      solution: [
        "function canDrop(column, releases) {",
        "  return !releases.some((release) =>",
        "    release.uses.includes(column),",
        "  );",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Zero-downtime cheat sheet", [
      [
        "The gap",
        "Stop then start means a moment with nothing serving.",
        "stop v1 … start v2",
      ],
      [
        "Rolling deploy",
        "Replace copies one at a time; v1 and v2 mixed for a while.",
        "v2 v1 v1 → v2 v2 v1 → v2 v2 v2",
      ],
      [
        "Blue-green",
        "Start a full new set, switch all traffic, keep the old set.",
        "switch back = rollback",
      ],
      [
        "Readiness check",
        "200 only when the copy can serve; 503 starting or stopping.",
        "res.sendStatus(ready ? 200 : 503)",
      ],
      [
        "Graceful shutdown",
        "On SIGTERM: not ready, finish requests, close the pool.",
        "server.close(() => process.exit(0))",
      ],
      [
        "Expand",
        "Add the new column; old code ignores it.",
        "ADD COLUMN body TEXT",
      ],
      [
        "Switch",
        "A release moves reads and writes to the new column.",
        "UPDATE notes SET body = content …",
      ],
      [
        "Contract",
        "Remove the old column once no release uses it.",
        "DROP COLUMN content",
      ],
    ]),
    quickCheck(
      "A rolling deploy is halfway: two copies run v2, one runs v1. Which statement must be true for users not to see errors?",
      [
        "v2 must not change the database",
        "The database must work for both v1 and v2",
        "v1 must be stopped first",
      ],
      1,
      "Both versions serve requests against one database at the same time. v2 may change the database, but only in ways v1 still works with: the expand step of expand and contract.",
    ),
  ),
);
