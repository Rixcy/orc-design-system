import { expect, userEvent } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcTooltip } from "./orc-tooltip";

defineOrcElements();

interface TooltipArgs {
  text: string;
  triggerLabel: string;
}

function renderTooltip(args: TooltipArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface";
  surface.style.paddingTop = "56px";

  const tip = document.createElement("orc-tooltip") as OrcTooltip;
  tip.text = args.text;

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "story-action";
  trigger.textContent = args.triggerLabel;

  tip.append(trigger);
  surface.append(tip);
  return surface;
}

const meta = preview.type<{ args: TooltipArgs }>().meta({
  title: "Components/Tooltip",
  component: "orc-tooltip",
  tags: ["autodocs", "test"],
  args: {
    text: "Keep this run at the top",
    triggerLabel: "Pin run",
  },
  argTypes: {
    text: { control: "text" },
    triggerLabel: { control: "text" },
  },
  render: (args) => renderTooltip(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const tip = canvasElement.querySelector("orc-tooltip")!;
    const bubble = tip.shadowRoot!.querySelector('[part="bubble"]')!;
    tip.querySelector("button")!.focus();
    await expect(bubble).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(bubble).not.toBeVisible();
  },
});

export const Visible = meta.story({
  play: async ({ canvasElement }) => {
    const tip = canvasElement.querySelector("orc-tooltip")!;
    const trigger = tip.querySelector("button")!;
    const bubble = tip.shadowRoot!.querySelector('[part="bubble"]')!;
    trigger.focus();
    await expect(bubble).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-describedby");
  },
});

export const WithOrcButton = meta.story({
  render: (args) => {
    const surface = document.createElement("div");
    surface.className = "story-surface";
    surface.style.paddingTop = "56px";

    const tip = document.createElement("orc-tooltip") as OrcTooltip;
    tip.text = args.text;

    const button = document.createElement("orc-button");
    button.setAttribute("variant", "ghost");
    button.textContent = args.triggerLabel;

    tip.append(button);
    surface.append(tip);
    return surface;
  },
  play: async ({ canvasElement }) => {
    const tip = canvasElement.querySelector("orc-tooltip")!;
    const button = tip.querySelector("orc-button")!;
    const bubble = tip.shadowRoot!.querySelector('[part="bubble"]')!;
    button.focus();
    await expect(bubble).toBeVisible();
    await expect(button.shadowRoot!.querySelector("button")).toHaveAttribute("aria-describedby");
  },
});
