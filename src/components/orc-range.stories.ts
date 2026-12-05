import { expect } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcRange } from "./orc-range";

defineOrcElements();

interface RangeArgs {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled: boolean;
  "aria-valuetext": string;
}

function renderRange(args: RangeArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface story-stack";

  const slider = document.createElement("orc-range") as OrcRange;
  slider.setAttribute("label", args.label);
  slider.setAttribute("min", String(args.min));
  slider.setAttribute("max", String(args.max));
  slider.setAttribute("step", String(args.step));
  slider.setAttribute("value", String(args.value));
  if (args.disabled) slider.setAttribute("disabled", "");
  if (args["aria-valuetext"]) {
    slider.setAttribute("aria-valuetext", args["aria-valuetext"]);
  }

  surface.append(slider);
  return surface;
}

const meta = preview.type<{ args: RangeArgs }>().meta({
  title: "Components/Range",
  component: "orc-range",
  tags: ["autodocs", "test"],
  args: {
    label: "Volume",
    // OrcRange#value is typed as `string` while Storybook's number control requires a numeric arg.
    value: 60 as never,
    min: 0,
    max: 100,
    step: 5,
    disabled: false,
    "aria-valuetext": "",
  },
  argTypes: {
    label: { control: "text" },
    value: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
    "aria-valuetext": { control: "text" },
  },
  render: (args) => renderRange(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector("orc-range")!;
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
    value: 40 as never,
  },
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector("orc-range")!;
    await expect(slider.control).toBeDisabled();
  },
});

export const CustomBounds = meta.story({
  args: {
    label: "Retry delay",
    min: 0,
    max: 10,
    step: 2,
    value: 6 as never,
    "aria-valuetext": "6 seconds",
  },
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector("orc-range")!;
    await expect(slider.control).toHaveAttribute("aria-valuetext", "6 seconds");
    await expect(slider.shadowRoot!.querySelector('[part="value"]')).toHaveTextContent("6");
  },
});
