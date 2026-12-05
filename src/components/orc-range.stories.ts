import { expect } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";

defineOrcElements();

interface RangeArgs {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled: boolean;
  ariaValuetext: string;
}

function renderRange(args: RangeArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface story-stack";

  const slider = document.createElement("orc-range");
  slider.setAttribute("label", args.label);
  slider.setAttribute("min", String(args.min));
  slider.setAttribute("max", String(args.max));
  slider.setAttribute("step", String(args.step));
  slider.setAttribute("value", String(args.value));
  if (args.disabled) slider.setAttribute("disabled", "");
  if (args.ariaValuetext) {
    slider.setAttribute("aria-valuetext", args.ariaValuetext);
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
    ariaValuetext: "",
  },
  argTypes: {
    label: { control: "text" },
    value: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
    ariaValuetext: { control: "text", name: "aria-valuetext" },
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
  },
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector("orc-range")!;
    await expect(slider.control).toBeDisabled();
  },
});
