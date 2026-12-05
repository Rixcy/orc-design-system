import { expect } from "storybook/test";

import preview from "../../.storybook/preview";
import { OrcStatusDot } from "./orc-status-dot";

if (!customElements.get("orc-status-dot")) {
  customElements.define("orc-status-dot", OrcStatusDot);
}

type StatusTone = "accent" | "muted" | "red" | "green" | "yellow";

interface StatusDotArgs {
  tone: StatusTone;
  pulse: boolean;
  label: string;
  live: boolean;
}

function createStatusDot(args: StatusDotArgs): HTMLElement {
  const dot = document.createElement("orc-status-dot");
  dot.setAttribute("tone", args.tone);
  dot.setAttribute("label", args.label);
  if (args.pulse) dot.setAttribute("pulse", "");
  if (args.live) dot.setAttribute("live", "");
  return dot;
}

function renderStatusDot(args: StatusDotArgs): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "story-surface story-stack";
  wrap.append(createStatusDot(args));
  return wrap;
}

const meta = preview.meta({
  title: "Components/Status Dot",
  component: "orc-status-dot",
  tags: ["autodocs", "test"],
  args: {
    tone: "accent",
    pulse: false,
    label: "Working",
    live: false,
  },
  argTypes: {
    tone: {
      control: "select",
      options: ["accent", "muted", "red", "green", "yellow"],
    },
    pulse: { control: "boolean" },
    label: { control: "text" },
    live: { control: "boolean" },
  },
  render: (args: StatusDotArgs) => renderStatusDot(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const dot = canvasElement.querySelector("orc-status-dot");
    await expect(dot?.getAttribute("tone")).toBe("accent");
    const label = dot?.shadowRoot?.querySelector(".sr-only");
    await expect(label?.textContent).toBe("Working");
    await expect(label).not.toHaveAttribute("role");
  },
});

export const AllTones = meta.story({
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.style.gap = "10px";

    const tones: ReadonlyArray<[StatusTone, string]> = [
      ["accent", "Working"],
      ["green", "Done"],
      ["yellow", "Paused"],
      ["red", "Escalated"],
      ["muted", "Idle"],
    ];

    for (const [tone, label] of tones) {
      const row = document.createElement("div");
      row.style.display = "inline-flex";
      row.style.alignItems = "center";
      row.style.gap = "8px";

      const dot = createStatusDot({ tone, label, pulse: false, live: false });
      const text = document.createElement("span");
      text.setAttribute("aria-hidden", "true");
      text.textContent = `${tone} (${label})`;
      row.append(dot, text);
      wrap.append(row);
    }

    return wrap;
  },
  play: async ({ canvasElement }) => {
    const dots = [...canvasElement.querySelectorAll("orc-status-dot")];
    await expect(dots).toHaveLength(5);
    await expect(dots.map((d) => d.getAttribute("tone"))).toEqual([
      "accent",
      "green",
      "yellow",
      "red",
      "muted",
    ]);
  },
});

export const Pulsing = meta.story({
  args: {
    tone: "accent",
    label: "Live activity",
    pulse: true,
  },
  play: async ({ canvasElement }) => {
    const dot = canvasElement.querySelector("orc-status-dot");
    await expect(dot?.hasAttribute("pulse")).toBe(true);
    const label = dot?.shadowRoot?.querySelector(".sr-only");
    await expect(label?.textContent).toBe("Live activity");
  },
});

export const LiveRegion = meta.story({
  args: {
    tone: "green",
    label: "Checks passed",
    live: true,
  },
  play: async ({ canvasElement }) => {
    const dot = canvasElement.querySelector("orc-status-dot");
    const label = dot?.shadowRoot?.querySelector(".sr-only");
    await expect(label).toHaveAttribute("role", "status");
    await expect(label?.textContent).toBe("Checks passed");

    dot?.setAttribute("label", "Ready to ship");
    await expect(label?.textContent).toBe("Ready to ship");
  },
});
