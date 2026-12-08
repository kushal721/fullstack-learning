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

// Rollbacks: when a deploy goes wrong, versions to go back to, a rollback
// taken apart, picking the release step by step, fixing main afterwards,
// the database doesn't roll back, rolling forward, feature flags, turning
// a flag on bit by bit, the Notes App, mistakes, practice and a recap.
export const rollbacksModule = moduleLesson(
  "rollbacks",
  "Rollbacks",
  45,
  [
    "Restore service first after a bad deploy, and find the cause afterwards.",
    "Roll back by deploying the previous image tag again, not by rebuilding old code.",
    "Fix main after a rollback, so the next merge doesn't ship the bug again.",
    "Choose between rolling back and rolling forward, and say why data changes matter.",
    "Ship risky features switched off behind a feature flag, and turn them on bit by bit.",
  ],

  part(
    "bad-deploy",
    "When a deploy goes wrong",
    explain(
      "You merge a change, CI deploys `sha-3f9a1c2`, and two minutes later the error tracker lights up: every save fails. Users are stuck right now. The fastest fix is rarely a clever patch. It's a [[rollback]]: put the last release that worked back in place, so users can save again, then find the cause calmly.",
    ),
    keyPoints(
      "First restore service, then investigate.",
      "A rollback takes a minute; a fix under pressure takes longer.",
      "Monitoring tells you when, and which release.",
      "Practise it once before you need it.",
    ),
  ),

  part(
    "versions",
    "Versions to go back to",
    explain(
      "You can only go back to something you still have. Every deploy should be a versioned [[build-artifact|artifact]]: an image with an [[image-tag|image tag]] tied to its commit, kept in the [[container-registry|registry]]. Then the last good release is still there, already built and tested. `latest` doesn't help: it's just a tag that moved to the broken image.",
    ),
    diagram([
      ["sha-1a2b3c4", "Monday"],
      ["sha-7c8d9e0", "last good"],
      ["sha-3f9a1c2", "live, broken"],
    ]),
    keyPoints(
      "Tag each image with its commit, and keep the old ones.",
      "Rolling back deploys an old image; nothing is rebuilt.",
      "Settings live on the host, so the old image gets today's.",
    ),
  ),

  part(
    "how",
    "A rollback, taken apart",
    explain(
      "On a PaaS there is usually a button: pick an earlier deploy and press “Rollback”. Behind it, the host simply runs the older image again. If your CI deploys through a [[deploy-hook|deploy hook]], you can call the same hook yourself with the last good tag.",
    ),
    anatomy(
      "Deploy the last good image again",
      [
        'curl -X POST --get "$DEPLOY_HOOK" \\',
        "  --data-urlencode \\",
        '  "imgURL=ghcr.io/ana/notes-api:sha-7c8d9e0"',
      ],
      [
        [
          "$DEPLOY_HOOK",
          "secret URL",
          "The host's deploy hook, kept in CI secrets, never in code.",
        ],
        [
          "--data-urlencode",
          "safe query",
          "Adds imgURL to the URL with its : and / encoded.",
        ],
        [
          "ghcr.io/ana/notes-api",
          "the image",
          "Same registry and name as every deploy.",
        ],
        [
          "sha-7c8d9e0",
          "last good",
          "The tag of the release before the broken one.",
        ],
      ],
    ),
    code(
      "bash",
      "Or by hand, on any machine with Docker",
      [
        "docker pull ghcr.io/ana/notes-api:sha-7c8d9e0",
        "docker run -d -p 3000:3000 \\",
        "  --env-file prod.env \\",
        "  ghcr.io/ana/notes-api:sha-7c8d9e0",
      ],
      { 3: "the same settings as before: only the image changes" },
    ),
  ),

  part(
    "picking",
    "Picking the release, step by step",
    explain(
      "Under pressure, the hardest part is knowing which tag to use. Keep a list of releases, oldest first. The target is the one just before the live one.",
    ),
    trace(
      "The release before the live one",
      [
        "const releases = [",
        '  "sha-1a2b", "sha-7c8d", "sha-3f9a",',
        "];",
        'const live = "sha-3f9a";',
        "const i = releases.indexOf(live);",
        "const target = releases[i - 1];",
        'console.log("deploy", target);',
      ],
      [
        {
          line: 1,
          note: "Every release that was deployed, oldest first. Each image is still in the registry.",
          vars: [["releases", '["sha-1a2b", "sha-7c8d", "sha-3f9a"]']],
        },
        {
          line: 4,
          note: "The live release, read from /api/health's version. It's the broken one.",
          vars: [
            ["releases", '["sha-1a2b", "sha-7c8d", "sha-3f9a"]'],
            ["live", '"sha-3f9a"'],
          ],
        },
        {
          line: 5,
          note: "It's at index 2: the newest.",
          vars: [
            ["releases", '["sha-1a2b", "sha-7c8d", "sha-3f9a"]'],
            ["live", '"sha-3f9a"'],
            ["i", "2"],
          ],
        },
        {
          line: 6,
          note: "One back: the release that ran fine until this deploy.",
          vars: [
            ["releases", '["sha-1a2b", "sha-7c8d", "sha-3f9a"]'],
            ["live", '"sha-3f9a"'],
            ["i", "2"],
            ["target", '"sha-7c8d"'],
          ],
        },
        {
          line: 7,
          note: "That's the tag to deploy. If live were the first release, i - 1 would be -1 and target undefined: nothing to go back to.",
          vars: [
            ["releases", '["sha-1a2b", "sha-7c8d", "sha-3f9a"]'],
            ["live", '"sha-3f9a"'],
            ["i", "2"],
            ["target", '"sha-7c8d"'],
          ],
          output: "deploy sha-7c8d",
        },
      ],
    ),
  ),

  part(
    "fix-main",
    "After the rollback: fix main",
    explain(
      "The site runs `sha-7c8d9e0` again, but main still holds the broken commit. The next merge, even a typo fix, deploys it again. So straight after a rollback, revert the bad commit on main with a pull request. CI tests the revert like any change, and main matches what's live again.",
    ),
    code(
      "bash",
      "Undo the bad commit on main",
      [
        "git switch -c revert-sharing",
        "git revert 3f9a1c2",
        "git push -u origin revert-sharing",
        "# open a pull request, wait for green",
      ],
      {
        2: "a new commit that undoes it; history is kept",
        4: "the normal road: review, CI, merge",
      },
    ),
    quickCheck(
      "You rolled back to sha-7c8d9e0 and the site works. An hour later someone merges a README fix. What happens?",
      [
        "Only the README changes",
        "The broken commit ships again with it",
        "CI refuses to deploy",
      ],
      1,
      "The deploy builds main, and main still contains the broken commit. Revert it on main right after a rollback, so main and production agree.",
    ),
  ),

  part(
    "database",
    "The database doesn't roll back",
    explain(
      "A rollback swaps the code, not the data. If the broken release ran a [[db-migration|migration]] that dropped or renamed a column, the old code now asks for a column that isn't there, and fails too. A [[down-migration|down migration]] can't bring deleted data back; only a [[db-backup|backup]] or [[point-in-time-recovery]] can, and that loses newer notes.",
    ),
    keyPoints(
      "Code goes back in a minute; data doesn't go back at all.",
      "Make each migration work with the previous release's code too.",
      "Add columns now, remove old ones in a later release.",
      "Next step: how to change the database in safe steps.",
    ),
  ),

  part(
    "roll-forward",
    "Rolling forward",
    explain(
      "Sometimes going back isn't possible, for example after a migration the old code can't live with. Then you [[roll-forward|roll forward]]: ship a fix as a new release, as fast as the pipeline allows. It's also fine for a tiny, obvious fix. But a fix written in a hurry can break something else, so when going back is possible, go back first.",
    ),
    reference("Roll back or roll forward?", [
      [
        "Roll back",
        "The previous release still works with today's data.",
        "a bug in the new notes list",
      ],
      [
        "Roll forward",
        "Going back would break too, or the fix is one obvious line.",
        "a migration removed a column",
      ],
      [
        "Turn off a flag",
        "The new feature is behind a flag: no deploy at all.",
        "FLAG_SHARING=off",
      ],
    ]),
  ),

  part(
    "flags",
    "Feature flags",
    explain(
      "A [[feature-flag|feature flag]] separates deploying code from turning it on. The new sharing feature ships switched off. You turn it on for yourself, check it, then for everyone. If it misbehaves, you switch it off: no rollback and no deploy. A flag in an environment variable needs a restart to change; a flag service or a database row changes at once.",
    ),
    code(
      "js",
      "A flag from the environment (not in the Notes App)",
      [
        "const flags = {",
        '  sharing: process.env.FLAG_SHARING === "on",',
        "};",
        "",
        "if (flags.sharing) {",
        '  app.use("/api/share", shareRoutes);',
        "}",
      ],
      {
        2: "anything but on means off: safe default",
        5: "the code is deployed either way",
      },
    ),
    keyPoints(
      "Deployed is not the same as released.",
      "Default to off if the flag is missing.",
      "Delete the flag once the feature is fully on.",
    ),
  ),

  part(
    "rollout",
    "Turning a flag on bit by bit",
    explain(
      "Flags can turn a feature on for some users only: first your team, then 10% of users, then everyone. Each user should get the same answer every time, so pick their group from their id, not at random. Watch the error rate at each stage before going further.",
    ),
    code(
      "js",
      "On for some users, always the same ones",
      [
        "function isOn(flag, userId) {",
        "  if (flag.users.includes(userId)) {",
        "    return true;",
        "  }",
        "  return userId % 100 < flag.percent;",
        "}",
        "",
        "isOn({ users: [1], percent: 10 }, 1);",
        "// true: user 1 is on the list",
        "isOn({ users: [1], percent: 10 }, 205);",
        "// true: 205 % 100 is 5, under 10",
      ],
      {
        2: "named users first, such as your team",
        5: "same id, same answer, every request",
      },
    ),
  ),

  part(
    "notes-app",
    "Rollbacks and the Notes App",
    explain(
      "The Notes App has no deploy setup of its own, no feature flags and no migrations tool: its database is created once from `schema.sql`. So any schema change is SQL someone runs by hand, which no rollback undoes. This learning site shows the release side: its release workflow pushes every image as `sha-<short>` and `latest`, so each earlier release is in the registry, ready to deploy again.",
    ),
    inTheNotesApp(
      "The whole schema in one file. Changing a live table means running new SQL by hand; plan it to work with the old code too.",
      { fileId: "database/schema.sql" },
    ),
    inTheNotesApp(
      "Settings come from the environment, not the image, so an older image runs with today's DATABASE_URL and JWT_SECRET.",
      { fileId: "backend/.env.example" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Deploying latest",
      language: "bash",
      wrong: ["docker run ghcr.io/ana/notes-api:latest"],
      problem:
        "After the next push, latest points at the broken image. You can't tell what's running or which image was the last good one.",
      right: ["docker run ghcr.io/ana/notes-api:sha-7c8d9e0"],
      why: "A tag tied to a commit never moves, so you always know what's live and what to go back to.",
    }),
    mistake({
      title: "Dropping a column with the code change",
      language: "sql",
      wrong: [
        "-- in the same release as the new code",
        "ALTER TABLE notes DROP COLUMN content;",
      ],
      problem:
        "The release breaks, you roll back, and the old code fails too: it still reads content, which is gone with every note's text.",
      right: [
        "-- release 1: stop using the column",
        "-- release 2, days later:",
        "ALTER TABLE notes DROP COLUMN content;",
      ],
      why: "Removing a column only after no running code uses it keeps every rollback safe.",
    }),
    mistake({
      title: "Leaving old flags in the code",
      wrong: [
        "if (flags.newEditor) {",
        "  renderNewEditor();",
        "} else {",
        "  renderOldEditor(); // dead for a year",
        "}",
      ],
      problem:
        "Every flag doubles the paths through the code. Old ones pile up, nobody knows which are still used, and tests skip half of them.",
      right: ["renderNewEditor();"],
      why: "Once a feature is on for everyone and stable, delete the flag and the old branch.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Which release to roll back to",
      task: 'Write `rollbackTarget(releases, live)`. `releases` is a list like `{ tag: "sha-7c8d", ok: true }`, oldest first; `ok` is false for releases that were broken. Return the tag of the newest good release before `live`, skipping broken ones. Return `null` if there is none.',
      starter: [
        "function rollbackTarget(releases, live) {",
        "  const i = releases.findIndex(",
        "    (r) => r.tag === live,",
        "  );",
        "  return releases[i - 1].tag;",
        "}",
      ],
      tests: [
        [
          'rollbackTarget([{ tag: "a", ok: true }, { tag: "b", ok: true }, { tag: "c", ok: false }], "c")',
          '"b"',
        ],
        [
          'rollbackTarget([{ tag: "a", ok: true }, { tag: "b", ok: false }, { tag: "c", ok: false }], "c")',
          '"a"',
        ],
        ['rollbackTarget([{ tag: "a", ok: false }], "a")', "null"],
        [
          'rollbackTarget([{ tag: "a", ok: true }, { tag: "b", ok: true }, { tag: "c", ok: true }], "b")',
          '"a"',
        ],
      ],
      hint: "Find live's index, then loop backwards from the index before it and return the first tag whose `ok` is true. After the loop, return null.",
      solution: [
        "function rollbackTarget(releases, live) {",
        "  const i = releases.findIndex(",
        "    (r) => r.tag === live,",
        "  );",
        "  for (let j = i - 1; j >= 0; j--) {",
        "    if (releases[j].ok) return releases[j].tag;",
        "  }",
        "  return null;",
        "}",
      ],
    }),
    yourTurn({
      title: "A feature flag check",
      task: "Write `isOn(flag, userId)`. `flag` looks like `{ enabled: true, users: [1, 2], percent: 10 }`. If `enabled` is false, it's off for everyone. Otherwise it's on for every id in `users`, and for any user whose `userId % 100` is below `percent`.",
      starter: ["function isOn(flag, userId) {", "  return flag.enabled;", "}"],
      tests: [
        ["isOn({ enabled: false, users: [7], percent: 100 }, 7)", "false"],
        ["isOn({ enabled: true, users: [7], percent: 0 }, 7)", "true"],
        ["isOn({ enabled: true, users: [], percent: 10 }, 205)", "true"],
        ["isOn({ enabled: true, users: [], percent: 10 }, 42)", "false"],
        ["isOn({ enabled: true, users: [], percent: 100 }, 99)", "true"],
      ],
      hint: "Return false early when `!flag.enabled`. Then return `flag.users.includes(userId) || userId % 100 < flag.percent`.",
      solution: [
        "function isOn(flag, userId) {",
        "  if (!flag.enabled) return false;",
        "  return (",
        "    flag.users.includes(userId) ||",
        "    userId % 100 < flag.percent",
        "  );",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Rollbacks cheat sheet", [
      [
        "Rollback",
        "Deploy the last good release again; fix the cause later.",
        "deploy sha-7c8d9e0",
      ],
      [
        "Versioned images",
        "Each deploy tagged with its commit and kept.",
        "notes-api:sha-7c8d9e0",
      ],
      [
        "Rollback button",
        "Most hosts redeploy an earlier deploy for you.",
        "pick a deploy → Rollback",
      ],
      [
        "Fix main",
        "Revert the bad commit, or the next merge ships it.",
        "git revert 3f9a1c2",
      ],
      [
        "Data",
        "Never rolls back with the code.",
        "a dropped column stays dropped",
      ],
      [
        "Roll forward",
        "Ship a fix when going back is impossible.",
        "after a migration the old code can't use",
      ],
      [
        "Feature flag",
        "Deploy switched off; turn on and off without deploying.",
        'FLAG_SHARING === "on"',
      ],
      [
        "Gradual rollout",
        "On for named users, then a percentage.",
        "userId % 100 < percent",
      ],
    ]),
    quickCheck(
      "A release that only changed the notes list page breaks saving. The previous release worked with the same database. What should you do first?",
      [
        "Write a fix and deploy it",
        "Roll back to the previous release",
        "Restore last night's backup",
      ],
      1,
      "Nothing changed in the data, so the previous release still works with it. Rolling back restores saving in a minute; then revert on main and fix it calmly. A backup would lose today's notes.",
    ),
  ),
);
