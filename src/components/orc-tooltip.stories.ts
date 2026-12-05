import { expect, userEvent } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";

defineOrcElements();

interface TooltipArgs {
  text: string;
  triggerLabel: string;
}

function renderTooltip(args: TooltipArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface";

  const tip = document.createElement("orc-tooltip");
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
