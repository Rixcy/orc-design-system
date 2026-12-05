import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent } from "storybook/test";

import { defineOrcElements } from "../define";

defineOrcElements();

const meta = {
  title: "Components/Toast stack",
  component: "orc-toast-stack",
  tags: ["autodocs", "test"],
  render: () => {
    const surface = document.createElement("div");
    surface.className = "story-surface";
    const stack = document.createElement("orc-toast-stack");
    const button = document.createElement("button");
    button.textContent = "Start upload";
    button.onclick = () => stack.show("Uploading", {
      tone: "loading",
      actions: [{
        label: "Finish",
        dismiss: false,
        onClick: toast => toast.update({ title: "Uploaded", tone: "success", actions: [] }),
      }],
    });
    surface.append(button, stack);
    return surface;
  },
} satisfies Meta;

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector("orc-toast-stack")!.shadowRoot!;
    await userEvent.click(canvasElement.querySelector("button")!);
    await userEvent.click(root.querySelector("button")!);
    await expect(root.querySelector("strong")).toHaveTextContent("Uploaded");
    await userEvent.click(root.querySelector("button")!);
    await expect(root.querySelector("article")).toBeNull();
  },
};
