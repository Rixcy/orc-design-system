import { expect, userEvent } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcTooltip } from "./orc-tooltip";

defineOrcElements();

interface TooltipArgs {
  text: string;
}

function createTooltip(args: TooltipArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface story-stack";
  surface.style.paddingTop = "56px";

  const tip = document.createElement("orc-tooltip") as OrcTooltip;
  tip.text = args.text;

  const button = document.createElement("orc-button");
  button.setAttribute("variant", "ghost");
  button.textContent = "Pin run";
  tip.append(button);

  surface.append(tip);
  return surface;
}

const meta = preview.meta({
  title: "Components/Tooltip",
  component: "orc-tooltip",
  tags: ["autodocs", "test"],
  args: {
    text: "Keep this run at the top",
  },
  argTypes: {
    text: { control: "text" },
  },
  render: (args: TooltipArgs) => createTooltip(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const tip = canvasElement.querySelector<OrcTooltip>("orc-tooltip")!;
    const bubble = tip.shadowRoot!.querySelector('[part="bubble"]')!;
    tip.querySelector<HTMLElement>("orc-button")!.focus();
    await expect(bubble).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(bubble).not.toBeVisible();
  },
});

export const Visible = meta.story({
  play: async ({ canvasElement }) => {
    const tip = canvasElement.querySelector<OrcTooltip>("orc-tooltip")!;
    const button = tip.querySelector<HTMLElement>("orc-button")!;
    const bubble = tip.shadowRoot!.querySelector('[part="bubble"]')!;
    button.focus();
    await expect(bubble).toBeVisible();
    await expect(button.shadowRoot!.querySelector("button")).toHaveAttribute("aria-describedby");
  },
});
