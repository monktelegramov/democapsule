const get = (s) => document.querySelector(s);
const buttons = document.querySelectorAll("[data-app]");
for (const button of buttons)
  button.onclick = () => {
    const path = "./" + button.dataset.app + "/";
    if (button.getAttribute("aria-pressed") === "true") return;
    for (const b of buttons)
      b.setAttribute("aria-pressed", String(b === button));
    get("iframe").src = path;
    get("#open").href = get("#expand").href = path;
    get("#open").textContent =
      button === buttons[0] ? "Try the board　↗" : "Build your car　↗";
  };
get("#theme").onclick = () => document.body.classList.toggle("light");
get("#watch").onclick = () => {
  get("dialog").showModal();
  get("video").play();
};
get("#close").onclick = () => get("dialog").close();
get("dialog").onclose = () => get("video").pause();
get("#copy").onclick = async (e) => {
  const button = e.currentTarget;
  try {
    await navigator.clipboard.writeText(get("pre").textContent);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Select text to copy";
  }
  setTimeout(() => {
    button.textContent = "Copy";
  }, 2000);
};
