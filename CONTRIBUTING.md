# Contributing

Follow the [development setup](README.md#development) on Node 24. Use one change per pull request. Run lint, typecheck, compile, test and e2e. The CLI uses the compiled dist directory, so recompile after package edits.

Add synthetic fixtures and a regression test for new behavior. For runtime changes verify reload, reset and unknown-route blocking. For UI changes include desktop and phone screenshots. Include third-party license information with any contributed assets. Keep generated output, credentials and real data out of commits.

The MVP covers React, Vite and flat REST contracts. A Vue adapter is a future possibility after the current contract and tests stabilize. Discuss a new adapter before starting implementation.
