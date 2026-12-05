import { expect, userEvent, waitFor } from "storybook/test";

import preview from "../../.storybook/preview";
import { OrcSwitch } from "./orc-switch";

if (!customElements.get("orc-switch")) {
  customElements.define("orc-switch", OrcSwitch);
}

interface SwitchArgs {
  label: string;
  checked: boolean;
  disabled: boolean;
  description: string;
}

function renderSwitch(args: SwitchArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface story-stack";

  const toggle = document.createElement("orc-switch");
  if (args.label) toggle.setAttribute("label", args.label);
  if (args.checked) toggle.setAttribute("checked", "");
  if (args.disabled) toggle.setAttribute("disabled", "");
  if (args.description) toggle.setAttribute("description", args.description);

  surface.append(toggle);
  return surface;
}

const meta = preview.meta({
  title: "Components/Switch",
  component: "orc-switch",
  tags: ["autodocs", "test"],
  args: {
    label: "Auto-merge",
    checked: false,
    disabled: false,
    description: "",
  },
  argTypes: {
    label: { control: "text" },
    checked: { control: "boolean" },
    disabled: { control: "boolean" },
    description: { control: "text" },
  },
  render: (args: SwitchArgs) => renderSwitch(args),
});

export default meta;

export const Off = meta.story({
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector("orc-switch");
    const input = host?.shadowRoot?.querySelector("input");
    await expect(input).not.toBeNull();
    await expect(input).not.toBeChecked();
  },
});

export const Checked = meta.story({
  args: { checked: true },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector("orc-switch");
    const input = host?.shadowRoot?.querySelector("input");
    await expect(input).toBeChecked();
  },
});

export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector("orc-switch");
    const input = host?.shadowRoot?.querySelector("input");
    await expect(input).toBeDisabled();
  },
});

export const ClickAndKeyboardToggle = meta.story({
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector("orc-switch");
    const shadow = host?.shadowRoot;
    const input = () => shadow?.querySelector<HTMLInputElement>("input");

    await userEvent.click(input() as HTMLInputElement);
    await waitFor(() => expect(input()).toBeChecked());
    await expect(host).toHaveAttribute("checked");

    input()?.focus();
    await userEvent.keyboard(" ");
    await waitFor(() => expect(input()).not.toBeChecked());
    await expect(host).not.toHaveAttribute("checked");
  },
});
