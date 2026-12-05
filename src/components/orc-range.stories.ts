import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect } from "storybook/test";

import { defineOrcElements } from "../define";

defineOrcElements();

const meta = {
  title: "Components/Range",
  component: "orc-range",
  tags: ["autodocs", "test"],
  render: () => {
    const slider = document.createElement("orc-range");
    slider.setAttribute("label", "Volume");
    slider.setAttribute("value", "60");
    slider.setAttribute("step", "5");
    return slider;
  },
} satisfies Meta;

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector("orc-range")!;
    slider.focus();
    slider.control.stepUp();
    slider.control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await expect(slider.shadowRoot!.querySelector('[part="value"]')).toHaveTextContent("65");
    await expect(slider.value).toBe("65");
  },
};
