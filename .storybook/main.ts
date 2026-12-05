import { defineMain } from "@storybook/web-components-vite/node";

export default defineMain({
  stories: ["../src/**/*.mdx", "../src/**/*.stories.ts"],
  addons: [
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-vitest",
    "@storybook/addon-mcp",
  ],
  framework: {
    name: "@storybook/web-components-vite",
    options: {},
  },
  features: {
    componentsManifest: true,
  },
  staticDirs: ["../src/assets"],
});
