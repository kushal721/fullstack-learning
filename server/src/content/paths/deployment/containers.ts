import {
  analogy,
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

// Containers: why containers, images and containers, docker run taken
// apart, port mapping, volumes, a volume step by step, container networks,
// Docker Compose, the Notes App and this site, mistakes, practice and a
// recap.
export const containersModule = moduleLesson(
  "containers",
  "Containers",
  45,
  [
    "Explain the difference between an image and a container, and why containers help deploys.",
    "Run a container with docker run, publishing a port and passing environment variables.",
    "Keep a database's data in a volume, so it survives when the container is replaced.",
    "Connect containers by service name on a network instead of localhost.",
    "Start the Notes App's database and API together with one compose.yaml.",
  ],

  part(
    "why",
    "Why containers",
    explain(
      'Your laptop has Node 22, PostgreSQL 16 and a `node_modules` built for macOS. The server might have none of that. "It works on my machine" comes from those differences. A [[docker-image-container|container]] packs the app with its own small Linux, its Node and its packages, so it runs the same everywhere. That is [[dev-prod-parity|dev–prod parity]] you can ship.',
    ),
    analogy(
      "A shipping container: the crane doesn't care what's inside. Any ship, train or truck can carry it the same way.",
    ),
    keyPoints(
      "The app brings its own Node and packages.",
      "The same package runs on your laptop, in CI and on the host.",
      "Most hosts can run a container directly.",
      "Docker is the usual tool to build and run them.",
    ),
  ),

  part(
    "image-vs-container",
    "Images and containers",
    explain(
      "An **image** is the packed app: files plus the command that starts it. It never changes. A **container** is one running copy of an image, with its own files and processes, isolated from the others. You can start many containers from one image, stop them and throw them away; the image stays as it was.",
    ),
    diagram([
      ["Image", "notes-api, read-only"],
      ["Container 1", "running"],
      ["Container 2", "running"],
    ]),
    code(
      "bash",
      "The everyday commands",
      [
        "docker pull postgres:16",
        "docker run -d --name db \\",
        "  -e POSTGRES_PASSWORD=dev postgres:16",
        "docker ps",
        "docker logs db",
        "docker stop db",
        "docker rm db",
      ],
      {
        1: "download an image",
        2: "start a container from it, in the background",
        3: "the image needs a password setting",
        4: "list running containers",
        5: "what it printed to stdout",
        7: "delete the container (not the image)",
      },
    ),
  ),

  part(
    "docker-run",
    "docker run taken apart",
    explain(
      "Here the Notes App's API runs from an image called `notes-api`. Settings come in as [[environment-variables|environment variables]], exactly like on your laptop, so the same image works anywhere.",
    ),
    anatomy(
      "Starting the API in a container",
      [
        "docker run -d --name api \\",
        "  -p 8080:3000 \\",
        "  -e JWT_SECRET=dev-only \\",
        "  notes-api",
      ],
      [
        [
          "-d",
          "detached",
          "Runs in the background; you get your terminal back.",
        ],
        [
          "--name api",
          "a name",
          "Use it later: docker logs api, docker stop api.",
        ],
        [
          "-p 8080:3000",
          "port mapping",
          "localhost:8080 on your machine goes to port 3000 inside the container.",
        ],
        [
          "-e JWT_SECRET=dev-only",
          "a setting",
          "One environment variable. Add -e DATABASE_URL=… the same way.",
        ],
        [
          "notes-api",
          "the image",
          "Always last, after every option. Anything after it is passed to the app.",
        ],
      ],
    ),
  ),

  part(
    "ports",
    "Port mapping",
    explain(
      "A container has its own network, so the API listening on [[port]] 3000 inside it can't be reached from your browser yet. [[port-mapping|Port mapping]] connects the two: `-p HOST:CONTAINER`. The left number is the port on your machine, the right one is where the app listens inside. Only map the ports you need: the database often needs none.",
    ),
    keyPoints(
      "Left is your machine, right is the container.",
      "The right side must match the port the app listens on.",
      "Two containers can both use 3000 inside; their left sides must differ.",
      "Unmapped ports stay private to the container's network.",
    ),
    quickCheck(
      "You run `docker run -p 8080:3000 notes-api`. Where do you open the health check?",
      [
        "http://localhost:3000/api/health",
        "http://localhost:8080/api/health",
        "Nowhere: you also need EXPOSE",
      ],
      1,
      "The left side is your machine's port, so localhost:8080 reaches port 3000 inside the container. EXPOSE only documents a port; -p is what publishes it.",
    ),
  ),

  part(
    "volumes",
    "Volumes keep data",
    explain(
      "Containers are meant to be thrown away: a new version means a new container. Anything written inside one disappears when it's removed. That's fine for the API, which keeps nothing on disk, but not for PostgreSQL. A [[docker-volume|volume]] is storage outside the container, mounted into it at a folder. Remove the container, start a new one with the same volume, and the notes are still there.",
    ),
    code(
      "bash",
      "PostgreSQL with a named volume",
      [
        "docker volume create notes-data",
        "docker run -d --name db \\",
        "  -e POSTGRES_PASSWORD=dev \\",
        "  -e POSTGRES_DB=notes \\",
        "  -v notes-data:/var/lib/postgresql/data \\",
        "  postgres:16",
      ],
      {
        1: "Docker stores it; it outlives containers",
        5: "volume name : folder inside the container",
      },
    ),
    keyPoints(
      "Named volume (notes-data:/path): Docker manages where it lives.",
      "Bind mount (./folder:/path): a folder on your machine.",
      "docker volume ls lists them; docker volume rm deletes one.",
    ),
  ),

  part(
    "volume-trace",
    "A volume, step by step",
    explain(
      "Here is the idea as plain JavaScript. `run()` starts a container: without a volume it gets fresh, empty storage; with one, it uses the storage you pass in. Watch what each second container finds.",
    ),
    trace(
      "Replacing a container, with and without a volume",
      [
        "const volume = [];",
        "function run(storage) {",
        "  return { files: storage ?? [] };",
        "}",
        "let a = run();",
        'a.files.push("note 1");',
        "a = run();",
        "let b = run(volume);",
        'b.files.push("note 1");',
        "b = run(volume);",
        "console.log(a.files.length, b.files.length);",
      ],
      [
        {
          line: 5,
          note: "No volume: storage is undefined, so the container gets a new empty array.",
          vars: [
            ["volume", "[]"],
            ["run", "ƒ run(storage)"],
          ],
        },
        {
          line: 6,
          note: "The database writes a note into the container's own storage.",
          vars: [
            ["volume", "[]"],
            ["run", "ƒ run(storage)"],
            ["a", "{ files: [] }"],
          ],
        },
        {
          line: 7,
          note: "Replace the container (docker rm, docker run). The new one starts empty: the note is gone.",
          vars: [
            ["volume", "[]"],
            ["run", "ƒ run(storage)"],
            ["a", '{ files: ["note 1"] }'],
          ],
        },
        {
          line: 9,
          note: "With a volume: the container's files are the volume itself, so the note goes into it.",
          vars: [
            ["volume", "[]"],
            ["run", "ƒ run(storage)"],
            ["a", "{ files: [] }"],
            ["b", "{ files: [] }"],
          ],
        },
        {
          line: 10,
          note: "Replace it again, with the same volume. The new container sees the note.",
          vars: [
            ["volume", '["note 1"]'],
            ["run", "ƒ run(storage)"],
            ["a", "{ files: [] }"],
            ["b", '{ files: ["note 1"] }'],
          ],
        },
        {
          line: 11,
          note: "0 notes without a volume, 1 with it. Data lives in the volume, not the container.",
          vars: [
            ["volume", '["note 1"]'],
            ["run", "ƒ run(storage)"],
            ["a", "{ files: [] }"],
            ["b", '{ files: ["note 1"] }'],
          ],
          output: "0 1",
        },
      ],
    ),
  ),

  part(
    "networks",
    "Containers talking to each other",
    explain(
      "Inside a container, [[localhost]] means that container itself. So the API's `.env` value `postgres://…@localhost:5432/notes` finds no database there. Put both containers on one [[docker-network|network]] and each can reach the others by name: the database container called `db` is at `db:5432`. No port mapping is needed for that.",
    ),
    code(
      "bash",
      "The API reaches the database by name",
      [
        "docker network create notes",
        "docker run -d --name db \\",
        "  -e POSTGRES_PASSWORD=dev \\",
        "  -e POSTGRES_DB=notes \\",
        "  --network notes postgres:16",
        "docker run -d --name api \\",
        "  --network notes -p 3000:3000 \\",
        "  -e DATABASE_URL=\\",
        "postgres://postgres:dev@db/notes \\",
        "  notes-api",
      ],
      {
        2: "its name is its address on the network",
        7: "only the API is published to your machine",
        9: "db, not localhost (5432 is the default)",
      },
    ),
  ),

  part(
    "compose",
    "Docker Compose",
    explain(
      "Typing those commands each time is tiring and easy to get wrong. [[docker-compose|Docker Compose]] writes them down in `compose.yaml`: one entry per service, with its image, ports, settings and volumes. `docker compose up` starts them all on one shared network, named after the services. `docker compose down` stops and removes the containers but keeps the volumes.",
    ),
    code(
      "bash",
      "compose.yaml, part 1: the database (not in the Notes App)",
      [
        "services:",
        "  db:",
        "    image: postgres:16",
        "    environment:",
        "      POSTGRES_PASSWORD: dev",
        "      POSTGRES_DB: notes",
        "    volumes:",
        "      - notes-data:/var/lib/postgresql/data",
        "      - ./database:/docker-entrypoint-initdb.d",
      ],
      {
        2: "the service name is also its address",
        8: "the notes survive down and up",
        9: "runs schema.sql and seed.sql on first start",
      },
    ),
    code(
      "bash",
      "Part 2: the API",
      [
        "  api:",
        "    build: ./backend",
        '    ports: ["3000:3000"]',
        "    environment:",
        "      DATABASE_URL: >-",
        "        postgres://postgres:dev@db/notes",
        "      JWT_SECRET: dev-only-secret",
        "    depends_on: [db]",
        "volumes:",
        "  notes-data:",
      ],
      {
        2: "built from backend/Dockerfile",
        6: "db is the service above",
        8: "start db first",
        9: "named volumes are declared here",
      },
    ),
  ),

  part(
    "notes-app",
    "The Notes App and this site",
    explain(
      "The Notes App has a Dockerfile for its API but no compose file and no Dockerfile for the frontend. The file above would run its API and database together; the frontend can keep running with `npm run dev`, since its `/api` proxy points at localhost:3000. This site's own `compose.yaml` runs its dev servers in containers, and adds an `app` service that runs the production image on port 8080.",
    ),
    inTheNotesApp(
      "`EXPOSE 3000` and `CMD` here are what `build: ./backend` turns into a running service.",
      { fileId: "backend/Dockerfile" },
    ),
    inTheNotesApp(
      "This `DATABASE_URL` uses localhost: right on your laptop, wrong inside a container, where it becomes `db`.",
      { fileId: "backend/.env.example" },
    ),
  ),

  part(
    "mistakes",
    "Common mistakes",
    mistake({
      title: "localhost inside a container",
      language: "bash",
      wrong: ["DATABASE_URL: >-", "  postgres://postgres:dev@localhost/notes"],
      problem:
        "The API fails with ECONNREFUSED on its first query: localhost is the API container, and there's no database in it.",
      right: ["DATABASE_URL: >-", "  postgres://postgres:dev@db/notes"],
      why: "On a container network, other containers are reached by their service name.",
    }),
    mistake({
      title: "Port mapping the wrong way round",
      language: "bash",
      wrong: ["docker run -p 3000:8080 notes-api"],
      problem:
        "localhost:3000 goes to port 8080 inside the container, where nothing listens. The browser gets no answer.",
      right: ["docker run -p 8080:3000 notes-api"],
      why: "Host port on the left, the app's own port on the right.",
    }),
    mistake({
      title: "Cleaning up with down -v",
      language: "bash",
      wrong: ["docker compose down -v"],
      problem:
        "-v also deletes the named volumes, so every note in the local database is gone.",
      right: ["docker compose down"],
      why: "Plain down removes containers and the network but keeps volumes. Use -v only when you want an empty database.",
    }),
  ),

  part(
    "practice",
    "Your turn",
    yourTurn({
      title: "Where does the request go?",
      task: 'Write `reach(mappings, hostPort)`. `mappings` is a list of `-p` values such as `"8080:3000"`. Return the container port that a request to `localhost:hostPort` reaches, as a number, or `null` if no mapping publishes that port.',
      starter: [
        "function reach(mappings, hostPort) {",
        "  return hostPort;",
        "}",
      ],
      tests: [
        ['reach(["8080:3000"], 8080)', "3000"],
        ['reach(["8080:3000"], 3000)', "null"],
        ['reach(["5432:5432", "8080:3000"], 5432)', "5432"],
        ["reach([], 3000)", "null"],
      ],
      hint: 'Split each value on ":" and turn both halves into numbers. Return the right half when the left one equals `hostPort`.',
      solution: [
        "function reach(mappings, hostPort) {",
        "  for (const m of mappings) {",
        '    const [host, inside] = m.split(":");',
        "    if (Number(host) === hostPort) {",
        "      return Number(inside);",
        "    }",
        "  }",
        "  return null;",
        "}",
      ],
    }),
    yourTurn({
      title: "Who is localhost?",
      task: 'Write `whereTo(from, host, services)`. A container named `from` connects to `host`; `services` lists the containers on its network. Return the container that answers: `from` itself for `"localhost"`, the service with that name if there is one, otherwise `null`.',
      starter: [
        "function whereTo(from, host, services) {",
        "  return host;",
        "}",
      ],
      tests: [
        ['whereTo("api", "db", ["api", "db"])', '"db"'],
        ['whereTo("api", "localhost", ["api", "db"])', '"api"'],
        ['whereTo("api", "database", ["api", "db"])', "null"],
      ],
      hint: 'Check `host === "localhost"` first, then `services.includes(host)`.',
      solution: [
        "function whereTo(from, host, services) {",
        '  if (host === "localhost") return from;',
        "  return services.includes(host) ? host : null;",
        "}",
      ],
    }),
    yourTurn({
      title: "Start order",
      task: "Write `startOrder(services)`. Each key is a service and its value lists the services it `depends_on`. Return the names in an order where every service comes after the ones it depends on. When there's a choice, keep the order of the keys.",
      starter: [
        "function startOrder(services) {",
        "  return Object.keys(services);",
        "}",
      ],
      tests: [
        ['startOrder({ api: ["db"], db: [] })', '["db", "api"]'],
        [
          'startOrder({ web: ["api"], api: ["db"], db: [] })',
          '["db", "api", "web"]',
        ],
        ["startOrder({ db: [], cache: [] })", '["db", "cache"]'],
      ],
      hint: "Write a `visit(name)` that returns if the name is already in the result, visits each dependency first, then pushes the name. Visit every key.",
      solution: [
        "function startOrder(services) {",
        "  const order = [];",
        "  const visit = (name) => {",
        "    if (order.includes(name)) return;",
        "    for (const dep of services[name]) visit(dep);",
        "    order.push(name);",
        "  };",
        "  Object.keys(services).forEach(visit);",
        "  return order;",
        "}",
      ],
    }),
  ),

  part(
    "recap",
    "Recap and cheat sheet",
    reference("Containers cheat sheet", [
      [
        "Image",
        "The packed app, read-only. Built once, run anywhere.",
        "notes-api",
      ],
      [
        "Container",
        "One running copy of an image. Disposable.",
        "docker run -d --name api notes-api",
      ],
      [
        "Port mapping",
        "Host port on the left, container port on the right.",
        "-p 8080:3000",
      ],
      ["Setting", "An environment variable for the app.", "-e JWT_SECRET=…"],
      [
        "Volume",
        "Storage that outlives containers. For databases.",
        "-v notes-data:/var/lib/postgresql/data",
      ],
      [
        "Network",
        "Containers reach each other by name.",
        "postgres://postgres:dev@db/notes",
      ],
      [
        "Compose up / down",
        "Start or stop every service in compose.yaml.",
        "docker compose up -d\ndocker compose down",
      ],
      [
        "Logs",
        "What a container printed.",
        "docker logs api\ndocker compose logs -f api",
      ],
    ]),
    quickCheck(
      "After `docker compose down` and `up` again, the notes are gone. What was missing?",
      [
        "A port mapping for db",
        "A named volume for PostgreSQL's data folder",
        "depends_on: [db]",
      ],
      1,
      "Without a volume, the data lives in the container, and down removes the container. A named volume keeps it between containers.",
    ),
  ),
);
