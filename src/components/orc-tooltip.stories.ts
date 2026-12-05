import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent } from "storybook/test";

import { defineOrcElements } from "../define";

defineOrcElements();

const meta = {
  title: "Components/Tooltip",
  component: "orc-tooltip",
  tags: ["autodocs", "test"],
  render: () => {
    const tip = document.createElement("orc-tooltip");
    tip.text = "Keep this run at the top";
    tip.innerHTML = "<button type='button'>Pin run</button>";
    return tip;
  },
} satisfies Meta;

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const tip = canvasElement.querySelector("orc-tooltip")!;
    const bubble = tip.shadowRoot!.querySelector('[part="bubble"]')!;
    tip.querySelector("button")!.focus();
    await expect(bubble).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(bubble).not.toBeVisible();
  },
};
