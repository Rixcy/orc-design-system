import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { defineOrcElements, type OrcSelect } from "../src/define";
import { examples } from "../site/examples";
import { initWorkbench } from "../site/workbench";

const html = readFileSync("site/index.html", "utf8");
defineOrcElements();

function load(width: number) {
  Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
  document.body.innerHTML = html.slice(html.indexOf("<main"), html.indexOf("</main>") + 7);
  initWorkbench();
}

it("pairs every registered element with a live example and copyable source", () => {
  load(1440);
  const define = vi.fn();
  const registry = Object.create(customElements, {
    get: { value: () => undefined },
    define: { value: define },
  });
  defineOrcElements(registry);
  const registered = define.mock.calls.map(([tag]) => tag);
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("aside button")];
  expect(buttons.map(button => button.textContent).sort()).toEqual(registered.sort());
  for (const button of buttons) {
    button.click();
    const name = button.textContent!;
    expect(document.querySelector(`#preview .stage:not([hidden]) ${name}`), name).toBeTruthy();
    expect(document.querySelector("#source .highlight")?.textContent, name).toContain("<" + name);
    expect(document.querySelector("#copy-source")?.getAttribute("value")).toBe(
      document.querySelector("#source code")?.textContent,
    );
  }
});

it("keeps the draft private across selections and clears it on cancel", () => {
  load(1440);
  const task = document.querySelector("orc-textarea")!;
  task.value = "<private draft>";
  document.querySelector<HTMLButtonElement>('aside [value="tabs"]')!.click();
  document.querySelector<HTMLButtonElement>('aside [value="textarea"]')!.click();
  expect(task.value).toBe("<private draft>");
  expect(document.querySelector("#copy-source")?.getAttribute("value")).not.toContain("private draft");
  const [cancel, start] = document.querySelectorAll<HTMLElement>("#run .actions orc-button");
  start.click();
  expect(document.querySelector("orc-stepper")?.getAttribute("current")).toBe("Build");
  cancel.click();
  expect(document.querySelector("orc-stepper")?.getAttribute("current")).toBe("Plan");
  expect(document.querySelector("orc-textarea")!.value).toBe("");
});

it("updates the mobile source while keeping the active tab", () => {
  load(390);
  const picker = document.querySelector<OrcSelect>("#picker")!;
  expect(picker.value).toBe("textarea");
  document.getElementById("source-tab")!.click();
  picker.value = "menu";
  picker.dispatchEvent(new Event("change"));
  expect(document.getElementById("preview")!.hidden).toBe(true);
  expect(document.getElementById("source")!.hidden).toBe(false);
  expect(document.querySelector("#source code")!.textContent).toContain("<orc-menu");
  document.getElementById("preview-tab")!.click();
  expect(document.getElementById("source")!.hidden).toBe(true);
});

it("exposes grouped listbox semantics and roving tabindex in the left menu", () => {
  load(1440);
  const aside = document.querySelector("aside")!;
  expect(aside.querySelector("h2")).toBeNull();
  const listbox = aside.querySelector('[role="listbox"]')!;
  expect(listbox).toBeTruthy();
  const groups = [...listbox.querySelectorAll('[role="group"]')];
  expect(groups.length).toBe(4);
  const options = [...listbox.querySelectorAll<HTMLButtonElement>('[role="option"]')];
  expect(options.length).toBe(Object.keys(examples).length);
  expect(options.filter(o => o.tabIndex === 0).map(o => o.value)).toEqual(["textarea"]);
  expect(options.filter(o => o.tabIndex === -1).length).toBe(options.length - 1);
  expect(options.every(o => !o.hasAttribute("aria-pressed"))).toBe(true);
  expect(options.find(o => o.value === "textarea")?.getAttribute("aria-selected")).toBe("true");
});

it("navigates the left menu with arrow keys, Home, End, and type-ahead", () => {
  load(1440);
  const options = [...document.querySelectorAll<HTMLButtonElement>('aside [role="option"]')];
  const press = (key: string) => {
    const active = document.activeElement as HTMLElement;
    active.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  };

  // Start on textarea (index 5); ArrowUp crosses into Actions (split-button, index 3 -> input is 4, wait: button(0), copy-button(1), icon-button(2), split-button(3), input(4), textarea(5))
  const textareaOpt = options.find(o => o.value === "textarea")!;
  textareaOpt.focus();
  press("ArrowUp");
  expect((document.activeElement as HTMLButtonElement).value).toBe("input");
  press("ArrowUp");
  expect((document.activeElement as HTMLButtonElement).value).toBe("split-button");
  expect(document.getElementById("example-title")?.textContent).toBe("orc-split-button");

  // Home / End wrapping
  press("Home");
  expect((document.activeElement as HTMLButtonElement).value).toBe("button");
  press("ArrowUp");
  expect((document.activeElement as HTMLButtonElement).value).toBe("dialog");
  press("ArrowDown");
  expect((document.activeElement as HTMLButtonElement).value).toBe("button");
  press("End");
  expect((document.activeElement as HTMLButtonElement).value).toBe("dialog");

  // Type-ahead: repeated single letter cycles, multi-letter narrows
  press("s");
  expect((document.activeElement as HTMLButtonElement).value).toBe("split-button");
  press("s");
  expect((document.activeElement as HTMLButtonElement).value).toBe("select");
  press("s");
  expect((document.activeElement as HTMLButtonElement).value).toBe("switch");

  vi.useFakeTimers();
  vi.advanceTimersByTime(600);
  press("s");
  press("t");
  expect((document.activeElement as HTMLButtonElement).value).toBe("status-dot");
  vi.useRealTimers();
});

it("moves focus to the preview title from catalogue links and announces changes", () => {
  load(1440);
  const link = document.querySelector<HTMLAnchorElement>("#catalogue .row a")!;
  link.click();
  const title = document.getElementById("example-title")!;
  expect(document.activeElement).toBe(title);
  expect(document.getElementById("workbench-status")?.textContent).toContain("Showing orc-");
});

it("toggles mobile tabpanel semantics cleanly and labels Copy HTML", () => {
  const listeners: Array<() => void> = [];
  let matches = true;
  const origMatchMedia = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation(() => ({
    get matches() { return matches; },
    media: "(max-width: 1100px)",
    addEventListener: (_: string, cb: () => void) => { listeners.push(cb); },
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;

  try {
    load(390);
    const previewTab = document.getElementById("preview-tab") as HTMLButtonElement;
    const sourceTab = document.getElementById("source-tab") as HTMLButtonElement;
    expect(previewTab.type).toBe("button");
    expect(sourceTab.type).toBe("button");

    const preview = document.getElementById("preview")!;
    const source = document.getElementById("source")!;
    expect(preview.getAttribute("role")).toBe("tabpanel");
    expect(preview.getAttribute("aria-labelledby")).toBe("preview-tab");
    expect(source.getAttribute("aria-labelledby")).toBe("source-tab");

    matches = false;
    for (const cb of listeners) cb();
    expect(preview.hasAttribute("role")).toBe(false);
    expect(preview.getAttribute("aria-labelledby")).toBe("example-title");
    expect(source.getAttribute("aria-labelledby")).toBe("source-title");
  } finally {
    window.matchMedia = origMatchMedia;
  }

  expect(document.getElementById("copy-source")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Copy HTML");
});

it("announces demo resets and hides decorative status dots from AT", () => {
  load(1440);
  const [cancel] = document.querySelectorAll<HTMLElement>("#run .actions orc-button");
  cancel.click();
  expect(document.getElementById("workbench-status")?.textContent).toBe("Demo reset");

  const dots = [...document.querySelectorAll("orc-status-dot")];
  expect(dots.length).toBeGreaterThan(0);
  expect(dots.every(d => d.getAttribute("aria-hidden") === "true" && !d.hasAttribute("label"))).toBe(true);
});

it("places catalogue button status text on the left on desktop and resets below 760px", () => {
  load(1440);
  const rows = [...document.querySelectorAll<HTMLElement>("#catalogue .row")];
  const buttonRow = rows.find(row => row.querySelector("a")?.firstChild?.textContent === "<orc-button>")!;
  const splitRow = rows.find(row => row.querySelector("a")?.firstChild?.textContent === "<orc-split-button>")!;

  buttonRow.querySelector<HTMLElement>("orc-button:not([variant])")!.click();
  expect(buttonRow.querySelector(".sample output")?.textContent).toBe("Checks passed");

  buttonRow.querySelector<HTMLElement>('orc-button[variant="ghost"]')!.click();
  expect(buttonRow.querySelector(".sample output")?.textContent).toBe("Cancelled");

  splitRow.querySelector<HTMLElement>("orc-button")!.click();
  expect(splitRow.querySelector(".sample output")?.textContent).toBe("Checks passed");

  const css = readFileSync("site/site.css", "utf8");
  expect(css).toMatch(/\.sample output\s*\{\s*order:\s*-1;\s*\}/);
  expect(css).toMatch(/@media\s*\(max-width:\s*760px\)\s*\{[\s\S]*\.sample output\s*\{\s*order:\s*0;\s*\}/);
});

it("draws link hover lines with transform only, and only when motion is allowed", () => {
  const css = readFileSync("site/site.css", "utf8");
  expect(css).not.toMatch(/text-decoration:\s*underline/);
  expect(css).toMatch(/::after\s*\{[^}]*height:\s*2px;[^}]*transform:\s*scaleX\(0\);/);
  expect(css).toMatch(/:hover::after\s*\{\s*transform:\s*scaleX\(1\);/);
  expect(css).toMatch(/\.reference a\s*\{[^}]*--link-line:\s*currentColor;/);
  // The brand lockup keeps no hover line.
  expect(css).toMatch(/a:not\(\.brand, \.skip, \[role\^=menuitem\]\)::after/);
  const transitions = css.match(/transition:[^;]+;/g) ?? [];
  const motionBlock = css.match(/@media \(prefers-reduced-motion: no-preference\) \{[^@]*?\n\}/)?.[0] ?? "";
  for (const transition of transitions) expect(motionBlock).toContain(transition);
});

it("lets the reader toggle a pin and undo a toast action in the live preview", () => {
  load(1440);
  const choose = (name: string) => document.querySelector<HTMLButtonElement>(`aside [value="${name}"]`)!.click();
  choose("tooltip");
  const pin = document.querySelector("#example")!.querySelector("orc-icon-button")!;
  pin.click();
  expect(pin.pressed).toBe(true);
  choose("toast-stack");
  const preview = document.querySelector("#example")!;
  preview.querySelector("orc-button")!.click();
  const stack = preview.querySelector("orc-toast-stack")!.shadowRoot!;
  expect(stack.querySelector("strong")!.textContent).toBe("Run archived");
  stack.querySelector("button")!.click();
  expect(stack.querySelector("strong")!.textContent).toBe("Run restored");
  choose("range");
});
