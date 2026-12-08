import type { Scene, TopicPath } from "@fsl/shared";
import { advanced } from "./advanced.js";
import { basic } from "./basic.js";
import { intermediate } from "./intermediate.js";

const bugScene: Scene = {
  id: "a-test-catches-a-bug",
  title: "A test catches a bug",
  actors: [
    { id: "you", label: "You", sub: "Editing code" },
    { id: "runner", label: "Vitest", sub: "npm test" },
    { id: "code", label: "validateNote", sub: "noteValidation.js" },
    { id: "ci", label: "CI", sub: "GitHub Actions" },
  ],
  steps: [
    {
      from: "you",
      to: "code",
      message: "change > 100 to >= 100",
      caption:
        "You tidy the title check and slip: now a title of exactly 100 characters is refused.",
      detail: "Nothing looks wrong. The app still starts.",
    },
    {
      from: "you",
      to: "runner",
      message: "npm test",
      caption:
        "Before committing you run the tests. Vitest finds every *.test.js file.",
      detail: "Takes about a second for the unit tests.",
    },
    {
      from: "runner",
      to: "code",
      message: "validateNote({ title: 100 a's })",
      caption:
        "One test in noteValidation.test.js calls validateNote with a title right at the limit.",
      detail: "Testing the edge, not only the happy path.",
    },
    {
      from: "code",
      to: "runner",
      message: '"Title must be at most 100…"',
      caption:
        "The function returns an error message. The test expected undefined, so it fails.",
      detail: "expect(…).toBeUndefined(): red.",
    },
    {
      from: "runner",
      to: "you",
      message: "✗ limits the title to 100 characters",
      caption:
        "Vitest shows the test's name, what it expected and what it got. You see the slip in seconds.",
      detail: "Fixed before anyone else saw it.",
    },
    {
      from: "you",
      to: "ci",
      message: "push and open a pull request",
      caption:
        "With the fix pushed, CI runs every test again on a clean machine before anything can merge.",
      detail: "Green: safe to merge.",
    },
  ],
};

// Testing: every step is a module. Counts and numbering are in the level
// files.
export const testingPath: TopicPath = {
  topicId: "testing",
  summary: {
    what: "Tests are small programs that run your code and check it does what you expect.",
    does: "They catch the Notes App's bugs before users do, and let you change code without fear of breaking what you can't see.",
    how: "Unit tests check one function, integration tests check the API with a real database, and browser tests click through the app. CI runs them all on every pull request.",
  },
  overviewSceneId: "a-test-catches-a-bug",
  scenes: [bugScene],
  levels: { basic, intermediate, advanced },
};
