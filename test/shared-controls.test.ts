import { afterEach, expect, it, vi } from "vitest";
import { defineOrcElements } from "../src";

defineOrcElements();
afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

it("keeps accordion state, semantics and focus on one summary button", () => {
  const section = document.createElement("orc-accordion");
  const toggle = vi.fn();
  const parent = vi.fn();
  section.addEventListener("toggle", toggle);
  section.setAttribute("heading-level", "3");
  section.setAttribute("no-motion", "");
  section.label = "Files";
  section.open = true;
  document.body.append(section);
  document.body.addEventListener("toggle", parent, { once: true });
  const root = section.shadowRoot!;
  expect(root.querySelector('[role="heading"]')?.getAttribute("aria-level")).toBe("3");
  expect(root.querySelector("slot")?.textContent).toBe("Files");
  const button = root.querySelector("button")!;
  section.focus();
  expect(root.activeElement).toBe(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(toggle).not.toHaveBeenCalled();
  button.click();
  expect(section.open).toBe(false);
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(root.querySelector(".rows")!.hasAttribute("inert")).toBe(true);
  expect(root.querySelector(".moving")).toBeNull();
  expect(toggle).toHaveBeenCalledOnce();
  expect(parent).not.toHaveBeenCalled();
  document.body.removeEventListener("toggle", parent);
});

it("describes an existing button without losing its own title or description on detach", () => {
  const tip = document.createElement("orc-tooltip");
  tip.text = "Jump to latest";
  tip.innerHTML = '<button title="Original" aria-describedby="hint">Latest</button>';
  document.body.append(tip);
  const button = tip.querySelector("button")!;
  const bubble = tip.shadowRoot!.querySelector<HTMLElement>('[part="bubble"]')!;
  const description = tip.querySelector('[role="tooltip"]')!;
  expect(button.title).toBe("");
  expect(button.getAttribute("aria-describedby")).toBe("hint " + description.id);
  button.focus();
  expect(bubble.hidden).toBe(false);
  tip.text = "Updated";
  expect(description.textContent).toBe("Updated");
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(bubble.hidden).toBe(true);
  expect(document.activeElement).toBe(button);
  tip.remove();
  expect(button.title).toBe("Original");
  expect(button.getAttribute("aria-describedby")).toBe("hint");
});

it("supports hover, delayed exit and the real focus target of an Orc icon", () => {
  vi.useFakeTimers();
  const tip = document.createElement("orc-tooltip");
  tip.text = "Pin this tab";
  tip.innerHTML = '<orc-icon-button label="Pin"></orc-icon-button>';
  document.body.append(tip);
  const icon = tip.querySelector("orc-icon-button")!;
  expect(icon.control?.title).toBe("");
  expect(icon.control?.getAttribute("aria-describedby")).toBe(icon.shadowRoot!.querySelector('[role="tooltip"]')!.id);
  const bubble = tip.shadowRoot!.querySelector<HTMLElement>('[part="bubble"]')!;
  tip.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  vi.advanceTimersByTime(360);
  expect(bubble.hidden).toBe(false);
  tip.dispatchEvent(new PointerEvent("pointerleave"));
  vi.advanceTimersByTime(130);
  expect(bubble.hidden).toBe(true);
});

it("updates a toast in place with a single live message and actionable content", () => {
  const stack = document.body.appendChild(document.createElement("orc-toast-stack"));
  const root = stack.shadowRoot!;
  const retry = vi.fn();
  const toast = stack.show("Sending", { tone: "loading" });
  expect(root.querySelector('[role="status"]')?.textContent).toBe("Sending");
  toast.update({ title: "Failed", tone: "error", description: "<em>Offline</em>",
    actions: [{ label: "Retry", onClick: retry }] });
  expect(root.querySelectorAll('[role="status"], [role="alert"]')).toHaveLength(1);
  expect(root.querySelector('[role="alert"]')?.textContent).toBe("Failed<em>Offline</em>");
  root.querySelector("button")!.click();
  expect(retry).toHaveBeenCalledWith(toast);
  toast.update("Ignored");
  expect(root.querySelector("article")).toBeNull();
});

it("pauses the remaining delay while focused or hovered and cleans up on disconnect", () => {
  vi.useFakeTimers();
  const stack = document.body.appendChild(document.createElement("orc-toast-stack"));
  stack.show("Saved", { duration: 2000 });
  const pinned = stack.show("Working", { tone: "loading" });
  const count = () => stack.shadowRoot!.querySelectorAll("article").length;
  vi.advanceTimersByTime(1500);
  stack.dispatchEvent(new PointerEvent("pointerenter"));
  const button = stack.shadowRoot!.querySelector("button")!;
  button.focus();
  stack.dispatchEvent(new PointerEvent("pointerleave"));
  vi.advanceTimersByTime(9000);
  expect(count()).toBe(2);
  button.blur();
  vi.advanceTimersByTime(501);
  expect(count()).toBe(1);
  pinned.update({ tone: "success", title: "Complete" });
  stack.remove();
  expect(count()).toBe(0);
  pinned.dismiss();
});

it("targets the range thumb for keyboard focus in each engine", () => {
  const range = document.body.appendChild(document.createElement("orc-range"));
  const css = range.shadowRoot!.querySelector("style")!.textContent!;
  for (const thumb of ["::-webkit-slider-thumb", "::-moz-range-thumb"]) {
    const rule = css.split("input:focus-visible" + thumb + " {")[1]?.split("}")[0];
    expect(rule).toContain("var(--orc-focus-ring");
    expect(rule).toContain("border-radius: 50%");
  }
  expect(css).toContain("forced-colors: active");
});

it("submits, disables and resets a range, emitting a single change at commit", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  form.innerHTML = '<orc-range label="Volume" name="gain" min="0" max="10" step="2" value="4"></orc-range>';
  const range = form.querySelector("orc-range")!;
  const read = () => new FormData(form).get("gain");
  expect(read()).toBe("4");
  const changed = vi.fn(read);
  form.addEventListener("change", changed);
  range.control.value = "6";
  range.control.dispatchEvent(new Event("input", { composed: true, bubbles: true }));
  expect(read()).toBe("6");
  range.control.dispatchEvent(new Event("change", { bubbles: true }));
  expect(changed).toHaveBeenCalledOnce();
  expect(changed).toHaveReturnedWith("6");
  range.disabled = true;
  expect(read()).toBeNull();
  range.disabled = false;
  range.value = 8;
  expect(read()).toBe("8");
  form.reset();
  await Promise.resolve();
  expect(read()).toBe("4");
});
