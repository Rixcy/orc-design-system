import { expect } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcRange } from "./orc-range";

defineOrcElements();

interface RangeArgs {
  label: string;
  min: number;
  max: number;
  step: number;
  value: string;
  disabled: boolean;
  valueText: string;
}

function createRange(args: RangeArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface story-stack";

  const slider = document.createElement("orc-range") as OrcRange;
  slider.setAttribute("label", args.label);
  slider.setAttribute("min", String(args.min));
  slider.setAttribute("max", String(args.max));
  slider.setAttribute("step", String(args.step));
  slider.setAttribute("value", args.value);
  if (args.disabled) slider.setAttribute("disabled", "");
  if (args.valueText) slider.setAttribute("aria-valuetext", args.valueText);

  surface.append(slider);
  return surface;
}

const meta = preview.meta({
  title: "Components/Range",
  component: "orc-range",
  tags: ["autodocs", "test"],
  args: {
    label: "Volume",
    min: 0,
    max: 100,
    step: 5,
    value: "60",
    disabled: false,
    valueText: "",
  },
  argTypes: {
    label: { control: "text" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    value: { control: "text" },
    disabled: { control: "boolean" },
    valueText: { control: "text" },
  },
  render: (args: RangeArgs) => createRange(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector<OrcRange>("orc-range")!;
    slider.focus();
    slider.control.stepUp();
    slider.control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await expect(slider.shadowRoot!.querySelector('[part="value"]')).toHaveTextContent("65");
    await expect(slider.value).toBe("65");
  },
});

export const Disabled = meta.story({
  args: {
    disabled: true,
    value: "40",
  },
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector<OrcRange>("orc-range")!;
    await expect(slider.control).toBeDisabled();
  },
});

export const CustomBounds = meta.story({
  args: {
    label: "Retry delay",
    min: 0,
    max: 10,
    step: 2,
    value: "6",
    valueText: "6 seconds",
  },
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector<OrcRange>("orc-range")!;
    await expect(slider.control).toHaveAttribute("aria-valuetext", "6 seconds");
    await expect(slider.shadowRoot!.querySelector('[part="value"]')).toHaveTextContent("6");
  },
});
