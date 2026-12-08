import type { Scene, TopicPath } from "@fsl/shared";
import { advanced } from "./advanced.js";
import { basic } from "./basic.js";
import { intermediate } from "./intermediate.js";

const noteScene: Scene = {
  id: "one-note",
  title: "One note through every layer",
  actors: [
    { id: "react", label: "React", sub: "NoteForm" },
    { id: "client", label: "API code", sub: "notesApi.js" },
    { id: "express", label: "Express", sub: "notes routes" },
    { id: "database", label: "PostgreSQL", sub: "notes table" },
  ],
  steps: [
    {
      from: "react",
      to: "client",
      message: "createNote({ title, content })",
      caption:
        "You click Save. The form's submit handler calls createNote with what you typed.",
      detail: "The screen layer never builds HTTP itself.",
    },
    {
      from: "client",
      to: "express",
      message: "POST /api/notes + cookie",
      caption:
        "request() sends the note as JSON with fetch, and the browser adds the login cookie.",
      detail: 'credentials: "include" sends the cookie.',
    },
    {
      from: "express",
      to: "express",
      message: "json → cookies → requireAuth",
      caption:
        "Middleware reads the body and the cookie, then requireAuth checks the token and sets req.user.",
      detail: "No valid cookie: 401, and it stops here.",
    },
    {
      from: "express",
      to: "database",
      message: "INSERT … VALUES ($1, $2, $3)",
      caption:
        "The controller validates the note, then saves it with the user's id in a parameterized query.",
      detail: "Invalid title: 400, nothing is saved.",
    },
    {
      from: "database",
      to: "express",
      message: "RETURNING id, title, …",
      caption:
        "PostgreSQL stores the row and hands it back with its new id and created_at.",
      detail: "The database is the source of truth.",
    },
    {
      from: "express",
      to: "client",
      message: "201 Created + the note",
      caption: "The controller answers 201 with the saved note as JSON.",
      detail: "res.status(201).json(note)",
    },
    {
      from: "client",
      to: "react",
      message: "addNote(saved)",
      caption:
        "createNote resolves, useNotes puts the note at the top of a new array, and React redraws the list.",
      detail: "The new note appears. One round trip, five layers.",
    },
  ],
};

// How Everything Connects: every step is a module. Counts and numbering are
// in the level files.
export const howEverythingConnectsPath: TopicPath = {
  topicId: "how-everything-connects",
  summary: {
    what: "This topic puts every earlier one together by following real actions through each layer of the Notes App.",
    does: "It shows how the screen, the API code, the network, the server and the database work as one app, and where to look when they don't.",
    how: "Follow saving a note, loading notes and logging in from the click to the database and back, then use the same map to trace bugs and plan new features.",
  },
  overviewSceneId: "one-note",
  scenes: [noteScene],
  levels: { basic, intermediate, advanced },
};
