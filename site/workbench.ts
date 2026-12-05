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
  const defaultLabels = new Map(
    tabs.map(tab => {
      const panel = document.getElementById(tab.getAttribute("aria-controls")!)!;
      return [panel, panel.getAttribute("aria-labelledby") ?? ""];
    }),
  );
  let current = 0;
  function show(index: number) {
    current = index;
    tabs.forEach((tab, i) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls")!)!;
      panel.hidden = compact.matches && index !== i;
      if (compact.matches) {
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", tab.id);
      } else {
        panel.removeAttribute("role");
        const defaultLabelledBy = defaultLabels.get(panel);
        if (defaultLabelledBy) panel.setAttribute("aria-labelledby", defaultLabelledBy);
        else panel.removeAttribute("aria-labelledby");
      }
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
  const statusRegion = document.getElementById("workbench-status");
  function announce(message: string) {
    if (!statusRegion) return;
    statusRegion.textContent = "";
    statusRegion.textContent = message;
  }
  const showTab = bindTabs();
  mountRun(run, announce);

  const listbox = document.createElement("div");
  listbox.className = "element-list";
  listbox.setAttribute("role", "listbox");
  listbox.setAttribute("aria-label", "Elements");
  index.append(listbox);

  const items: HTMLButtonElement[] = [];

  function select(
    name: Example,
    options?: { focusOption?: boolean; announce?: boolean },
  ) {
    const inRun = run.querySelector("orc-" + name) !== null;
    run.hidden = !inRun;
    example.hidden = inRun;
    if (!inRun) mountExample(example, name);
    document.getElementById("example-title")!.textContent = inRun
      ? "New run, built from nine Orc elements."
      : "orc-" + name;
    renderSource(inRun ? runMarkup : examples[name], name);
    let activeItem: HTMLButtonElement | undefined;
    for (const item of items) {
      const active = item.value === name;
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
      if (active) activeItem = item;
    }
    picker.value = name;
    if (options?.focusOption && activeItem) {
      activeItem.scrollIntoView?.({ block: "nearest" });
      activeItem.focus();
    }
    if (options?.announce) {
      announce(inRun ? "Showing orc-" + name + " in New run demo" : "Showing orc-" + name);
    }
  }

  for (const [group, names] of Object.entries(groups)) {
    const groupId = "group-" + group.toLowerCase();
    const groupEl = document.createElement("div");
    groupEl.className = "element-group";
    groupEl.setAttribute("role", "group");
    groupEl.setAttribute("aria-labelledby", groupId);

    const heading = document.createElement("div");
    heading.className = "group-label";
    heading.id = groupId;
    heading.setAttribute("role", "presentation");
    heading.textContent = group;
    groupEl.append(heading);

    for (const name of names) {
      const item = document.createElement("button");
      item.type = "button";
      item.setAttribute("role", "option");
      item.textContent = "orc-" + name;
      item.value = name;
      item.onclick = () => select(name);
      groupEl.append(item);
      items.push(item);

      const option = document.createElement("option");
      option.textContent = item.textContent;
      option.value = name;
      option.selected = name === "textarea";
      picker.append(option);
    }
    listbox.append(groupEl);
  }

  let typeBuffer = "";
  let typeTimer: ReturnType<typeof setTimeout> | undefined;

  function findMatch(query: string, startIndex: number): number {
    for (let offset = 0; offset < items.length; offset += 1) {
      const idx = (startIndex + offset) % items.length;
      const item = items[idx]!;
      if (
        item.value.toLowerCase().startsWith(query) ||
        (item.textContent ?? "").toLowerCase().startsWith(query)
      ) {
        return idx;
      }
    }
    return -1;
  }

  listbox.addEventListener("keydown", event => {
    const currentIndex = items.indexOf(event.target as HTMLButtonElement);
    if (currentIndex < 0) return;

    let nextIndex: number | undefined;
    switch (event.key) {
      case "ArrowDown":
        nextIndex = (currentIndex + 1) % items.length;
        break;
      case "ArrowUp":
        nextIndex = (currentIndex - 1 + items.length) % items.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = items.length - 1;
        break;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      select(items[nextIndex]!.value as Example, { focusOption: true });
      return;
    }

    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key.length === 1 &&
      /\S/.test(event.key)
    ) {
      const ch = event.key.toLowerCase();
      clearTimeout(typeTimer);
      typeTimer = setTimeout(() => {
        typeBuffer = "";
      }, 500);

      let matchIndex: number;
      if (typeBuffer === ch) {
        matchIndex = findMatch(ch, currentIndex + 1);
      } else {
        typeBuffer += ch;
        const start = typeBuffer.length === 1 ? currentIndex + 1 : currentIndex;
        matchIndex = findMatch(typeBuffer, start);
      }

      if (matchIndex >= 0) {
        event.preventDefault();
        select(items[matchIndex]!.value as Example, { focusOption: true });
      }
    }
  });

  picker.syncCustomSelect();
  picker.addEventListener("change", () => select(picker.value as Example, { announce: true }));
  select("textarea");

  for (const name of Object.keys(examples) as Example[]) {
    const row = document.createElement("div");
    row.className = "row";
    const link = document.createElement("a");
    link.href = "#preview";
    const hint = document.createElement("span");
    hint.className = "sr-only";
    hint.textContent = " — inspect in workbench";
    link.append("<orc-" + name + ">", hint);
    link.onclick = event => {
      event.preventDefault();
      select(name, { announce: true });
      showTab(0);
      const title = document.getElementById("example-title");
      title?.scrollIntoView?.({ block: "nearest" });
      title?.focus();
    };
    const sample = document.createElement("div");
    sample.className = "sample";
    mountExample(sample, name);
    row.append(link, sample);
    catalogue.append(row);
  }
}
