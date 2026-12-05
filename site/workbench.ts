import type { OrcSelect } from "../src/define";
import { examples, groups, mountExample, mountRun, runMarkup, type Example } from "./examples";

// Tokenise only the static examples. Values entered in the demo never enter the source.
function renderSource(markup: string, name: Example) {
  const code = document.querySelector("#source code")!;
  const tag = "orc-" + name;
  const opening = new RegExp("<" + tag + "(?:\\s|>)");
  const lines = markup.split("\n");
  let selected = false;
  const nodes = lines.map((line, index) => {
    const row = document.createElement("span");
    row.className = "line";
    if (opening.test(line)) selected = true;
    if (selected) row.classList.add("highlight");
    if (line.includes("</" + tag + ">")) selected = false;

    for (const part of line.split(/(<\/?[\w-]+|[\w-]+(?==)|"[^"]*")/)) {
      const kind = part.startsWith("<") ? "tag" : part.startsWith('"') ? "value" :
        /^[\w-]+$/.test(part) ? "attribute" : "";
      if (kind) {
        const token = document.createElement("span");
        token.className = kind;
        token.textContent = part;
        row.append(token);
      } else {
        row.append(part);
      }
    }
    if (index < lines.length - 1) row.append("\n");
    return row;
  });
  code.replaceChildren(...nodes);
  document.querySelector("#copy-source")!.setAttribute("value", markup);
}

function bindTabs() {
  const compact = window.matchMedia("(max-width: 1100px)");
  const tabs = [...document.querySelectorAll<HTMLButtonElement>(".mobile-controls [role=tab]")];
  let current = 0;
  function show(index: number) {
    current = index;
    tabs.forEach((tab, i) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls")!)!;
      panel.hidden = compact.matches && index !== i;
      if (compact.matches) panel.setAttribute("role", "tabpanel");
      else panel.removeAttribute("role");
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => show(index);
    tab.onkeydown = event => {
      const keys: Record<string, number> = {
        ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1,
      };
      const next = keys[event.key];
      if (next === undefined) return;
      event.preventDefault();
      show(next);
      tabs[next].focus();
    };
  });
  compact.addEventListener("change", () => show(current));
  show(0);
  return show;
}

export function initWorkbench() {
  const index = document.querySelector("aside")!;
  const picker = document.querySelector<OrcSelect>("#picker")!;
  const run = document.getElementById("run")!;
  const example = document.getElementById("example")!;
  const catalogue = document.getElementById("catalogue")!;
  const showTab = bindTabs();
  mountRun(run);

  function select(name: Example) {
    const inRun = run.querySelector("orc-" + name) !== null;
    run.hidden = !inRun;
    example.hidden = inRun;
    if (!inRun) mountExample(example, name);
    document.getElementById("example-title")!.textContent = inRun
      ? "New run, built from nine Orc elements."
      : "orc-" + name;
    renderSource(inRun ? runMarkup : examples[name], name);
    for (const item of index.querySelectorAll("button")) {
      item.setAttribute("aria-pressed", String(item.value === name));
    }
    picker.value = name;
  }

  for (const [group, names] of Object.entries(groups)) {
    const heading = document.createElement("h2");
    heading.textContent = group;
    index.append(heading);
    for (const name of names) {
      const item = document.createElement("button");
      item.textContent = "orc-" + name;
      item.value = name;
      item.onclick = () => select(name);
      index.append(item);
      const option = document.createElement("option");
      option.textContent = item.textContent;
      option.value = name;
      option.selected = name === "textarea";
      picker.append(option);
    }
  }
  picker.syncCustomSelect();
  picker.addEventListener("change", () => select(picker.value as Example));
  select("textarea");

  for (const name of Object.keys(examples) as Example[]) {
    const row = document.createElement("div");
    row.className = "row";
    const link = document.createElement("a");
    link.href = "#main";
    link.textContent = "<orc-" + name + ">";
    link.onclick = () => {
      select(name);
      showTab(0);
    };
    const sample = document.createElement("div");
    sample.className = "sample";
    mountExample(sample, name);
    row.append(link, sample);
    catalogue.append(row);
  }
}
