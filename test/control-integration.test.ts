import { afterEach, expect, it, vi } from "vitest";
import { defineOrcElements } from "../src/define";

defineOrcElements();
afterEach(() => document.body.replaceChildren());

function formWithOptions(multiple = false) {
  document.body.innerHTML = `<form><orc-select name="team" label="Team" ${multiple ? "multiple" : ""}>
    <option value="a" selected>A</option>
    <option value="b" disabled>Unavailable</option>
    <option value="b">B</option>
  </orc-select></form>`;
  const form = document.querySelector("form")!;
  const select = form.querySelector("orc-select")!;
  select.syncCustomSelect();
  const trigger = select.shadowRoot!.querySelector("button")!;
  const rows = [...select.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]')];
  return { form, select, trigger, rows, values: () => new FormData(form).getAll("team") };
}

it("submits enabled choices, skips disabled rows and updates before change", () => {
  const { select, trigger, rows, values } = formWithOptions();
  expect(values()).toEqual(["a"]);
  const change = vi.fn(values);
  select.addEventListener("change", change);
  trigger.click();
  expect(rows[1].getAttribute("aria-disabled")).toBe("true");
  rows[1].click();
  expect(change).not.toHaveBeenCalled();
  rows[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  expect(select.shadowRoot!.activeElement).toBe(rows[2]);
  rows[2].click();
  expect(change).toHaveReturnedWith(["b"]);
  expect(rows[1].getAttribute("aria-selected")).toBe("false");
  select.disabled = true;
  expect(values()).toEqual([]);
  select.disabled = false;
  select.value = "a";
  expect(values()).toEqual(["a"]);
  select.name = "another";
  expect(values()).toEqual([]);
});

it("submits repeated names in document order and restores initial choices on reset", async () => {
  const { form, trigger, rows, values } = formWithOptions(true);
  trigger.click();
  rows[2].click();
  expect(values()).toEqual(["a", "b"]);
  form.reset();
  await Promise.resolve();
  expect(values()).toEqual(["a"]);
});

it("retains a changed selection across availability updates", async () => {
  const { select, trigger, rows, values } = formWithOptions();
  trigger.click();
  rows[2].click();
  const options = select.querySelectorAll("option");
  options[0].disabled = true;
  await Promise.resolve();
  expect(values()).toEqual(["b"]);
  options[2].disabled = true;
  await Promise.resolve();
  expect(values()).toEqual([]);
  expect(rows[2].getAttribute("aria-disabled")).toBe("true");
  options[2].disabled = false;
  options[2].value = "c";
  await Promise.resolve();
  expect(values()).toEqual(["c"]);
});

it("keeps lists open across sibling scrolls and consumes Escape inside a dialog", () => {
  const { form, trigger, rows } = formWithOptions();
  const sibling = form.appendChild(document.createElement("div"));
  const escaped = vi.fn();
  form.addEventListener("keydown", escaped);
  trigger.click();
  sibling.dispatchEvent(new Event("scroll"));
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  rows[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
  expect(escaped).not.toHaveBeenCalled();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  trigger.click();
  form.dispatchEvent(new Event("scroll"));
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

it("anchors a context menu to pointer or keyboard, returning focus on Escape", () => {
  document.body.innerHTML = `<button>Row</button><orc-menu context label="Actions">
    <button role="menuitemcheckbox" aria-checked="true">Pin</button>
  </orc-menu><aside></aside>`;
  const row = document.querySelector("button")!;
  const menu = document.querySelector("orc-menu")!;
  menu.showAt(row, { x: 40, y: 80 });
  expect(menu.menu!.style.left).toBe("40px");
  expect(document.activeElement).toBe(menu.querySelector("button"));
  document.querySelector("aside")!.dispatchEvent(new Event("scroll"));
  expect(menu.open).toBe(true);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(document.activeElement).toBe(row);
  menu.showAt(row);
  expect(menu.menu!.style.left).not.toBe("40px");
  menu.querySelector("button")!.click();
  expect(menu.open).toBe(false);
});

it("reflects an optional pressed state only on the native button", () => {
  const button = document.body.appendChild(document.createElement("orc-icon-button"));
  expect(button.control!.hasAttribute("aria-pressed")).toBe(false);
  button.pressed = false;
  expect(button.control!.getAttribute("aria-pressed")).toBe("false");
  button.pressed = true;
  expect(button.control!.getAttribute("aria-pressed")).toBe("true");
  button.setAttribute("href", "#details");
  expect(button.control!.hasAttribute("aria-pressed")).toBe(false);
  expect(button.control!.getAttribute("part")).toBe("button");
});
