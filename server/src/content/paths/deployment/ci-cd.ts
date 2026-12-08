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

// CI/CD: from merge to live, CI as you know it, build once and deploy that,
// a deploy job taken apart, building and pushing the image, deploy hooks,
// a pipeline step by step, preview deployments, secrets and approvals, the
// Notes App, mistakes, practice and a recap.
export const ciCdModule = moduleLesson(
  "ci-cd",
  "CI/CD: from merge to live",
  45,
  [
    "Describe the road from pull request to live site, and which part is CI and which is CD.",
    "Build one artifact per commit and deploy that same artifact everywhere.",
    "Write a deploy job that runs only on main and only after the tests pass.",
    "Trigger a host's deploy with a deploy hook kept in the repository's secrets.",
    "Use preview deployments to try a pull request before it's merged.",
  ],

  part(
    "road",
    "From merge to live",
    explain(
      "Deploying by hand means remembering every step, every time. [[ci-cd|CI/CD]] writes them down once. **CI** (continuous integration) checks each pull request on a clean machine. **CD** (continuous deployment) takes each merge to `main`, builds it and ships it, then a [[smoke-test|smoke test]] confirms it works. Nobody deploys from their laptop.",
    ),
    diagram([
      ["Pull request", "CI checks"],
      ["Merge", "to main"],
      ["Build", "one image"],
      ["Deploy", "host pulls it"],
      ["Smoke test", "/api/health"],
    ]),
    keyPoints(
      "CI: is this change safe to merge?",
      "CD: ship what was merged, the same way every time.",
      "A red step stops the line; nothing after it runs.",
      "Continuous delivery: same, but a person presses deploy.",
    ),
  ),

  part(
    "ci",
    "CI: you've met it",
    explain(
      "In Testing you ran the Notes App's tests in GitHub Actions and made the job a required check. That is the CI half. A real CI usually does more than tests: this site's `ci.yml` checks formatting, lint, types and content, runs the tests, builds the app, then builds the Docker image without pushing it, just to prove it still builds.",
    ),
    code(
      "bash",
      "The steps of this site's main CI job",
      [
        "      - run: npm ci",
        "      - run: npm audit --audit-level=high",
        "      - run: npm run lint",
        "      - run: npm run typecheck",
        "      - run: npm test",
        "      - run: npm run build",
      ],
      {
        2: "known vulnerable packages fail CI",
        5: "the tests from the Testing topic",
        6: "a build that breaks is caught before merge",
      },
    ),
  ),

  part(
    "artifact",
    "Build once, deploy that",
    explain(
      "The thing a pipeline builds and ships is the [[build-artifact|build artifact]]: for the API a Docker image, for a static frontend the `dist` folder. Build it once per commit, tag it with the commit, and deploy that exact artifact to [[staging-environment|staging]], then production. Rebuilding for each place could pick up a newer package and ship something nobody tested.",
    ),
    keyPoints(
      "One commit, one artifact, one tag: sha-3f9a1c2.",
      "Staging and production run the same bytes.",
      "Settings differ per place; the artifact doesn't.",
      "Old artifacts stay in the registry for going back.",
    ),
  ),

  part(
    "deploy-job",
    "A deploy job taken apart",
    explain(
      "The deploy is one more job in the workflow that runs the tests. It must wait for them, and it must not run for pull requests, only for pushes to `main`. Two lines do that.",
    ),
    anatomy(
      "When the deploy job runs",
      [
        "  deploy:",
        "    needs: [backend, frontend]",
        "    if: github.ref == 'refs/heads/main'",
        "    runs-on: ubuntu-latest",
      ],
      [
        ["deploy:", "the job", "A third job beside the two test jobs."],
        [
          "needs: [backend, frontend]",
          "wait for tests",
          "Starts only after both test jobs passed. If one fails, deploy is skipped.",
        ],
        [
          "if: github.ref == 'refs/heads/main'",
          "only main",
          "On a pull request the ref is the PR's, so the job is skipped. After a merge, it runs.",
        ],
        [
          "runs-on: ubuntu-latest",
          "a fresh machine",
          "Like every job: nothing left from the test jobs.",
        ],
      ],
    ),
    code(
      "bash",
      "The workflow's trigger",
      ["on:", "  pull_request:", "  push:", "    branches: [main]"],
      {
        2: "CI for every pull request",
        4: "CI and then CD for every merge",
      },
    ),
  ),

  part(
    "push",
    "Build and push the image",
    explain(
      "The deploy job's first steps build the artifact and put it in a [[container-registry|registry]] where the host can pull it. GitHub gives each run a token that can push to ghcr.io once the job has `permissions: packages: write`, and `GITHUB_SHA` is the commit being built, so the tag comes for free.",
    ),
    code(
      "bash",
      "Steps 1 and 2 of the deploy job",
      [
        "    steps:",
        "      - uses: actions/checkout@v4",
        "      - run: >-",
        "          echo ${{ secrets.GITHUB_TOKEN }}",
        "          | docker login ghcr.io",
        "          -u ${{ github.actor }}",
        "          --password-stdin",
        "      - run: |",
        "          IMAGE=ghcr.io/$GITHUB_REPOSITORY/api",
        "          TAG=$IMAGE:sha-${GITHUB_SHA::7}",
        "          docker build -t $TAG ./backend",
        "          docker push $TAG",
      ],
      {
        4: "a token GitHub makes for this run",
        9: "your-name/your-repo/api",
        10: "the first 7 characters of the commit",
        12: "now the host can pull it",
      },
    ),
  ),

  part(
    "hook",
    "Deploy hooks",
    explain(
      "Now the host must run the new image. Many hosts give you a [[deploy-hook|deploy hook]]: a secret URL that starts a deploy when something sends a request to it. Make it the last step, so it's only reached when everything before it passed. Keep the URL in the repository's secrets, never in the workflow file: anyone who has it can trigger deploys.",
    ),
    code(
      "bash",
      "Step 3: tell the host",
      [
        "      - name: Deploy",
        '        run: curl -fsS -X POST "$HOOK"',
        "        env:",
        "          HOOK: ${{ secrets.DEPLOY_HOOK }}",
      ],
      {
        2: "-f makes curl fail on an error status",
        4: "Settings → Secrets and variables → Actions",
      },
    ),
    keyPoints(
      "Secrets are hidden in logs and not given to forks' pull requests.",
      "Without -f, a 404 from the host would still look green.",
      "This site's release.yml passes the exact sha- image to Render's hook.",
      "It then polls /api/health until the new commit is live.",
    ),
  ),

  part(
    "pipeline-trace",
    "A pipeline, step by step",
    explain(
      "A pipeline runs its stages in order and stops at the first one that fails. Here the build breaks, so deploy never runs and production keeps the last good version.",
    ),
    trace(
      "Stopping at the first red stage",
      [
        "const stages = [",
        '  { name: "test", ok: true },',
        '  { name: "build", ok: false },',
        '  { name: "deploy", ok: true },',
        "];",
        "function run(stages) {",
        "  const done = [];",
        "  for (const s of stages) {",
        "    if (!s.ok) return { done, stop: s.name };",
        "    done.push(s.name);",
        "  }",
        "  return { done, stop: null };",
        "}",
        "const result = run(stages);",
        "console.log(result.stop, result.done.join());",
      ],
      [
        {
          line: 14,
          note: "Three stages: test passes, build fails, deploy would pass.",
          vars: [
            [
              "stages",
              '[{ name: "test", ok: true }, { name: "build", ok: false }, { name: "deploy", ok: true }]',
            ],
            ["run", "ƒ run(stages)"],
          ],
        },
        {
          line: 10,
          note: "test is ok, so it's recorded as done and the loop moves on.",
          vars: [
            [
              "stages",
              '[{ name: "test", ok: true }, { name: "build", ok: false }, { name: "deploy", ok: true }]',
            ],
            ["done", "[]"],
            ["s", '{ name: "test", ok: true }'],
          ],
          stack: ["run"],
        },
        {
          line: 9,
          note: "build failed: return at once. The loop never reaches deploy.",
          vars: [
            [
              "stages",
              '[{ name: "test", ok: true }, { name: "build", ok: false }, { name: "deploy", ok: true }]',
            ],
            ["done", '["test"]'],
            ["s", '{ name: "build", ok: false }'],
          ],
          stack: ["run"],
        },
        {
          line: 15,
          note: "The pipeline stopped at build. Users still get the previous release.",
          vars: [
            [
              "stages",
              '[{ name: "test", ok: true }, { name: "build", ok: false }, { name: "deploy", ok: true }]',
            ],
            ["run", "ƒ run(stages)"],
            ["result", '{ done: ["test"], stop: "build" }'],
          ],
          output: "build test",
        },
      ],
    ),
  ),

  part(
    "previews",
    "Preview deployments",
    explain(
      "Reading a diff doesn't show how a change feels. A [[preview-deployment|preview deployment]] runs one pull request's code at its own URL, so you and reviewers can click through it before merging. Many hosts create one for each pull request and delete it when it closes. Give previews their own database with test data: never point them at production's.",
    ),
    keyPoints(
      "One pull request, one temporary URL.",
      "Built from the pull request's commit, not from main.",
      "Its own database and secrets, never production's.",
      "Staging tests a release; a preview tests one change.",
    ),
    quickCheck(
      "A preview deployment for a pull request is wired to production's `DATABASE_URL`. What's the risk?",
      [
        "Nothing: previews are read-only",
        "Unreviewed code can change or delete real users' notes",
        "The preview will be slower",
      ],
      1,
      "A preview runs code that hasn't been reviewed or merged. If it can reach the real database, a bug in it changes real data. Previews get their own database.",
    ),
  ),

  part(
    "environments",
    "Approvals and environments",
    explain(
      "Fully automatic deploys suit most small apps. If you want a person to say yes first, give the job a GitHub **environment**. In the repository's settings, the `production` environment can require a reviewer, and it can hold its own secrets, so only jobs that name it get the production deploy hook.",
    ),
    code(
      "bash",
      "A deploy job that waits for approval",
      [
        "  deploy:",
        "    needs: [backend, frontend]",
        "    environment:",
        "      name: production",
        "      url: https://notes.example.com",
      ],
      {
        3: "pauses here if the environment needs a reviewer",
        5: "shown as a link on the run's page",
      },
    ),
  ),

  part(
    "notes-app",
    "The Notes App's pipeline",
    explain(
      "The Notes App has no CI/CD workflow yet. Its pipeline would be the two test jobs from Testing, plus the deploy job here building `backend/Dockerfile`. Two choices are still open: it has no migrations tool, so `schema.sql` is run once by hand, not by the pipeline; and nothing serves the built frontend in production yet, so you pick a static host or let the API serve `dist`.",
    ),
    inTheNotesApp("The image the deploy job would build and push.", {
      fileId: "backend/Dockerfile",
    }),
    inTheNotesApp(
      '`"build": "vite build"` makes the frontend\'s artifact: the `dist` folder.',
      { fileId: "frontend/package.json" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Deploying from every branch",
      language: "bash",
      wrong: ["  deploy:", "    runs-on: ubuntu-latest"],
      problem:
        "The job runs for every pull request too, at the same time as the tests, so unreviewed or failing code goes live.",
      right: [
        "  deploy:",
        "    needs: [backend, frontend]",
        "    if: github.ref == 'refs/heads/main'",
      ],
      why: "needs waits for green tests; the if keeps pull requests out.",
    }),
    mistake({
      title: "The hook URL in the workflow file",
      language: "bash",
      wrong: ["run: curl -X POST https://host/hook?key=abc"],
      problem:
        "Everyone who can read the repository can now deploy, and the URL stays in git history.",
      right: [
        'run: curl -fsS -X POST "$HOOK"',
        "env:",
        "  HOOK: ${{ secrets.DEPLOY_HOOK }}",
      ],
      why: "Secrets live in the repository's settings. If a hook leaks, make a new one on the host.",
    }),
    mistake({
      title: "Building again for production",
      language: "bash",
      wrong: [
        "# staging job:    docker build … && deploy",
        "# production job: docker build … && deploy",
      ],
      problem:
        "The second build can pick up a different base image or package, so production runs something staging never tested.",
      right: [
        "# build job: docker build -t api:sha-3f9a1c2",
        "# both deploys: use api:sha-3f9a1c2",
      ],
      why: "Build the artifact once and promote that same image from staging to production.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "A pipeline runner",
      task: "Write `runPipeline(stages)`. Each stage is `{ name, run }`, where `run()` returns `true` or `false`. Run them in order and stop at the first that returns `false`; later stages must not run at all. Return `{ passed, failed }`: the names that passed, and the failed name or `null`.",
      starter: [
        "function runPipeline(stages) {",
        "  const passed = stages",
        "    .filter((s) => s.run())",
        "    .map((s) => s.name);",
        "  return { passed, failed: null };",
        "}",
      ],
      tests: [
        [
          'runPipeline([{ name: "test", run: () => true }, { name: "build", run: () => true }])',
          '{ passed: ["test", "build"], failed: null }',
        ],
        [
          'runPipeline([{ name: "test", run: () => false }, { name: "build", run: () => true }])',
          '{ passed: [], failed: "test" }',
        ],
        [
          '(() => { let deploys = 0; runPipeline([{ name: "build", run: () => false }, { name: "deploy", run: () => { deploys++; return true; } }]); return deploys; })()',
          "0",
        ],
      ],
      hint: "Loop with `for...of`. Call `stage.run()` once; if it's false, return straight away with that stage's name.",
      solution: [
        "function runPipeline(stages) {",
        "  const passed = [];",
        "  for (const stage of stages) {",
        "    if (!stage.run()) {",
        "      return { passed, failed: stage.name };",
        "    }",
        "    passed.push(stage.name);",
        "  }",
        "  return { passed, failed: null };",
        "}",
      ],
    }),
    yourTurn({
      title: "Should this run deploy?",
      task: 'Write `shouldDeploy(run)`. `run` is `{ event, branch, checks }`, where `checks` maps job names to `"pass"` or `"fail"`. Deploy only for a `"push"` to `"main"` where every check passed.',
      starter: [
        "function shouldDeploy(run) {",
        '  return run.branch === "main";',
        "}",
      ],
      tests: [
        [
          'shouldDeploy({ event: "push", branch: "main", checks: { backend: "pass", frontend: "pass" } })',
          "true",
        ],
        [
          'shouldDeploy({ event: "push", branch: "main", checks: { backend: "pass", frontend: "fail" } })',
          "false",
        ],
        [
          'shouldDeploy({ event: "pull_request", branch: "main", checks: { backend: "pass" } })',
          "false",
        ],
        [
          'shouldDeploy({ event: "push", branch: "fix-login", checks: { backend: "pass" } })',
          "false",
        ],
      ],
      hint: 'Combine three conditions with `&&`. For the checks, `Object.values(run.checks).every((c) => c === "pass")`.',
      solution: [
        "function shouldDeploy(run) {",
        "  return (",
        '    run.event === "push" &&',
        '    run.branch === "main" &&',
        "    Object.values(run.checks).every(",
        '      (c) => c === "pass",',
        "    )",
        "  );",
        "}",
      ],
    }),
    yourTurn({
      title: "Which image goes out?",
      task: 'Write `imageToDeploy(builds)`. `builds` is newest first, each `{ sha, ci }` with `ci` being `"pass"` or `"fail"`. Return the tag of the newest build that passed, as `"sha-"` plus the first 7 characters of its sha, or `null` if none passed.',
      starter: [
        "function imageToDeploy(builds) {",
        '  return "sha-" + builds[0].sha.slice(0, 7);',
        "}",
      ],
      tests: [
        [
          'imageToDeploy([{ sha: "3f9a1c2d8e", ci: "pass" }, { sha: "a1b2c3d4e5", ci: "pass" }])',
          '"sha-3f9a1c2"',
        ],
        [
          'imageToDeploy([{ sha: "3f9a1c2d8e", ci: "fail" }, { sha: "a1b2c3d4e5", ci: "pass" }])',
          '"sha-a1b2c3d"',
        ],
        ['imageToDeploy([{ sha: "3f9a1c2d8e", ci: "fail" }])', "null"],
      ],
      hint: 'Use `builds.find((b) => b.ci === "pass")`, then build the tag from its `sha`.',
      solution: [
        "function imageToDeploy(builds) {",
        '  const good = builds.find((b) => b.ci === "pass");',
        '  return good ? "sha-" + good.sha.slice(0, 7) : null;',
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("CI/CD cheat sheet", [
      [
        "CI",
        "Check every pull request on a clean machine.",
        "on: pull_request",
      ],
      [
        "CD",
        "Build and ship every merge to main.",
        "on: push: branches: [main]",
      ],
      ["needs:", "Wait for other jobs to pass.", "needs: [backend, frontend]"],
      [
        "Only on main",
        "Skip the deploy job for pull requests.",
        "if: github.ref == 'refs/heads/main'",
      ],
      [
        "Build artifact",
        "Built once, tagged by commit, deployed everywhere.",
        "ghcr.io/you/api:sha-3f9a1c2",
      ],
      [
        "Deploy hook",
        "A secret URL that starts a deploy on the host.",
        'curl -fsS -X POST "$HOOK"',
      ],
      [
        "Secrets",
        "Kept in repository settings, hidden in logs.",
        "${{ secrets.DEPLOY_HOOK }}",
      ],
      [
        "Environment",
        "Approval and secrets just for production.",
        "environment: production",
      ],
      [
        "Preview deployment",
        "A temporary copy of one pull request.",
        "notes-pr-42.example.app",
      ],
    ]),
    quickCheck(
      "Tests fail on main after a merge. With `needs:` on the deploy job, what happens to production?",
      [
        "It gets the new version anyway",
        "Nothing: deploy is skipped and the last good version keeps running",
        "It goes offline until the tests pass",
      ],
      1,
      "needs makes the deploy job wait for the test jobs, and a failed test job skips it. The host is never told to deploy, so users keep the previous release.",
    ),
  ),
);
