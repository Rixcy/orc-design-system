// @vitest-environment happy-dom

import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { OrcInput } from "../src/components/orc-input";

beforeAll(() => {
  if (!customElements.get("orc-input")) {
    customElements.define("orc-input", OrcInput);
  }
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("orc-input", () => {
  it("wires the label to the input's accessible name via for/id", () => {
    const field = document.createElement("orc-input");
    field.setAttribute("label", "Nickname");
    document.body.append(field);

    const label = field.shadowRoot!.querySelector("label")!;
    const input = field.shadowRoot!.querySelector("input")!;
    expect(label.textContent).toBe("Nickname");
    expect(label.getAttribute("for")).toBe(input.id);
    expect(input.id).toBeTruthy();
  });

  // React 19 assigns to a matching property instead of setting the attribute,
  // and a getter-only accessor named after a public attribute makes that a
  // strict-mode TypeError. Any internal element accessor must not shadow one.
  it("leaves the label attribute free for property assignment", () => {
    const field = document.createElement("orc-input");
    document.body.append(field);

    expect(() => {
      "use strict";
      (field as unknown as { label: string }).label = "Nickname";
    }).not.toThrow();
  });

  it("offers an opt-in 36px compact density without changing the default", () => {
    const field = document.createElement("orc-input");
    document.body.append(field);

    const css = field.shadowRoot!.querySelector("style")!.textContent;
    expect(css).toContain(':host([size="compact"]) .field');
    expect(css).toContain("block-size: 36px");
    expect(css).toContain("padding: 10px 14px");

    field.setAttribute("size", "compact");
    expect(field.getAttribute("size")).toBe("compact");
    expect(field.shadowRoot!.querySelector("input")).toBeTruthy();
  });

  it("visually hides the label with label-hidden while keeping it wired via for/id", () => {
    const field = document.createElement("orc-input");
    field.setAttribute("label", "Search");
    field.setAttribute("label-hidden", "");
    document.body.append(field);

    const label = field.shadowRoot!.querySelector("label")!;
    const input = field.shadowRoot!.querySelector("input")!;
    expect(label.textContent).toBe("Search");
    expect(label.hidden).toBe(false);
    expect(label.classList.contains("sr-only")).toBe(true);
    expect(label.getAttribute("for")).toBe(input.id);
    expect(input.hasAttribute("aria-label")).toBe(false);
  });
});
