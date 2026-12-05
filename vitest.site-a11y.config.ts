import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "site-a11y",
    environment: "node",
    include: ["test/site-a11y.browser.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
