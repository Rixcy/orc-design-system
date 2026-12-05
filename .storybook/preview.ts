import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import addonVitest from "@storybook/addon-vitest";
import {
  definePreview,
  setCustomElementsManifest,
} from "@storybook/web-components-vite";
import { GLOBALS_UPDATED } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";

import customElements from "../custom-elements.json";
import "../src/styles/tokens.css";
import "../src/styles/components.css";
import "../src/styles/typography.css";
import "./preview.css";
import {
  configureControlsArgTypes,
  extractCustomElementArgTypes,
} from "./controls";
import { orcTheme } from "./orc-theme";

setCustomElementsManifest(customElements);

function applyTheme(mode: unknown): void {
  if (mode === "light" || mode === "dark") {
    document.documentElement.dataset.theme = mode;
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
}

// Decorators only run for stories, so MDX-only pages (Foundations, Introduction)
// would otherwise ignore the theme toolbar.
addons.getChannel().on(GLOBALS_UPDATED, ({ globals }) => {
  applyTheme(globals?.theme);
});

export default definePreview({
  addons: [addonDocs(), addonA11y(), addonVitest()],
  argTypesEnhancers: [configureControlsArgTypes],
  decorators: [
    (Story, context) => {
      applyTheme(context.globals.theme);
      return Story();
    },
  ],
  globalTypes: {
    theme: {
      description: "Preview theme",
      toolbar: {
        icon: "paintbrush",
        items: [
          { value: "system", title: "System" },
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "system",
  },
  parameters: {
    a11y: {
      test: "error",
    },
    controls: {
      expanded: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    // Docs pages render inside the preview but wear the manager's chrome, so
    // they take the same token-derived theme.
    docs: {
      theme: orcTheme(),
      toc: true,
      extractArgTypes: extractCustomElementArgTypes,
    } as Record<string, unknown>,
    layout: "fullscreen",
    options: {
      storySort: {
        order: ["Introduction", "Foundations", "Components"],
      },
    },
    viewport: {
      options: {
        narrow: {
          name: "Narrow (320px)",
          styles: { width: "320px", height: "640px" },
          type: "mobile",
        },
        mobile: {
          name: "Mobile (390px)",
          styles: { width: "390px", height: "844px" },
          type: "mobile",
        },
        composer: {
          name: "Composer (640px)",
          styles: { width: "640px", height: "800px" },
          type: "tablet",
        },
        tablet: {
          name: "Tablet (768px)",
          styles: { width: "768px", height: "1024px" },
          type: "tablet",
        },
        desktop: {
          name: "Desktop (1280px)",
          styles: { width: "1280px", height: "800px" },
          type: "desktop",
        },
      },
    },
  },
});
