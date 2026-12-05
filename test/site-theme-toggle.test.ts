// @vitest-environment happy-dom

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bindThemeToggle } from "../site/theme-toggle";
import { createThemeController, type ThemeController } from "../src/theme/controller";

const html = readFileSync("site/index.html", "utf8");
const headerHtml = html.slice(html.indexOf("<header"), html.indexOf("</header>") + 9);

const cleanups: Array<() => void> = [];
const controllers: ThemeController[] = [];
let storage: Storage;

function mockColorScheme(initialDark: boolean) {
  let dark = initialDark;
  let changeListener: ((event: MediaQueryListEvent) => void) | undefined;
  const media = {
    get matches() {
      return dark;
    },
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => {
      changeListener = listener;
    },
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;

  vi.spyOn(document.defaultView!, "matchMedia").mockReturnValue(media);

  return {
    setDark(next: boolean) {
      dark = next;
      changeListener?.({ matches: next } as MediaQueryListEvent);
    },
  };
}

function mountThemeToggle() {
  document.body.innerHTML = headerHtml;
  const controller = createThemeController({ document, announce: false });
  controllers.push(controller);
  const toggle = document.querySelector<HTMLButtonElement>("#theme")!;
  const unbind = bindThemeToggle(controller, toggle);
  cleanups.push(unbind);
  return { controller, toggle };
}

beforeEach(() => {
  storage = createMemoryStorage();
  Object.defineProperty(document.defaultView!, "localStorage", {
    configurable: true,
    value: storage,
  });
});

afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()?.();
  while (controllers.length > 0) controllers.pop()?.dispose();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("color-scheme");
  document.head.replaceChildren();
  document.body.replaceChildren();
  storage.clear();
  vi.restoreAllMocks();
});

describe("site theme toggle", () => {
  it("switches directly between Day and Night on every click from a light OS without a dead click", () => {
    mockColorScheme(false);
    const { controller, toggle } = mountThemeToggle();

    expect(controller.mode).toBe("system");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(toggle.dataset.theme).toBe("light");
    expect(toggle.querySelector("span")?.textContent).toBe("Day");
    expect(toggle.getAttribute("aria-label")).toBe("Day (system). Switch to Night");

    toggle.click();
    expect(controller.mode).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(toggle.querySelector("span")?.textContent).toBe("Night");
    expect(toggle.getAttribute("aria-label")).toBe("Night theme. Switch to Day");

    toggle.click();
    expect(controller.mode).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(toggle.querySelector("span")?.textContent).toBe("Day");
    expect(toggle.getAttribute("aria-label")).toBe("Day theme. Switch to Night");

    toggle.click();
    expect(controller.mode).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(toggle.querySelector("span")?.textContent).toBe("Night");
    expect(toggle.getAttribute("aria-label")).toBe("Night theme. Switch to Day");

    let expected = "dark";
    for (let i = 0; i < 10; i++) {
      toggle.click();
      expected = expected === "dark" ? "light" : "dark";
      expect(controller.mode).toBe(expected);
      expect(document.documentElement.dataset.theme).toBe(expected);
      expect(toggle.dataset.theme).toBe(expected);
      expect(toggle.querySelector("span")?.textContent).toBe(
        expected === "dark" ? "Night" : "Day",
      );
    }
  });

  it("alternates cleanly on rapid clicks from a dark OS", () => {
    mockColorScheme(true);
    const { controller, toggle } = mountThemeToggle();

    expect(controller.mode).toBe("system");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(toggle.querySelector("span")?.textContent).toBe("Night");
    expect(toggle.getAttribute("aria-label")).toBe("Night (system). Switch to Day");

    const sequence = ["light", "dark", "light", "dark"] as const;
    for (const expected of sequence) {
      toggle.click();
      expect(controller.mode).toBe(expected);
      expect(document.documentElement.dataset.theme).toBe(expected);
      expect(toggle.dataset.theme).toBe(expected);
    }
  });

  it("tracks OS changes before first click and persists explicit choices across reload", () => {
    const scheme = mockColorScheme(false);
    const first = mountThemeToggle();

    expect(first.toggle.querySelector("span")?.textContent).toBe("Day");
    scheme.setDark(true);
    expect(first.controller.mode).toBe("system");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(first.toggle.querySelector("span")?.textContent).toBe("Night");
    expect(first.toggle.getAttribute("aria-label")).toBe("Night (system). Switch to Day");

    first.toggle.click();
    expect(first.controller.mode).toBe("light");
    expect(storage.getItem("orcTheme")).toBe("light");

    // Simulate reload: tear down current controller/listener and remount.
    cleanups.pop()?.();
    controllers.pop()?.dispose();

    const reloaded = mountThemeToggle();
    expect(reloaded.controller.mode).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(reloaded.toggle.querySelector("span")?.textContent).toBe("Day");
    expect(reloaded.toggle.getAttribute("aria-label")).toBe("Day theme. Switch to Night");

    reloaded.toggle.click();
    expect(reloaded.controller.mode).toBe("dark");
    expect(storage.getItem("orcTheme")).toBe("dark");
  });

  it("stays in sync if the controller returns to system and still flips directly on click", () => {
    mockColorScheme(false);
    const { controller, toggle } = mountThemeToggle();

    toggle.click();
    expect(controller.mode).toBe("dark");

    controller.setMode("system");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(toggle.querySelector("span")?.textContent).toBe("Day");
    expect(toggle.getAttribute("aria-label")).toBe("Day (system). Switch to Night");

    toggle.click();
    expect(controller.mode).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(toggle.querySelector("span")?.textContent).toBe("Night");
  });
});

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, String(value)),
  };
}
