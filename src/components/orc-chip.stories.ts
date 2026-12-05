import { expect } from "storybook/test";

import preview from "../../.storybook/preview";
import { OrcChip } from "./orc-chip";

if (!customElements.get("orc-chip")) {
  customElements.define("orc-chip", OrcChip);
}

const VARIANTS = [
  "neutral",
  "green",
  "yellow",
  "red",
  "purple",
  "cyan",
  "orange",
  "accent",
] as const;

interface ChipArgs {
  label: string;
  variant: (typeof VARIANTS)[number];
  dot: boolean;
  href: string;
  target: "" | "_blank";
}

function createChip(
  variant: (typeof VARIANTS)[number],
  label: string,
  withDot = false,
  href = "",
  target: "" | "_blank" = "",
): HTMLElement {
  const chip = document.createElement("orc-chip");
  chip.setAttribute("variant", variant);
  if (withDot) chip.setAttribute("dot", "");
  if (href) {
    chip.setAttribute("href", href);
    if (target) chip.setAttribute("target", target);
  }
  chip.textContent = label;
  return chip;
}

const meta = preview.type<{ args: ChipArgs }>().meta({
  title: "Components/Chip",
  component: "orc-chip",
  tags: ["autodocs", "test"],
  args: {
    label: "Done",
    variant: "green",
    dot: true,
    href: "",
    target: "",
  },
  argTypes: {
    label: { control: "text" },
    variant: { control: "select", options: [...VARIANTS] },
    dot: { control: "boolean" },
    href: { control: "text" },
    target: { control: "select", options: ["", "_blank"] },
  },
  render: (args) => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.append(
      createChip(args.variant, args.label, args.dot, args.href, args.target),
    );
    return wrap;
  },
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const chip = canvasElement.querySelector("orc-chip");
    await expect(chip?.getAttribute("variant")).toBe("green");
    await expect(chip?.textContent).toBe("Done");
    const dot = chip?.shadowRoot?.querySelector<HTMLElement>(".dot");
    await expect(dot?.hidden).toBe(false);
  },
});

export const AllVariants = meta.story({
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.style.display = "flex";
    wrap.style.flexWrap = "wrap";
    wrap.style.alignItems = "flex-start";
    wrap.style.gap = "8px";

    wrap.append(
      createChip("neutral", "Neutral"),
      createChip("green", "Done", true),
      createChip("yellow", "Stale", true),
      createChip("red", "Escalated", true),
      createChip("purple", "Merged", true),
      createChip("cyan", "Review", true),
      createChip("orange", "Gate", true),
      createChip("accent", "Working", true),
    );

    return wrap;
  },
  play: async ({ canvasElement }) => {
    const chips = [...canvasElement.querySelectorAll("orc-chip")];
    await expect(chips).toHaveLength(8);
    await expect(chips[0]?.getAttribute("variant")).toBe("neutral");
  },
});

export const WithLeadingDot = meta.story({
  args: {
    variant: "green",
    label: "Done",
    dot: true,
  },
  play: async ({ canvasElement }) => {
    const chip = canvasElement.querySelector("orc-chip");
    const dot = chip?.shadowRoot?.querySelector<HTMLElement>(".dot");
    await expect(dot?.hidden).toBe(false);
  },
});

export const NeutralFallback = meta.story({
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    const chip = document.createElement("orc-chip");
    chip.textContent = "Untagged";
    wrap.append(chip);
    return wrap;
  },
  play: async ({ canvasElement }) => {
    const chip = canvasElement.querySelector("orc-chip");
    await expect(chip?.getAttribute("variant")).toBe("neutral");
  },
});

export const LinkChips = meta.story({
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.style.display = "flex";
    wrap.style.gap = "8px";

    const internal = document.createElement("orc-chip");
    internal.setAttribute("href", "#parent-run");
    internal.textContent = "Parent run";

    const external = document.createElement("orc-chip");
    external.setAttribute("variant", "green");
    external.setAttribute("href", "https://example.test/app");
    external.setAttribute("target", "_blank");
    external.setAttribute("dot", "");
    external.textContent = "Worktree app";

    wrap.append(internal, external);
    return wrap;
  },
  play: async ({ canvasElement }) => {
    const [internal, external] = [
      ...canvasElement.querySelectorAll("orc-chip"),
    ];
    const internalAnchor = internal?.shadowRoot?.querySelector("a.chip");
    await expect(internalAnchor?.getAttribute("href")).toBe("#parent-run");
    await expect(internalAnchor?.getAttribute("rel")).toBe(null);

    const externalAnchor = external?.shadowRoot?.querySelector("a.chip");
    await expect(externalAnchor?.getAttribute("target")).toBe("_blank");
    await expect(externalAnchor?.getAttribute("rel")).toBe("noopener");
  },
});
