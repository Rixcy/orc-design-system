import { resolve } from "node:path";

import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const configDir = resolve(import.meta.dirname, ".storybook");
const inStorybookUI = process.env.VITEST_STORYBOOK === "true";

function storybookProject(name: string, theme: "light" | "dark") {
  return {
    plugins: [
      storybookTest({
        configDir,
        initialGlobals: { theme },
      }),
    ],
    resolve: {
      dedupe: ["lit", "lit-html", "@lit/reactive-element", "lit-element"],
    },
    optimizeDeps: {
      include: ["lit", "lit-html"],
    },
    test: {
      name,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: "chromium" as const }],
      },
    },
  };
}

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "happy-dom",
          include: ["test/**/*.test.ts"],
          exclude: ["test/**/*.browser.test.ts"],
          restoreMocks: true,
        },
      },
      storybookProject("storybook", "light"),
      // Storybook's sidebar Test Widget overrides every storybookTest project's
      // name to `storybook:<configDir>` when VITEST_STORYBOOK=true, so omit the
      // second project there to avoid a duplicate-project-name error.
      ...(inStorybookUI ? [] : [storybookProject("storybook-night", "dark")]),
    ],
  },
});
