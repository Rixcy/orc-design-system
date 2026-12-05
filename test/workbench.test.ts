import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { defineOrcElements, type OrcSelect } from "../src/define";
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

it("places catalogue button status text on the left on desktop and resets below 760px", () => {
  load(1440);
  const rows = [...document.querySelectorAll<HTMLElement>("#catalogue .row")];
  const buttonRow = rows.find(row => row.querySelector("a")?.textContent === "<orc-button>")!;
  const splitRow = rows.find(row => row.querySelector("a")?.textContent === "<orc-split-button>")!;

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
