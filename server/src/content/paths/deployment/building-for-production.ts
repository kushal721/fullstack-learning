import {
  analogy,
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

// Building for production: why build at all, what's in dist, minification,
// tree shaking, hashed file names taken apart, cache headers step by step,
// source maps, trying the build locally, the Notes App's build, mistakes,
// practice and a recap.
export const buildingForProductionModule = moduleLesson(
  "building-for-production",
  "Building for production",
  45,
  [
    "Run a production build of the Notes App's front end and say what ends up in dist/.",
    "Explain how minification and tree shaking make the files smaller.",
    "Explain hashed file names, and cache hashed files for a year but index.html never.",
    "Make source maps so production errors point at your own code.",
    "Try the build locally before deploying it.",
  ],

  part(
    "why-build",
    "Why build at all",
    explain(
      "On your laptop, [[vite|Vite]]'s dev server sends each source file to the browser as you save it: hundreds of small files, readable, with extra code for instant reloads. That's great for you and slow for users. A [[production-build|production build]] does the work once, up front: it bundles everything into a few small files that never change while the app runs.",
    ),
    analogy(
      "The dev server is a kitchen cooking each dish as it's ordered. The build is the meal prepared, packed and labelled, ready to hand over.",
    ),
    keyPoints(
      "npm run build runs vite build.",
      "The output goes to dist/: HTML, CSS and JavaScript.",
      "Any web server or static host can send those files.",
      "No Node or Vite is needed to serve them.",
    ),
  ),

  part(
    "dist",
    "What's in dist/",
    explain(
      "Run `npm run build` in `frontend/` and Vite writes a `dist/` folder. JSX is gone: it became plain JavaScript a browser understands. All your components, plus React itself, are bundled into one JavaScript file, and all CSS into one CSS file. `index.html` is rewritten to point at them.",
    ),
    code(
      "bash",
      "A build of the Notes App's front end",
      [
        "$ npm run build",
        "vite building for production...",
        "✓ 38 modules transformed.",
        "dist/index.html          0.46 kB",
        "dist/assets/",
        "  index-a81c2e.css       1.92 kB",
        "  index-3f9a1c.js      196.10 kB",
        "✓ built in 1.2s",
      ],
      {
        3: "every source file it followed from main.jsx",
        4: "the page browsers load first",
        7: "your components plus React",
      },
    ),
  ),

  part(
    "minification",
    "Minification",
    explain(
      "Browsers don't need your spaces, comments or long names. [[minification|Minification]] strips them and shortens local names, so the file downloads faster. The code still does exactly the same thing; it's just unreadable. Vite minifies the build for you.",
    ),
    code("js", "Before: what you wrote", [
      "// Short preview for a note card.",
      "function previewOf(note) {",
      "  const limit = 80;",
      "  return note.content.slice(0, limit);",
      "}",
    ]),
    code(
      "js",
      "After: what the browser gets",
      ["function p(n){return n.content.slice(0,80)}"],
      { 1: "same behaviour, a third of the size" },
    ),
  ),

  part(
    "tree-shaking",
    "Tree shaking",
    explain(
      "Vite follows your `import`s from `main.jsx` and keeps only code that is actually used. Anything nobody imports is left out: that's [[tree-shaking|tree shaking]], like shaking dead leaves off a tree. It works because ES modules say exactly what they use. Import only what you need and the bundle stays small.",
    ),
    code(
      "js",
      "Only formatDate reaches the bundle",
      [
        "// utils.js",
        "export function formatDate(d) { /* … */ }",
        "export function slugify(s) { /* … */ }",
        "",
        "// NoteCard.jsx",
        'import { formatDate } from "./utils.js";',
      ],
      {
        3: "never imported: left out of the build",
        6: "the only function that ships",
      },
    ),
    keyPoints(
      "Named imports let the bundler drop the rest.",
      "A big library for one function can still be costly.",
      "Check the sizes the build prints after adding a package.",
      "Very large apps split the bundle per page (code splitting).",
    ),
  ),

  part(
    "hashing",
    "Hashed file names",
    explain(
      "Look at the names: `index-3f9a1c.js`. The part after the dash is a fingerprint of the file's contents, and that's [[asset-hashing|asset hashing]]. Change one character of your code and the next build gives a new name. The built `index.html` points at the exact names of this build.",
    ),
    anatomy(
      "The built index.html's script tag",
      [
        '<script type="module"',
        '  src="/assets/',
        'index-3f9a1c.js">',
        "</script>",
      ],
      [
        [
          "/assets/",
          "the folder",
          "Every built CSS and JavaScript file goes here, all hashed.",
        ],
        [
          "index",
          "the name",
          "From the entry file; split-off chunks get their own names.",
        ],
        [
          "3f9a1c",
          "the hash",
          "Calculated from the contents. Same contents, same hash; any change, a new one.",
        ],
        [".js", "the type", "JavaScript, here every component plus React."],
      ],
    ),
    quickCheck(
      "You fix a typo in `NoteCard.jsx` and build again. What happens to `index-3f9a1c.js`?",
      [
        "It keeps its name, with new contents",
        "The new build has a file with a different hash",
        "Nothing until you clear the cache",
      ],
      1,
      "The hash comes from the contents, so changed code means a new file name. The new index.html points at it, and browsers download it fresh.",
    ),
  ),

  part(
    "caching",
    "Cache headers, step by step",
    explain(
      "Hashing is what makes long caching safe. A hashed file's contents can never change, so the server tells browsers to keep it for a year with `Cache-Control`. `index.html` keeps its name between builds, so it must be checked every time: that's how browsers find the new hashed names after a deploy.",
    ),
    trace(
      "Which header does each file get?",
      [
        "function cacheFor(file) {",
        '  if (file.startsWith("assets/")) {',
        '    return "max-age=31536000, immutable";',
        "  }",
        '  return "no-cache";',
        "}",
        "const a = cacheFor(",
        '  "assets/index-3f9a1c.js",',
        ");",
        'const b = cacheFor("index.html");',
        "console.log(a);",
        "console.log(b);",
      ],
      [
        {
          line: 2,
          note: "The hashed JavaScript file lives in assets/.",
          vars: [["file", '"assets/index-3f9a1c.js"']],
          stack: ["cacheFor"],
        },
        {
          line: 3,
          note: "Keep it a year (31,536,000 seconds), never re-check: its name changes if its contents do.",
          vars: [["file", '"assets/index-3f9a1c.js"']],
          stack: ["cacheFor"],
        },
        {
          line: 10,
          note: "Now index.html, which has the same name in every build.",
          vars: [
            ["cacheFor", "ƒ cacheFor(file)"],
            ["a", '"max-age=31536000, immutable"'],
          ],
        },
        {
          line: 5,
          note: "Not in assets/: no-cache means the browser must ask the server again each time.",
          vars: [["file", '"index.html"']],
          stack: ["cacheFor"],
        },
        {
          line: 12,
          note: "After a deploy, the fresh index.html points at new hashed files. Old ones stay cached and unused.",
          vars: [
            ["cacheFor", "ƒ cacheFor(file)"],
            ["a", '"max-age=31536000, immutable"'],
            ["b", '"no-cache"'],
          ],
          output: "max-age=31536000, immutable\nno-cache",
        },
      ],
    ),
  ),

  part(
    "source-maps",
    "Source maps",
    explain(
      "Minified code makes errors useless: `p is not a function at index-3f9a1c.js:1:20311`. A [[source-map|source map]] is a `.map` file that links each spot in the built code back to your original file and line, so [[devtools|DevTools]] can show `NoteCard.jsx:12` instead. Vite doesn't make them unless you ask.",
    ),
    code(
      "js",
      "frontend/vite.config.js (not in the Notes App yet)",
      [
        "export default defineConfig({",
        "  plugins: [react()],",
        "  build: {",
        '    sourcemap: "hidden",',
        "  },",
        "});",
      ],
      {
        4: "write .map files, but don't link them",
      },
    ),
    keyPoints(
      "true: write .map files and link them from the code.",
      '"hidden": write them, but browsers won\'t find them.',
      "Hidden maps can go to an error tracker instead.",
      "Anyone with a public map can read your source.",
    ),
  ),

  part(
    "preview",
    "Try the build locally",
    explain(
      "Before deploying, run the real build on your laptop. `npm run preview` serves `dist/` the way a simple static server would, at `http://localhost:4173`. If the built app shows a blank page or loses its styles, you find out here instead of in production.",
    ),
    code(
      "bash",
      "Build, then serve the result",
      [
        "cd frontend",
        "npm run build",
        "npm run preview",
        "# open http://localhost:4173",
      ],
      {
        2: "writes dist/",
        3: "serves dist/, no rebuilding on save",
      },
    ),
    keyPoints(
      "preview is for checking, not for real users.",
      "It reuses the dev /api proxy, so start the API too.",
      "Click through: log in, create a note, reload.",
    ),
  ),

  part(
    "notes-app",
    "The Notes App's build",
    explain(
      "The Notes App's front end already has `vite build`, and its `index.html` loads `/src/main.jsx`, which the build rewrites to a hashed file. What it lacks is anything to serve `dist/` in production. One choice: let Express send it, hashed files cached for a year. This learning site does exactly that from one Node process.",
    ),
    code(
      "js",
      "What app.js could add (not in the Notes App)",
      [
        "app.use(",
        '  "/assets",',
        '  express.static("dist/assets", {',
        '    immutable: true, maxAge: "1y",',
        "  }),",
        ");",
        'app.use(express.static("dist"));',
      ],
      {
        4: "hashed files: keep for a year",
        7: "index.html and the rest",
      },
    ),
    inTheNotesApp(
      '`"build": "vite build"` and `"preview": "vite preview"` are the scripts this step uses.',
      { fileId: "frontend/package.json" },
    ),
    inTheNotesApp(
      "The one `<script>` points at `/src/main.jsx`; in `dist/index.html` it points at a hashed file.",
      { fileId: "frontend/index.html" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "Caching index.html for a year",
      language: "http",
      wrong: ["Cache-Control: max-age=31536000"],
      problem:
        "Users keep the old index.html, which points at the old hashed files, so they never see your new release.",
      right: ["Cache-Control: no-cache"],
      why: "Only hashed files are safe to cache long. index.html must be re-checked so it can point at new ones.",
    }),
    mistake({
      title: "Importing a whole library for one function",
      wrong: ['import _ from "lodash";', "_.debounce(save, 500);"],
      problem:
        "The default import pulls in the whole library, and the bundle grows by tens of kilobytes for one function.",
      right: ['import { debounce } from "lodash-es";', "debounce(save, 500);"],
      why: "Import just what you use, from an ES module build, and tree shaking can leave the rest out.",
    }),
    mistake({
      title: "Editing files in dist/",
      language: "bash",
      wrong: ["# a quick fix in dist/assets/index-3f9a1c.js"],
      problem:
        "The next build overwrites dist/, and the fix is gone. It was never in git, so nobody can see it either.",
      right: ["# fix the source, then", "npm run build"],
      why: "dist/ is output, rebuilt from source every time. Keep it out of git and never edit it by hand.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Choose the cache header",
      task: 'Write `cacheControl(path)`. Files under `assets/` are hashed: return `"max-age=31536000, immutable"`. `index.html` must always be re-checked: return `"no-cache"`. Anything else, like `favicon.ico`, gets `"max-age=3600"`.',
      starter: [
        "function cacheControl(path) {",
        '  return "max-age=31536000, immutable";',
        "}",
      ],
      tests: [
        [
          'cacheControl("assets/index-3f9a1c.js")',
          '"max-age=31536000, immutable"',
        ],
        ['cacheControl("index.html")', '"no-cache"'],
        ['cacheControl("favicon.ico")', '"max-age=3600"'],
        [
          'cacheControl("assets/index-a81c2e.css")',
          '"max-age=31536000, immutable"',
        ],
      ],
      hint: 'Check `path.startsWith("assets/")` first, then `path === "index.html"`, then return the default.',
      solution: [
        "function cacheControl(path) {",
        '  if (path.startsWith("assets/")) {',
        '    return "max-age=31536000, immutable";',
        "  }",
        '  if (path === "index.html") return "no-cache";',
        '  return "max-age=3600";',
        "}",
      ],
    }),
    yourTurn({
      title: "Name a built file",
      task: 'Write `hashedName(name, contents, hash)`. `hash(contents)` returns a short fingerprint. Put it before the last dot: `hashedName("index.js", "abc", h)` gives `"index-" + h("abc") + ".js"`.',
      starter: [
        "function hashedName(name, contents, hash) {",
        "  return name;",
        "}",
      ],
      tests: [
        [
          'hashedName("index.js", "abc", (s) => "h" + s.length)',
          '"index-h3.js"',
        ],
        [
          'hashedName("index.css", "body{}", (s) => "h" + s.length)',
          '"index-h6.css"',
        ],
        [
          'hashedName("note.form.js", "x", (s) => "h" + s.length)',
          '"note.form-h1.js"',
        ],
        [
          'hashedName("a.js", "x", (s) => s) === hashedName("a.js", "y", (s) => s)',
          "false",
        ],
      ],
      hint: 'Find the last dot with `name.lastIndexOf(".")`, then join `name.slice(0, dot)`, `"-"`, `hash(contents)` and `name.slice(dot)`.',
      solution: [
        "function hashedName(name, contents, hash) {",
        '  const dot = name.lastIndexOf(".");',
        "  return (",
        "    name.slice(0, dot) +",
        '    "-" +',
        "    hash(contents) +",
        "    name.slice(dot)",
        "  );",
        "}",
      ],
    }),
    yourTurn({
      title: "Shake the tree",
      task: "Write `treeShake(modules, used)`. `modules` maps a file to the names it exports; `used` lists the names something imports. Return the same shape with only used names, and leave out files with none left.",
      starter: [
        "function treeShake(modules, used) {",
        "  return modules;",
        "}",
      ],
      tests: [
        [
          'treeShake({ "utils.js": ["formatDate", "slugify"] }, ["formatDate"])',
          '{ "utils.js": ["formatDate"] }',
        ],
        [
          'treeShake({ "a.js": ["x"], "b.js": ["y", "z"] }, ["y", "z"])',
          '{ "b.js": ["y", "z"] }',
        ],
        ['treeShake({ "a.js": ["x"] }, [])', "{}"],
      ],
      hint: "Loop over `Object.entries(modules)`, filter each list with `used.includes(name)`, and only add the file if the filtered list isn't empty.",
      solution: [
        "function treeShake(modules, used) {",
        "  const kept = {};",
        "  for (const [file, names] of Object.entries(modules)) {",
        "    const left = names.filter((n) => used.includes(n));",
        "    if (left.length > 0) kept[file] = left;",
        "  }",
        "  return kept;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Production build cheat sheet", [
      ["Build", "Turn source into finished files.", "npm run build"],
      [
        "dist/",
        "The output: index.html plus assets/.",
        "dist/assets/index-3f9a1c.js",
      ],
      [
        "Minification",
        "Remove spaces and comments, shorten names.",
        "function p(n){return …}",
      ],
      [
        "Tree shaking",
        "Leave out code nobody imports.",
        'import { formatDate } from "./utils.js"',
      ],
      [
        "Hashed names",
        "A new name whenever the contents change.",
        "index-3f9a1c.js",
      ],
      [
        "Cache hashed files",
        "Keep them for a year.",
        "max-age=31536000, immutable",
      ],
      ["Cache index.html", "Re-check it every time.", "no-cache"],
      [
        "Source maps",
        "Map built code back to your files.",
        'build: { sourcemap: "hidden" }',
      ],
      ["Preview", "Serve dist/ locally to check it.", "npm run preview"],
    ]),
    quickCheck(
      "After a deploy, some users still see the old Notes App until they clear their cache. What's the most likely cause?",
      [
        "The hashed JavaScript files are cached for a year",
        "index.html is cached for a long time",
        "Source maps are missing",
      ],
      1,
      "Hashed files get new names in every build, so caching them is safe. But if index.html is cached, browsers keep using the old one, which points at the old files.",
    ),
  ),
);
