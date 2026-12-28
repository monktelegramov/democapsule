# DemoCapsule

A working product demo usually needs a running API and a test account. DemoCapsule turns a React + Vite REST app into static files with a simulated API that runs in the visitor’s browser.

[![Try Demo](docs/web/try.svg)](https://monktelegramov.github.io/democapsule/)　[Kanban](https://monktelegramov.github.io/democapsule/kanban/) · [3D configurator](https://monktelegramov.github.io/democapsule/supercar-store/) · [Release](https://github.com/monktelegramov/democapsule/releases/tag/v0.1.0) · [Русский](README.ru.md)

![Recorded test with a local API, a second order on static hosting and a reload](docs/showcase.gif)

**Try the experiment.** Choose Cobalt and Track, place a test order and reload. The receipt survives. Click **Reset demo** to start over. The [screen recording](https://monktelegramov.github.io/democapsule/showcase.mp4) cuts loading pauses from [a Playwright run](tests/showcase.mjs). The script made two real API calls, closed the server and confirmed the endpoint was unreachable. The static build then saved a fresh order. [Recorded results](docs/verification.json) include the network counts.

## Quick start

Use Node 24 LTS and npm. Install the package directly from the GitHub release. The unscoped npm registry name is not an installation source for this release.

```sh
npm install -D https://github.com/monktelegramov/democapsule/releases/download/v0.1.0/democapsule-0.1.0.tgz
npx democapsule demo
# Or run the configurator on another port
npx democapsule demo supercar-store -p 4174
```

Open the printed loopback address. Stop the server with Ctrl+C.

### Connect your own app

In a **trusted** React + Vite project with installed dependencies, one local HTML module and root-relative JSON calls such as `fetch('/api/tasks')`, run the following.

```sh
npx playwright@1.66.1 install chromium
npx democapsule doctor
npx democapsule init
npx democapsule init --write
```

The first init prints a diff. The second exclusively creates `democapsule.json`. Review the inferred collection names and replace the placeholder fields before building. If you have OpenAPI 3, use `npx democapsule init --openapi ./api.yaml --write` instead of the second init. Never import real users, credentials or production exports.

```sh
npx democapsule preview
# Stop preview, then build, verify and export
npx democapsule build
npx democapsule verify
npx democapsule export
```

Publish the contents of `.democapsule/dist/` or extract `.democapsule/demo.zip` to a **dedicated static HTTPS origin**. Keep the trailing slash on directory URLs. The service worker needs HTTPS or localhost. Opening index.html via file:// fails. The CLI replaces generated output under `.democapsule/` and leaves your app entry, Vite config and normal dist alone. Use `-C path/to/app` to select a project.

## What runs where

| Workspace | Responsibility |
| --- | --- |
| [cli](packages/cli) | Inspect source, show a diff, build or serve on loopback, export a ZIP |
| [openapi](packages/openapi) | Convert supported OpenAPI 3 JSON/YAML operations and local references |
| [core](packages/core) | Validate flat schemas with Zod, seed fixtures, dispatch CRUD and query collections |
| [vite-plugin](packages/vite-plugin) | Build a separate relative-path bundle, insert CSP and start the simulator before the app |
| [runtime](packages/runtime) | Route fetch/XHR via a scoped MSW worker. Store scenario data in IndexedDB and render controls in a shadow root |
| [verifier](packages/verifier) | Check emitted files, scenario reads, supported writes, reloads, reset, unknown routes, CSP and network activity in a clean Chromium context |

[Configuration guide](docs/configuration.md) · [Kanban config](examples/kanban/democapsule.json) · [Order config](examples/supercar-store/democapsule.json)

## Choosing a tool

| Project | Starting point | State and delivery |
| --- | --- | --- |
| [MSW](https://mswjs.io/api/setup-worker/) | Request handlers written in code | Network mocking in the browser or Node. DemoCapsule uses its browser worker. |
| [Offline Snapshot](https://pypi.org/project/offline-snapshot/) | Recorded pages, requests and interactions | Packs an offline replay into HTML. Unrecorded transactions require additional modeling. |
| [Mirage JS](https://miragejs.com/docs/main-concepts/database/) | Mock routes, models and factories | A programmable in-memory database for development and tests. |
| [JSON Server](https://github.com/typicode/json-server) | A JSON file | Runs a separate HTTP server for a REST API. |
| DemoCapsule | React source plus an explicit resource contract | Generates a static Vite build with browser persistence, test roles, reset, failure controls and verification. |

## Boundaries

v0.1 targets flat resources with an id, JSON bodies, and array responses. No SSR, GraphQL, real authentication, uploads, web sockets or inferred business rules. Custom Vite config, .env loading and public-directory copying are disabled. Import assets in source. Custom aliases and runtime asset fetches may need adaptation. The configurator needs WebGL 2. A static host is still required for page loads. Browser storage may be cleared or evicted. See [security and threat model](SECURITY.md) before publishing.

## Development

```sh
git clone https://github.com/monktelegramov/democapsule.git
cd democapsule
npm install -g pnpm@10.34.10
pnpm install --frozen-lockfile
pnpm compile
pnpm exec playwright install chromium
pnpm lint
pnpm typecheck
pnpm test
pnpm e2e
pnpm showcase
pnpm site
```

The recording and measurements appear under `.democapsule/recording`. The project site is built under `site/`. CI deploys main after checks pass. The examples share no customer data. The Arca car is original procedural geometry.

### Add a badge

Replace the destination with your own hosted demo.

```md
[![Try with DemoCapsule](https://monktelegramov.github.io/democapsule/try.svg)](https://example.org/demo/)
```

[MIT](LICENSE) · [Contributing](CONTRIBUTING.md) · [Changes](CHANGELOG.md) · [Third-party notices](THIRD_PARTY.md)
