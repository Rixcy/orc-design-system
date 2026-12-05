import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent } from "storybook/test";

import { defineOrcElements } from "../define";

defineOrcElements();

const meta = {
  title: "Components/Accordion",
  component: "orc-accordion",
  tags: ["autodocs", "test"],
  render: () => {
    const section = document.createElement("orc-accordion");
    section.label = "Advanced settings";
    section.innerHTML = '<p>Changes take effect on the next run.</p>';
    return section;
  },
} satisfies Meta;

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector("orc-accordion")!;
    await userEvent.click(section.shadowRoot!.querySelector("button")!);
    await expect(section.open).toBe(true);
    await userEvent.keyboard("{Enter}");
    await expect(section.open).toBe(false);
  },
};
