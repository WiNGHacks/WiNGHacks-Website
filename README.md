# [WiNGHacks Website](https://www.winghacks.com/)
WiNGHacks is the University of Florida (UF)'s first hackathon specifically created to uplift Women, Non-binary and Gender-nonconforming students in their technology journey. During the 36 hours of WiNGHacks, 180 hackers will learn new skills, network with their peers, and create innovative projects for a chance to win category prizes.

The goal of our hackathon is to create a welcoming learning and growing environment for underrepresented genders in the tech industry. We hope to remove the barrier of entry to these events for many people, especially first-time hackers, and help them reap the many benefits that hackathons bring.

## System architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the frontend, API, MongoDB data model, authentication, notification worker, external services, and deployment boundaries, with editable Mermaid diagrams and source references. Open the [system overview SVG](docs/architecture/system-architecture.svg) for a shareable visual.

## Local development

Use Node.js 22.x and run `npm ci` in each app directory after pulling dependency changes. The frontend uses Vite for builds and local serving, with standalone Jest and ESLint. Existing `REACT_APP_*` environment names are preserved; no Render environment renaming is needed.

Render frontend settings remain: root directory `front-end`, build command `npm ci && npm run build`, publish directory `build`. Keep the existing SPA rewrite to `/index.html` for direct portal links. Build tools must be installed during the static-site build (do not use `--omit=dev`). `npm run build` checks lint with zero warnings before building. `npm test -- --runInBand` runs the build-configuration check and React tests.

The frontend no longer includes unused Google API/email packages or Create React App's obsolete build chain. The package overrides keep the test coverage/glob dependency chain on patched versions; verify both `npm audit` and tests before changing them. Source HTML now lives at `front-end/index.html`; public images remain in `front-end/public`.

Start the backend and frontend in separate terminals:

```sh
cd back-end
npm run dev
```

```sh
cd front-end
npm start
```

Local startup is fail-closed. It verifies that:

- MongoDB is `hackathon_dev` on `DevCluster`;
- frontend and backend use the same Clerk development instance
  (`pk_test_…` / `sk_test_…`);
- the frontend API URL is `http://localhost:8081`.

If any production setting is selected, `npm run dev` exits before serving the
application. The local backend connection is kept in the ignored
`back-end/.env.development.local` file. Clerk authentication still runs in
Clerk's hosted development instance; “local Clerk” means its test-mode instance,
not a Clerk server running on this computer.

Run only one backend process at a time. If startup reports that port `8081` is
already in use, the backend is already running in another terminal; use that
process or stop it with `Ctrl+C` before starting another.
