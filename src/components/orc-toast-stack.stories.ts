import { expect, userEvent } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcToastStack } from "./orc-toast-stack";

defineOrcElements();

const meta = preview.meta({
  title: "Components/Toast stack",
  component: "orc-toast-stack",
  tags: ["autodocs", "test"],
  render: () => {
    const surface = document.createElement("div");
    surface.className = "story-surface story-stack";
    const stack = document.createElement("orc-toast-stack") as OrcToastStack;
    const button = document.createElement("orc-button");
    button.textContent = "Start upload";
    button.onclick = () =>
      stack.show("Uploading", {
        tone: "loading",
        actions: [
          {
            label: "Finish",
            dismiss: false,
            onClick: toast =>
              toast.update({ title: "Uploaded", tone: "success", actions: [] }),
          },
        ],
      });
    surface.append(button, stack);
    return surface;
  },
});

export default meta;

export const InteractiveLifecycle = meta.story({
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<OrcToastStack>("orc-toast-stack")!.shadowRoot!;
    await userEvent.click(canvasElement.querySelector("orc-button")!);
    await userEvent.click(root.querySelector("button")!);
    await expect(root.querySelector("strong")).toHaveTextContent("Uploaded");
    await userEvent.click(root.querySelector("button")!);
    await expect(root.querySelector("article")).toBeNull();
  },
});

export const ActiveTones = meta.story({
  render: () => {
    const surface = document.createElement("div");
    surface.className = "story-surface story-stack";
    surface.style.minHeight = "360px";

    const stack = document.createElement("orc-toast-stack") as OrcToastStack;
    surface.append(stack);

    stack.show("Syncing dependencies", {
      tone: "loading",
      description: "Checking lockfile parity.",
      duration: 0,
    });
    stack.show("Deploy failed", {
      tone: "error",
      description: "Preview health check timed out.",
      duration: 0,
      actions: [{ label: "Retry", onClick: () => {} }],
    });
    stack.show("Checks passed", {
      tone: "success",
      description: "All 25 components verified.",
      duration: 0,
    });
    stack.show("New update ready", {
      tone: "info",
      description: "Reload to apply workspace changes.",
      duration: 0,
      actions: [{ label: "Reload", onClick: () => {} }],
    });

    return surface;
  },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<OrcToastStack>("orc-toast-stack")!.shadowRoot!;
    await expect(root.querySelectorAll("article")).toHaveLength(4);
    await expect(root.querySelectorAll('[role="alert"]')).toHaveLength(1);
    await expect(root.querySelectorAll('[role="status"]')).toHaveLength(3);
  },
});
