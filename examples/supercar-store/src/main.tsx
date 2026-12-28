import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import {
  RotateCcw,
  Move3d,
  Check,
  ArrowUpRight,
  ShoppingBag,
  Sun,
  Moon,
} from "lucide-react";
import { studio } from "./roadster.js";
import "./style.css";
const paints: Record<string, string> = {
  Ember: "#fd490c",
  Glacier: "#d9e2e3",
  Ion: "#a6cafe",
  Cobalt: "#234cca",
  Citron: "#d4f537",
  Carbon: "#232429",
};
type Order = {
  id: string;
  color: string;
  wheels: string;
  trim: string;
  total: number;
};
function money(n: number) {
  return "$" + n.toLocaleString("en-US");
}
function Store() {
  const [color, paint] = useState("Ember"),
    [wheels, rims] = useState("Aero"),
    [trim, pack] = useState("Touring"),
    [orders, set] = useState<Order[]>([]),
    [message, notify] = useState(""),
    [busy, wait] = useState(false),
    [dark, toggle] = useState(false),
    [unavailable, warn] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const car = useRef<ReturnType<typeof studio> | null>(null);
  const total =
    148000 +
    (trim === "Track" ? 18500 : 0) +
    (wheels === "Graphite" ? 3200 : 0) +
    (["Ion", "Citron"].includes(color) ? 1800 : 0);
  async function load(post = false) {
    wait(true);
    notify("");
    try {
      const res = await fetch(
        "/api/orders",
        post
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ color, wheels, trim, total }),
            }
          : {},
      );
      const value = await res.json();
      if (!res.ok) throw Error(value.error);
      set((old) => (post ? [...old, value] : value));
    } catch (e) {
      notify(String(e));
    } finally {
      wait(false);
    }
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: Create one renderer and issue one initial GET on mount.
  useEffect(() => {
    void load();
    try {
      car.current = studio(canvas.current!);
    } catch {
      warn(true);
    }
    return () => car.current?.dispose();
  }, []);
  useEffect(
    () =>
      car.current?.update(
        paints[color],
        wheels === "Graphite",
        trim === "Track",
      ),
    [color, wheels, trim],
  );
  return (
    <main className={dark ? "dark" : ""}>
      <header>
        <b>
          <i />
          ARCA
        </b>
        <span> /　 CONFIGURATOR</span>
        <button
          type="button"
          aria-label="Toggle theme"
          onClick={() => toggle(!dark)}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        <ShoppingBag />
        {orders.length}
      </header>
      {import.meta.env.DEV && (
        <div className="live">Local API connected · {orders.length} orders</div>
      )}
      <article>
        <section>
          <div className="title">
            <small>01　 /　 ROAD SERIES</small>
            <h1>
              Arca <em>R1</em>
            </h1>
          </div>
          <canvas aria-label="3D model of Arca R1" ref={canvas} />
          {unavailable && <p role="alert">Enable WebGL 2 to see your car.</p>}
          <div className="rotate">
            <Move3d />
            Drag to rotate
            <button
              type="button"
              aria-label="Reset camera"
              onClick={() => car.current?.reset()}
            >
              <RotateCcw />
            </button>
          </div>
          <div className="spec">
            {[
              ["Power", trim === "Track" ? 780 : 690, "hp"],
              ["0–60 mph", trim === "Track" ? 2.6 : 2.9, "s"],
              ["Top speed", trim === "Track" ? 216 : 204, "mph"],
            ].map(([label, n, unit]) => (
              <div key={label}>
                <small>{label}</small>
                {n} <span>{unit}</span>
              </div>
            ))}
          </div>
        </section>
        <aside>
          <h2>Make it yours</h2>
          <h3>
            Exterior{" "}
            <span>
              {color} {["Ion", "Citron"].includes(color) ? " +$1,800" : ""}
            </span>
          </h3>
          <div className="swatches">
            {Object.entries(paints).map(([name, value]) => (
              <button
                type="button"
                key={name}
                title={name}
                aria-label={name}
                aria-pressed={color === name}
                style={{ backgroundColor: value }}
                onClick={() => paint(name)}
              />
            ))}
          </div>
          {[
            {
              label: "Wheels",
              text: ["Aero", "Graphite"],
              value: wheels,
              change: rims,
              cost: 3200,
            },
            {
              label: "Equipment",
              text: ["Touring", "Track"],
              value: trim,
              change: pack,
              cost: 18500,
            },
          ].map(({ label, text, value, change, cost }) => (
            <div key={label}>
              <h3>{label}</h3>
              <div className="options">
                {text.map((name, i) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={name === value}
                    onClick={() => change(name)}
                  >
                    {name}
                    <span>{i ? "+" + money(cost) : "Included"}</span>
                    {name === value && <Check />}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <h3 className="sum">
            Total <strong>{money(total)}</strong>
          </h3>
          <button
            type="button"
            className="order"
            disabled={busy}
            onClick={() => load(true)}
          >
            Place test order <ArrowUpRight />
          </button>
          <small>No payment or personal details</small>
          {message && (
            <p role="alert">
              {message}{" "}
              <button type="button" onClick={() => load()}>
                Retry
              </button>
            </p>
          )}
          {orders
            .slice()
            .reverse()
            .map((o) => (
              <div key={o.id} className="receipt">
                <Check /> Order #{o.id} · {o.color} / {o.wheels} / {o.trim} ·{" "}
                {money(o.total)}
              </div>
            ))}
        </aside>
      </article>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Store />);
