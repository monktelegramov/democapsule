# Security model

Build only your own reviewed React projects and dependencies. Vite is a build tool, not a sandbox. Build-time imports, CSS processing, local asset references and code in dependencies can access files. Do not build an unfamiliar repository on your workstation. Use an isolated environment with no secrets and no production network access.

## Before publishing

1. Remove credentials, analytics, authentication, payment services and production URLs. Use invented fixtures. Never capture live databases, cookie jars or customer traffic. The config, generated code and records are visible to visitors.
2. Use a dedicated static origin with no signed-in services, sensitive cookies or reverse proxy to production. Use HTTPS and directory URLs ending in a slash. A service worker is scoped by path. Storage keys include the path and configuration revision, but same-origin scripts can still access IndexedDB.
3. Review the init diff and inspect every emitted asset. Build skips Vite config, .env files, public directory copying and source maps. The pattern scanner flags common keys, password literals and selected private file types. It can miss secrets, encoded material and personal data and can also flag harmless text. Scan your complete Git history separately.
4. Run verify in a disposable browser and exercise every user interaction with network logging. Check deployment headers, redirects and worker scope. Avoid permissive server rewrites under the reserved __capsule__/ path.

## What is enforced

The application module starts after a scoped MSW worker. The fetch and XHR adapters reject cross-origin calls and rewrite same-origin requests into a reserved local path. Unknown routes return JSON errors. Fetch drops caller credentials and custom headers. Browser asset loading still contacts the static host. XHR and assets may carry same-origin browser credentials. The CSP limits scripts, frames, forms, workers and connections. Styles allow inline declarations. Browser storage can be inspected or modified by visitors. Viewer and Editor are test controls and confer no real permissions.

These controls are designed for cooperative applications. Navigation, other tabs, deliberately hostile code, additional service workers, extension behavior, untested paths and build-time traffic are outside the guarantee. The verifier samples Chromium in a clean context. Reset only replaces this configuration’s simulated tables. Clear origin data to remove older databases and worker registrations.

## Reporting

Use GitHub’s private vulnerability reporting option if offered. Otherwise request a private contact in an issue without exploit details, logs, credentials or sensitive data. Include version, affected behavior and a minimal synthetic example through the private channel. Rotate any credentials exposed in an artifact immediately.
