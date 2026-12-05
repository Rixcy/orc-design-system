import { expect, userEvent } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcToastStack } from "./orc-toast-stack";

defineOrcElements();

interface ToastStackArgs {
  title: string;
  description: string;
  tone: "info" | "success" | "error" | "loading";
  duration: number;
}

function renderToastStack(args: ToastStackArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface";
  const stack = document.createElement("orc-toast-stack") as OrcToastStack;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "story-action";
  button.textContent = "Start upload";
  button.onclick = () =>
    stack.show(args.title, {
      description: args.description || undefined,
      tone: args.tone,
      duration: args.duration,
      actions:
        args.tone === "loading"
          ? [
              {
                label: "Finish",
                dismiss: false,
                onClick: (toast) =>
                  toast.update({ title: "Uploaded", tone: "success", actions: [] }),
              },
            ]
          : [],
    });
  surface.append(button, stack);
  return surface;
}

const meta = preview.type<{ args: ToastStackArgs }>().meta({
  title: "Components/Toast stack",
  component: "orc-toast-stack",
  tags: ["autodocs", "test"],
  args: {
    title: "Uploading",
    description: "",
    tone: "loading",
    duration: 0,
  },
  argTypes: {
    title: { control: "text" },
    description: { control: "text" },
    tone: { control: "radio", options: ["info", "success", "error", "loading"] },
    duration: {
      control: { type: "number", min: 0, step: 500 },
      description: "Milliseconds before auto-dismiss (0 stays open).",
    },
  },
  render: (args) => renderToastStack(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector("orc-toast-stack")!.shadowRoot!;
    await userEvent.click(canvasElement.querySelector("button")!);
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
    const root = canvasElement.querySelector("orc-toast-stack")!.shadowRoot!;
    await expect(root.querySelectorAll("article")).toHaveLength(4);
    await expect(root.querySelectorAll('[role="alert"]')).toHaveLength(1);
    await expect(root.querySelectorAll('[role="status"]')).toHaveLength(3);
  },
});
