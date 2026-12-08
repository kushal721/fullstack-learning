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

// Tests in CI: why run tests on a clean machine, a workflow with a test
// database, required checks, a merge decision step by step, keeping CI
// fast, a build matrix taken apart, test sharding, when CI goes red, the
// Notes App, mistakes, practice and a recap.
export const testsInCiModule = moduleLesson(
  "tests-in-ci",
  "Tests in CI",
  50,
  [
    "Write a GitHub Actions job that runs the Notes App's API tests against a real PostgreSQL.",
    "Make the test job a required check, so red tests can't be merged.",
    "Use a build matrix to run one job across several versions.",
    "Split a slow suite into shards that run at the same time.",
    "Find out why CI is red, and reproduce it on your own machine.",
  ],

  part(
    "why-ci",
    "Why run tests in CI",
    explain(
      "Tests only help if they run. On your laptop, people forget, skip the slow ones, or have a file that isn't committed yet. In Git you met [[github-actions|GitHub Actions]]: a fresh machine checks out the [[pull-request|pull request]] and runs commands. Run the whole [[test-suite|test suite]] there and every change gets the same checks, from a clean start, before it reaches `main`.",
    ),
    keyPoints(
      "CI runs every test on every pull request, nobody has to remember.",
      "A clean machine catches files you forgot to commit.",
      "Everyone sees the same result beside the pull request.",
      "Your laptop is for fast feedback; CI is the final word.",
    ),
  ),

  part(
    "workflow",
    "A test job with a database",
    explain(
      "The Notes App's API tests need PostgreSQL. A job can start one as a **service**: a container that runs beside the job's steps. Name the database `notes_test` and use the password from the tests' default `DATABASE_URL`, and `notes.test.js` connects without any change. The health check makes the steps wait until the database accepts connections.",
    ),
    code(
      "bash",
      ".github/workflows/test.yml, part 1 (not in the Notes App)",
      [
        "on: pull_request",
        "jobs:",
        "  backend:",
        "    runs-on: ubuntu-latest",
        "    services:",
        "      postgres:",
        "        image: postgres:16",
        "        env:",
        "          POSTGRES_PASSWORD: dev",
        "          POSTGRES_DB: notes_test",
        '        ports: ["5432:5432"]',
        "        options: >-",
        "          --health-cmd pg_isready",
        "          --health-interval 2s",
      ],
      {
        5: "containers that run beside the job",
        10: "created empty when it starts",
        11: "reachable at localhost:5432",
        13: "wait until it accepts connections",
      },
    ),
    code(
      "bash",
      "Part 2: the job's steps",
      [
        "    steps:",
        "      - uses: actions/checkout@v4",
        "      - uses: actions/setup-node@v4",
        "        with:",
        "          node-version: 22",
        "          cache: npm",
        "          cache-dependency-path:",
        "            backend/package-lock.json",
        "      - run: npm ci",
        "        working-directory: backend",
        "      - run: npm test",
        "        working-directory: backend",
      ],
      {
        6: "reuse downloaded packages between runs",
        9: "exactly the lockfile's versions",
        11: "a failing test fails the job",
      },
    ),
  ),

  part(
    "required",
    "Required checks",
    explain(
      "A red check beside a pull request is only a warning: the merge button still works. On a [[protected-branch|protected branch]], make the test job a [[required-check|required check]] and GitHub won't merge until it's green. You pick it by the job's name, here `backend`. A required check that never reported counts as not passed, so the pull request waits.",
    ),
    keyPoints(
      "Settings → Branches (or Rules): require status checks on main.",
      "Pick each job by name; renaming a job means updating the rule.",
      "Missing or still running counts as not passed.",
      "Required checks also protect you from your own quick merge.",
    ),
  ),

  part(
    "step-by-step",
    "A merge decision, step by step",
    explain(
      "Here is GitHub's rule as code. Two jobs are required. The first pull request has only reported `backend` so far; the second has both. Watch what a missing result does.",
    ),
    trace(
      "Can this pull request be merged?",
      [
        'const required = ["backend", "frontend"];',
        "function canMerge(results) {",
        "  for (const name of required) {",
        '    if (results[name] !== "pass") {',
        "      return false;",
        "    }",
        "  }",
        "  return true;",
        "}",
        'const a = canMerge({ backend: "pass" });',
        "const b = canMerge({",
        '  backend: "pass", frontend: "pass",',
        "});",
        "console.log(a, b);",
      ],
      [
        {
          line: 4,
          note: 'First pull request, first required job: backend is "pass", so the loop moves on.',
          vars: [
            ["results", '{ backend: "pass" }'],
            ["name", '"backend"'],
          ],
          stack: ["canMerge"],
        },
        {
          line: 5,
          note: "frontend hasn't reported: results.frontend is undefined, which isn't \"pass\".",
          vars: [
            ["results", '{ backend: "pass" }'],
            ["name", '"frontend"'],
          ],
          stack: ["canMerge"],
        },
        {
          line: 11,
          note: "a is false: the merge button stays blocked while a required job is missing.",
          vars: [
            ["required", '["backend", "frontend"]'],
            ["canMerge", "ƒ canMerge(results)"],
            ["a", "false"],
          ],
        },
        {
          line: 8,
          note: "Second pull request: both required jobs passed, so the loop ends without returning false.",
          vars: [["results", '{ backend: "pass", frontend: "pass" }']],
          stack: ["canMerge"],
        },
        {
          line: 14,
          note: "Only a pull request with every required check green can be merged.",
          vars: [
            ["required", '["backend", "frontend"]'],
            ["canMerge", "ƒ canMerge(results)"],
            ["a", "false"],
            ["b", "true"],
          ],
          output: "false true",
        },
      ],
    ),
  ),

  part(
    "fast",
    "Keeping CI fast",
    explain(
      "If CI takes 30 minutes, people stop waiting for it. Cache installed packages. Run fast checks first, and slow ones only if they pass, with `needs:`. Jobs without `needs:` run at the same time, so split the frontend and backend into two jobs. This site's own CI does this: lint, typecheck and unit tests first, then the slow browser check.",
    ),
    code(
      "bash",
      "Slow jobs wait for fast ones",
      [
        "jobs:",
        "  unit:",
        "    runs-on: ubuntu-latest",
        "    steps: [ ... ]",
        "  browser:",
        "    needs: unit",
        "    runs-on: ubuntu-latest",
        "    steps: [ ... ]",
      ],
      {
        2: "lint and unit tests: about a minute",
        6: "starts only if unit passed",
      },
    ),
    reference("Where the minutes go", [
      ["npm ci", "Downloading packages.", "cache: npm"],
      ["Browser install", "Hundreds of MB for Playwright.", "actions/cache"],
      ["One long job", "Steps run one after another.", "split into jobs"],
      ["Slow suite", "Too many tests for one machine.", "shards"],
    ]),
  ),

  part(
    "matrix",
    "A build matrix",
    explain(
      "Sometimes one job must run in several setups: the Node version you have now and the next one, or Chromium and Firefox. A [[build-matrix|build matrix]] lists the values, and GitHub starts one copy of the job per combination, each with its own green or red check. Most apps need only the version they deploy on; a matrix earns its cost when you're about to upgrade.",
    ),
    anatomy(
      "A matrix taken apart",
      ["strategy:", "  fail-fast: false", "  matrix:", "    node: [22, 24]"],
      [
        [
          "strategy:",
          "how to copy",
          "Settings for running this job more than once.",
        ],
        [
          "fail-fast: false",
          "finish them all",
          "Without it, one red copy cancels the others, and you lose their results.",
        ],
        [
          "matrix:",
          "the values",
          "Each key is a setting; GitHub tries every combination.",
        ],
        [
          "node: [22, 24]",
          "two copies",
          "Two jobs. In the steps, ${{ matrix.node }} is 22 in one and 24 in the other.",
        ],
      ],
    ),
    code(
      "bash",
      "Using the value in a step",
      [
        "      - uses: actions/setup-node@v4",
        "        with:",
        "          node-version: ${{ matrix.node }}",
      ],
      { 3: "22 in one copy, 24 in the other" },
    ),
    quickCheck(
      "A matrix has `node: [22, 24]` and `os: [ubuntu-latest, windows-latest]`. How many jobs run?",
      ["2", "4", "6"],
      1,
      "GitHub runs every combination: 2 Node versions × 2 operating systems = 4 jobs, each with its own check.",
    ),
  ),

  part(
    "sharding",
    "Test sharding",
    explain(
      "When one suite takes too long, [[test-sharding|test sharding]] splits it across machines. Each machine runs one slice, say `--shard=2/3`, and all three run at the same time. Sharding uses a matrix: the values are the shard numbers. This site's browser check runs in 3 shards. Each shard still installs and starts up, so it only pays off for slow suites.",
    ),
    code(
      "bash",
      "Three shards with a matrix",
      [
        "  e2e:",
        "    strategy:",
        "      fail-fast: false",
        "      matrix:",
        "        shard: [1, 2, 3]",
        "    steps:",
        "      - run: >-",
        "          npx playwright test",
        "          --shard=${{ matrix.shard }}/3",
      ],
      {
        5: "three copies of this job",
        9: "this copy's third of the tests",
      },
    ),
    keyPoints(
      "Vitest takes --shard=1/3 too.",
      "All shards must pass for the suite to pass.",
      "Shards need isolated tests: each runs a different set.",
      "9 minutes in 3 shards is about 3, plus setup each.",
    ),
  ),

  part(
    "red",
    "When CI goes red",
    explain(
      "Open the failed job and scroll to the first error, not the last line: later failures often follow from the first. Then run the same command locally, with the same `npm ci`. If it passes for you, the difference is the machine: a missing environment variable, a file you didn't commit, or a test that depends on time or order. For browser tests, upload screenshots when a job fails.",
    ),
    code(
      "bash",
      "Keep the evidence when a job fails",
      [
        "      - uses: actions/upload-artifact@v4",
        "        if: failure()",
        "        with:",
        "          name: playwright-report",
        "          path: playwright-report/",
      ],
      {
        2: "only when an earlier step failed",
        5: "download it from the run's summary page",
      },
    ),
    keyPoints(
      "Read the first error first.",
      "Reproduce with the same command: npm ci, then npm test.",
      "Passes locally? Look for what differs: env, files, time, order.",
    ),
  ),

  part(
    "notes-app",
    "The Notes App and CI",
    explain(
      "The Notes App has no CI workflow of its own. The job above is what it would need: its backend tests already default to `postgres://postgres:dev@localhost:5432/notes_test` and a test `JWT_SECRET`, and load `schema.sql` themselves in `beforeAll`. A second job would run the frontend's tests, which need no database, with `working-directory: frontend`.",
    ),
    inTheNotesApp(
      "The `DATABASE_URL` default at the top matches the service in the workflow, so CI needs no extra settings.",
      { fileId: "backend/src/routes/notes.test.js" },
    ),
    inTheNotesApp(
      'The frontend\'s `"test": "vitest run"` is the command its CI job would run.',
      { fileId: "frontend/package.json" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Tests run, but aren't required",
      language: "bash",
      wrong: ["# CI shows a red ✗, merge still allowed"],
      problem:
        "Someone merges in a hurry, or doesn't scroll down to the checks, and the failing change lands on main.",
      right: ["# Branch rule on main: require `backend`"],
      why: "A required check blocks the merge button until the tests pass, for everyone.",
    }),
    mistake({
      title: "Letting a failing test pass the job",
      language: "bash",
      wrong: ["      - run: npm test", "        continue-on-error: true"],
      problem:
        "The step fails but the job shows green, so the required check passes with red tests inside it.",
      right: ["      - run: npm test"],
      why: "A test that fails must fail the job. If a test is flaky, fix or quarantine it instead.",
    }),
    mistake({
      title: "No health check on the database",
      language: "bash",
      wrong: ["      postgres:", "        image: postgres:16"],
      problem:
        "The tests sometimes start before PostgreSQL accepts connections, and fail with ECONNREFUSED only now and then.",
      right: [
        "      postgres:",
        "        image: postgres:16",
        "        options: >-",
        "          --health-cmd pg_isready",
      ],
      why: "With a health check, GitHub waits for the service to be ready before running the steps.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Can it merge?",
      task: 'Write `canMerge(results, required)`. `results` maps job names to `"pass"`, `"fail"` or `"pending"`; `required` is an array of job names. Return `true` only if every required job is `"pass"`. Jobs that aren\'t required never block, and a required job missing from `results` does.',
      starter: [
        "function canMerge(results, required) {",
        '  return !Object.values(results).includes("fail");',
        "}",
      ],
      tests: [
        ['canMerge({ backend: "pass", lint: "fail" }, ["backend"])', "true"],
        ['canMerge({ backend: "pending" }, ["backend"])', "false"],
        ['canMerge({ backend: "pass" }, ["backend", "frontend"])', "false"],
        [
          'canMerge({ backend: "pass", frontend: "pass" }, ["backend", "frontend"])',
          "true",
        ],
      ],
      hint: 'Use `required.every((name) => results[name] === "pass")`.',
      solution: [
        "function canMerge(results, required) {",
        "  return required.every(",
        '    (name) => results[name] === "pass",',
        "  );",
        "}",
      ],
    }),
    yourTurn({
      title: "A shard splitter",
      task: "Write `shard(tests, index, total)`. Split `tests` into `total` slices of `Math.ceil(tests.length / total)` tests each, in order, and return slice number `index` (counting from 1). Together, all shards must hold every test exactly once.",
      starter: [
        "function shard(tests, index, total) {",
        "  return tests;",
        "}",
      ],
      tests: [
        ['shard(["a", "b", "c", "d", "e"], 1, 2)', '["a", "b", "c"]'],
        ['shard(["a", "b", "c", "d", "e"], 2, 2)', '["d", "e"]'],
        [
          '[1, 2, 3].flatMap((i) => shard(["a", "b", "c", "d", "e", "f", "g"], i, 3))',
          '["a", "b", "c", "d", "e", "f", "g"]',
        ],
        ['shard(["a"], 2, 2)', "[]"],
      ],
      hint: "With `size = Math.ceil(tests.length / total)`, shard `index` starts at `(index - 1) * size` and stops before `index * size`. `slice` handles the end.",
      solution: [
        "function shard(tests, index, total) {",
        "  const size = Math.ceil(tests.length / total);",
        "  return tests.slice(",
        "    (index - 1) * size,",
        "    index * size,",
        "  );",
        "}",
      ],
    }),
    yourTurn({
      title: "Expand a matrix",
      task: "Write `expandMatrix(matrix)`. Each key of `matrix` holds an array of values. Return one object per combination, like GitHub does: the first key changes slowest. `{ node: [22, 24] }` gives `[{ node: 22 }, { node: 24 }]`.",
      starter: ["function expandMatrix(matrix) {", "  return [matrix];", "}"],
      tests: [
        ["expandMatrix({ node: [22, 24] })", "[{ node: 22 }, { node: 24 }]"],
        [
          'expandMatrix({ node: [22, 24], os: ["linux", "windows"] })',
          '[{ node: 22, os: "linux" }, { node: 22, os: "windows" }, { node: 24, os: "linux" }, { node: 24, os: "windows" }]',
        ],
        ["expandMatrix({ shard: [1, 2, 3] }).length", "3"],
      ],
      hint: "Start with `[{}]`. For each key, replace the list with every old combination copied once per value: `flatMap` and `{ ...combo, [key]: value }`.",
      solution: [
        "function expandMatrix(matrix) {",
        "  let combos = [{}];",
        "  for (const [key, values] of Object.entries(matrix)) {",
        "    combos = combos.flatMap((combo) =>",
        "      values.map((value) => ({ ...combo, [key]: value })),",
        "    );",
        "  }",
        "  return combos;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Tests in CI cheat sheet", [
      [
        "Test job",
        "Install exactly, then run the tests.",
        "- run: npm ci\n- run: npm test",
      ],
      [
        "Service",
        "A database container beside the job.",
        "services: postgres: image: postgres:16",
      ],
      [
        "Health check",
        "Wait until the service is ready.",
        "--health-cmd pg_isready",
      ],
      [
        "Required check",
        "Must be green before merging to main.",
        "Branch rule: require backend",
      ],
      ["needs:", "Run a job only after another passed.", "needs: unit"],
      [
        "Build matrix",
        "One job per combination of values.",
        "matrix: { node: [22, 24] }",
      ],
      [
        "fail-fast: false",
        "Let every copy finish, even if one fails.",
        "strategy: { fail-fast: false }",
      ],
      [
        "Test sharding",
        "One slice of the suite per machine.",
        "--shard=${{ matrix.shard }}/3",
      ],
      [
        "Artifacts on failure",
        "Keep reports and screenshots.",
        "if: failure()",
      ],
    ]),
    quickCheck(
      "A pull request's tests fail in CI, but the merge button still works. What's missing?",
      [
        "A build matrix",
        "The test job as a required check on main",
        "More shards",
      ],
      1,
      "Without a branch rule that requires the test job, a red check is only a warning. Required checks block the merge until they pass.",
    ),
  ),
);
