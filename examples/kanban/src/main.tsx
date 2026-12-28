import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Asterisk,
  ChevronRight,
  Sun,
  Moon,
  Plus,
  Search,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Contrast,
  Columns3,
  List,
  SlidersHorizontal,
  X,
  Trash2,
  ArrowUp,
  ArrowDown,
  Minus,
  Users,
} from "lucide-react";
import "./style.css";
type Task = {
  id: string;
  title: string;
  status: string;
  tag: string;
  owner: string;
  priority: string;
};
const choices = {
  status: ["Backlog", "In progress", "Review", "Done"],
  tag: ["Design", "Research", "Content", "Product"],
  owner: ["Mia", "Sam", "Leo"],
  priority: ["Low", "Medium", "High"],
};
const symbols = [CircleDashed, Contrast, CircleDot, CheckCircle2];
function cover(n: string) {
  return (
    <svg
      aria-hidden="true"
      className={"art a" + n}
      viewBox="0 0 300 110"
      preserveAspectRatio="xMidYMid slice"
    >
      {n === "1" ? (
        <>
          <circle cx="206" cy="38" r="24" fill="#ffffb6" />
          {["#ffac69", "#ff714b", "#c5484e", "#6e3253", "#292343"].map(
            (fill, i) => (
              <path
                key={fill}
                fill={fill}
                d={`M-20 ${37 + i * 16} Q54 ${-6 + i * 33} 146 ${62 + i * 10} T340 ${28 + i * 17} V150 H-20Z`}
              />
            ),
          )}
        </>
      ) : (
        Array.from({ length: 24 }, (_, i) => (
          <ellipse
            // biome-ignore lint/suspicious/noArrayIndexKey: Fixed decorative paths never reorder.
            key={i}
            cx={100 + i * 4}
            cy="55"
            rx="98"
            ry="43"
            fill="none"
            stroke={n === "4" ? "#d1ff96" : "#fbecff"}
            strokeWidth="2"
            transform={`rotate(${i * 5 - 60} ${100 + i * 4} 55)`}
          />
        ))
      )}
    </svg>
  );
}
function Board() {
  const [tasks, set] = useState<Task[]>([]),
    [error, fail] = useState(""),
    [edit, select] = useState<Task>(),
    [q, search] = useState(""),
    [filter, by] = useState(""),
    [dark, theme] = useState(false),
    [list, view] = useState(false),
    [busy, wait] = useState(false),
    [over, hover] = useState("");
  async function api(method = "GET", id = "", data?: Partial<Task>) {
    wait(true);
    fail("");
    try {
      const r = await fetch("/api/tasks" + (id ? "/" + id : ""), {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!r.ok) throw Error((await r.json()).error);
      const v = method === "DELETE" ? null : await r.json();
      set((prev) =>
        method === "GET"
          ? v
          : method === "POST"
            ? [v, ...prev]
            : method === "DELETE"
              ? prev.filter((t) => t.id !== id)
              : prev.map((t) => (t.id === id ? v : t)),
      );
      select(undefined);
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: Fetch the initial snapshot once on mount.
  useEffect(() => {
    void api();
  }, []);
  function add(status = "Backlog") {
    select({
      title: "",
      status,
      id: "",
      tag: "Design",
      owner: "Mia",
      priority: "Medium",
    });
  }
  return (
    <main className={dark ? "dark" : ""}>
      <header>
        <b>
          <Asterisk size={32} strokeWidth={3} />
          Forma
        </b>
        <span>/</span>
        <Users size={16} /> Studio <ChevronRight size={14} />{" "}
        <strong>Launch</strong>
        <button
          type="button"
          className="theme"
          aria-label="Toggle theme"
          onClick={() => theme(!dark)}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        <div className="avatar Mia">M</div>
      </header>
      <div className="space">
        <div className="top">
          <div>
            <small>PRODUCT TEAM　 /　 Q3</small>
            <h1>Launch board</h1>
          </div>
          <button type="button" className="primary" onClick={() => add()}>
            <Plus /> New task
          </button>
        </div>
        <nav>
          <button
            type="button"
            className={!list ? "active" : ""}
            onClick={() => view(false)}
          >
            <Columns3 /> Board
          </button>
          <button
            type="button"
            className={list ? "active" : ""}
            onClick={() => view(true)}
          >
            <List /> List
          </button>
          <label>
            <Search />
            <input
              placeholder="Search tasks"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label>
            <SlidersHorizontal />
            <select
              aria-label="Filter by owner"
              onChange={(e) => by(e.target.value)}
            >
              <option value="">All owners</option>
              {choices.owner.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </nav>
        {error && !edit && (
          <p role="alert">
            {error}{" "}
            <button type="button" onClick={() => api()}>
              Refresh
            </button>
          </p>
        )}
        <div className={list ? "list" : "board"}>
          {choices.status.map((s, i) => {
            const Icon = symbols[i];
            const rows = tasks.filter(
              (t) =>
                t.status === s &&
                (!filter || t.owner === filter) &&
                [t.title, t.tag, t.owner]
                  .join(" ")
                  .toLowerCase()
                  .includes(q.toLowerCase()),
            );
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: Drag target supplements the keyboard-accessible status selector.
              <section
                key={s}
                data-lane={s}
                className={over === s ? "over" : ""}
                onDragOver={(e) => {
                  e.preventDefault();
                  hover(s);
                }}
                onDragLeave={() => hover("")}
                onDrop={(e) => {
                  e.preventDefault();
                  hover("");
                  const id = e.dataTransfer.getData("text/plain");
                  if (tasks.some((t) => t.id === id))
                    void api("PATCH", id, { status: s });
                }}
              >
                <h2>
                  <Icon
                    color={["#95949d", "#ee9934", "#8774e7", "#32ad7f"][i]}
                  />
                  {s}
                  <em>{rows.length}</em>
                  <button
                    type="button"
                    aria-label={"Add to " + s}
                    onClick={() => add(s)}
                  >
                    <Plus />
                  </button>
                </h2>
                {rows.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    className="task"
                    draggable
                    onDragEnd={() => hover("")}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", t.id)
                    }
                    onClick={() => select(t)}
                  >
                    {!list && ["1", "4", "8"].includes(t.id) && cover(t.id)}
                    <span className={"tag " + t.tag}>{t.tag}</span>
                    <strong>{t.title}</strong>
                    <span className="meta">
                      <span className={t.priority}>
                        {t.priority === "High" ? (
                          <ArrowUp />
                        ) : t.priority === "Low" ? (
                          <ArrowDown />
                        ) : (
                          <Minus />
                        )}
                        {t.priority}
                      </span>{" "}
                      <small>FRM-{100 + Number(t.id)}</small>
                      <span className={"avatar " + t.owner} title={t.owner}>
                        {t.owner[0]}
                      </span>
                    </span>
                  </button>
                ))}
                {!rows.length && (
                  <button
                    type="button"
                    className="empty"
                    onClick={() => add(s)}
                  >
                    <Plus />
                    Add a task
                  </button>
                )}
              </section>
            );
          })}
        </div>
      </div>
      {edit && (
        <div className="shade">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (edit.title.trim())
                void api(edit.id ? "PATCH" : "POST", edit.id, edit);
            }}
          >
            <h2>
              {edit.id ? "Edit task" : "New task"}
              <button
                type="button"
                aria-label="Close"
                onClick={() => select(undefined)}
              >
                <X />
              </button>
            </h2>
            <input
              required
              aria-label="Task title"
              placeholder="Task title"
              value={edit.title}
              onChange={(e) => select({ ...edit, title: e.target.value })}
            />
            {Object.entries(choices).map(([field, options]) => (
              <label key={field}>
                {field}
                <select
                  value={edit[field as keyof Task]}
                  onChange={(e) => select({ ...edit, [field]: e.target.value })}
                >
                  {options.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            ))}
            {error && <p role="alert">{error}</p>}
            <footer>
              {edit.id && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => api("DELETE", edit.id)}
                >
                  <Trash2 />
                  Delete
                </button>
              )}
              <button
                disabled={busy || !edit.title.trim()}
                className="primary"
                type="submit"
              >
                Save task
              </button>
            </footer>
          </form>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Board />);
