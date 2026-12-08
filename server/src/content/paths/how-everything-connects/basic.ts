import type { LevelPlan } from "@fsl/shared";
import { levelCheck } from "../blocks.js";
import { loadingTheNotesModule } from "./loading-the-notes.js";
import { loggingInEndToEndModule } from "./logging-in-end-to-end.js";
import { savingANoteModule } from "./saving-a-note.js";
import { theFiveLayersModule } from "./the-five-layers.js";

// Basic: steps 1–5. The five layers, Saving a note, end to end, Loading the notes, end to end, Logging in, end to end.
export const basic: LevelPlan = {
  outcome:
    "Name the Notes App's five layers and follow saving a note, loading the notes and logging in through every one of them and back.",
  steps: [
    theFiveLayersModule,
    savingANoteModule,
    loadingTheNotesModule,
    loggingInEndToEndModule,
    levelCheck("basic-check", "Basic check", [
      ["connects-basic-error-layer", "the-five-layers"],
      ["connects-basic-source-of-truth", "the-five-layers"],
      ["connects-basic-expired-save", "saving-a-note"],
      ["connects-basic-after-201", "saving-a-note"],
      ["connects-basic-empty-flash", "loading-the-notes"],
      ["connects-basic-whose-notes", "loading-the-notes"],
      ["connects-basic-refresh", "logging-in-end-to-end"],
      ["connects-basic-login-answer", "logging-in-end-to-end"],
    ]),
  ],
};
