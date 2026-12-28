import { setupWorker } from "msw/browser";
import { http, passthrough } from "msw";
import { openDB } from "idb";
import { initial, route, type Tables, type Config } from "../core/index.js";
const base = new URL("./", location.href);
const prefix = new URL("__capsule__/", base);
function panel(
  c: Config,
  scenario: string,
  reset: (name: string) => Promise<void>,
) {
  const host = document.createElement("div");
  host.id = "democapsule";
  document.body.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>
:host{all:initial;position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:2147483647;font:12px system-ui;color:#fafafa;letter-spacing:0;color-scheme:dark}
footer,section{display:flex;align-items:center;background:#17171e;border:1px solid #ffffff30;padding:6px;border-radius:16px;box-shadow:0 6px 24px #0002;white-space:nowrap;gap:6px}
i{border-radius:8px;display:inline-block;width:17px;height:7px;transform:rotate(-40deg);border:2px solid #ad9bff;background:linear-gradient(90deg,#ad9bff 50%,transparent 50%);margin:0 3px}
section{padding:16px;display:grid;gap:12px;margin-bottom:8px}section[hidden]{display:none}
button,select{cursor:pointer;border:none;background:#ffffff14;font:inherit;color:inherit;padding:8px 11px;border-radius:10px}option{background:#24232b}button:hover{background:#ffffff28}label{display:flex;justify-content:space-between;align-items:center}strong{font-weight:550;margin-right:5px}@media(max-width:470px){footer{gap:2px}button{padding:8px 6px}strong{font-size:10px}i{display:none}}@media(max-width:350px){footer{flex-wrap:wrap;justify-content:center;max-width:260px}}
</style>
<section hidden><label>Starting state<select aria-label="Starting state"></select></label><label>Test role<select aria-label="Test role"><option>Editor</option><option>Viewer</option></select></label><label>Latency<select aria-label="Latency"><option value="0">Instant</option><option value="400">400 ms</option><option value="1500">1.5 s</option></select></label><label>Force HTTP 503<input type="checkbox"></label></section>
<footer><i></i><strong>Demo mode — simulated backend</strong><button>Controls</button><button>Reset demo</button></footer>`;
  const [states, role, delay] = shadow.querySelectorAll("select");
  for (const name of Object.keys(c.scenarios))
    states.add(new Option(name, name, false, scenario === name));
  const [toggle, button] = shadow.querySelectorAll("button");
  const section = shadow.querySelector("section")!;
  toggle.onclick = () => {
    section.hidden = !section.hidden;
  };
  button.onclick = () => reset(states.value);
  states.onchange = () => reset(states.value);
  return { role, delay, fail: shadow.querySelector("input")! };
}
export async function start(c: Config, revision: string) {
  if (!navigator.serviceWorker || !isSecureContext)
    throw Error("Use HTTPS or localhost with service workers enabled");
  const db = await openDB("democapsule:" + base.pathname + revision, 1, {
    upgrade(db) {
      db.createObjectStore("state");
    },
  });
  const first = Object.keys(c.scenarios)[0];
  const state = (name: string) => ({ name, tables: initial(c, name) });
  const tx = db.transaction("state", "readwrite");
  let current = await tx.store.get("data");
  if (!current) {
    current = state(first);
    await tx.store.put(current, "data");
  }
  await tx.done;
  const controls = panel(c, current.name, async (name) => {
    await db.put("state", state(name), "data");
    location.reload();
  });
  const worker = setupWorker(
    http.all("*", async ({ request }) => {
      if (request.destination) return passthrough();
      const url = new URL(request.url);
      if (url.origin !== location.origin)
        return Response.json(
          { error: "External connection blocked" },
          { status: 403 },
        );
      if (url.href.startsWith(new URL("assets/", base).href))
        return passthrough();
      if (url.href.startsWith(prefix.href))
        url.pathname = url.pathname.slice(prefix.pathname.length - 1);
      if (controls.fail.checked)
        return Response.json(
          { error: "Simulated API outage" },
          { status: 503 },
        );
      if (controls.delay.value !== "0")
        await new Promise((r) => setTimeout(r, Number(controls.delay.value)));
      const input = await request.json().catch(() => undefined);
      const t = db.transaction("state", "readwrite");
      const data: { name: string; tables: Tables } = await t.store.get("data");
      const result = route(
        c,
        data.tables,
        request.method,
        url,
        input,
        controls.role.value === "Viewer",
      );
      if (request.method !== "GET" && result.status < 300)
        await t.store.put(data, "data");
      await t.done;
      return new Response(
        [204, 205, 304].includes(result.status)
          ? null
          : JSON.stringify(result.body),
        {
          status: result.status,
          headers: {
            "Content-Type": "application/json",
            ...(result.total === undefined
              ? {}
              : { "X-Total-Count": String(result.total) }),
          },
        },
      );
    }),
  );
  await worker.start({
    quiet: true,
    onUnhandledRequest: "bypass",
    serviceWorker: {
      url: new URL("mockServiceWorker.js", base).href,
      options: { scope: base.pathname },
    },
  });
  if (!navigator.serviceWorker.controller)
    throw Error("Worker did not take control. Reload this page.");
  // Every application fetch targets the static demo directory, even if the worker goes away.
  const send = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const req = new Request(input, init);
    const dest = new URL(req.url);
    if (dest.origin !== location.origin) {
      window.dispatchEvent(new Event("democapsule:blocked"));
      return Response.json(
        { error: "External connection blocked" },
        { status: 403 },
      );
    }
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    return send(prefix.href + dest.pathname.slice(1) + dest.search, {
      headers,
      method: req.method,
      credentials: "omit",
      redirect: "error",
      signal: req.signal,
      body: req.body ? await req.arrayBuffer() : undefined,
    });
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    this: XMLHttpRequest,
    method: string,
    target: string | URL,
    async: boolean = true,
  ) {
    const dest = new URL(target, location.href);
    if (dest.origin !== location.origin) {
      window.dispatchEvent(new Event("democapsule:blocked"));
      throw Error("External connection blocked");
    }
    open.call(
      this,
      method,
      prefix.href + dest.pathname.slice(1) + dest.search,
      async,
      null,
      null,
    );
  };
  document.documentElement.dataset.capsule = "ready";
}
