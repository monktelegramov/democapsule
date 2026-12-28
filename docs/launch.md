# Launch drafts

These drafts have not been posted. Attach [the recorded run](showcase.mp4) where supported and follow each community’s rules.

## Show HN

**Show HN: DemoCapsule – Run a React app demo on static hosting with local REST state**

I wanted a README demo where a stranger can create an order and come back to it without sharing a test account. DemoCapsule builds a separate version of a React + Vite UI. MSW handles the requests, Zod validates the records and IndexedDB keeps them in the browser.

The recording starts with a real local API. The test stops it, opens the static build, places a different order and checks it after refresh. Try breaking the board with the 503 switch. I’d like feedback on which common REST response shapes to support after flat collections.

https://monktelegramov.github.io/democapsule/
https://github.com/monktelegramov/democapsule

## Reddit

**I built a way to let people edit a React demo without running a shared backend**

I’m the author of DemoCapsule. In the [Kanban example](https://monktelegramov.github.io/democapsule/kanban/) you can drag a task, refresh and reset without changing anyone else’s board. Under Controls you can test the read-only role or simulate a slow API.

It needs a React + Vite source tree and a small resource contract. The initial version handles flat JSON arrays and explicit canned responses. Curious which APIs would make this hard to use in your projects. [Source](https://github.com/monktelegramov/democapsule) · [Test recording](https://monktelegramov.github.io/democapsule/showcase.mp4)

## Dev.to

**What happens to a demo order when the API goes away?**

I started with a configurator posting to a local HTTP endpoint. After one test order, the script closed the server and checked that a new request failed. Then it loaded the same UI from a static directory.

The build starts a scoped MSW worker before importing the application. An order passes through Zod and lands in IndexedDB. I chose Cobalt, Graphite and Track, submitted the order and refreshed. The receipt for $169,700 came back. Chromium observed zero external calls during the static phase.

The trade-off is an explicit contract. You still need to model relationships, payments and business rules. A demo should use synthetic data on an isolated origin. [Watch the run](https://monktelegramov.github.io/democapsule/showcase.mp4), [read the test](https://github.com/monktelegramov/democapsule/blob/main/tests/showcase.mjs) or [try it](https://monktelegramov.github.io/democapsule/supercar-store/).

## X

I stopped the API, opened a static build and placed a new order. The receipt survived a reload. DemoCapsule gives React + Vite demos browser-local REST state. MIT, v0.1.0. Try the 3D car or the Kanban board → https://monktelegramov.github.io/democapsule/

## TikTok

Use the real clip. Keep the receipt and result visible when cropping.

1. Opening shot — “This order hits a local server.”
2. Switch to static build — “The test just stopped that server.”
3. Color, rims, Track — “Now I can place a different order in the browser.”
4. Reload — “Same receipt. Zero external requests during the static test.”
5. End card — “Try DemoCapsule on GitHub. React + Vite, MIT.”
