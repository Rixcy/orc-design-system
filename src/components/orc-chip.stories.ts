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

function createChip(
  variant: (typeof VARIANTS)[number],
  label: string,
  withDot = false,
): HTMLElement {
  const chip = document.createElement("orc-chip");
  chip.setAttribute("variant", variant);
  if (withDot) chip.setAttribute("dot", "");
  chip.textContent = label;
  return chip;
}

const meta = preview.meta({
  title: "Components/Chip",
  component: "orc-chip",
  tags: ["autodocs", "test"],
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
});

export default meta;

export const AllVariants = meta.story({
  play: async ({ canvasElement }) => {
    const chips = [...canvasElement.querySelectorAll("orc-chip")];
    await expect(chips).toHaveLength(8);
    await expect(chips[0]?.getAttribute("variant")).toBe("neutral");
  },
});

export const WithLeadingDot = meta.story({
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.append(createChip("green", "Done", true));
    return wrap;
  },
  play: async ({ canvasElement }) => {
    const chip = canvasElement.querySelector("orc-chip");
    const dot = chip?.shadowRoot?.querySelector<HTMLElement>(".dot");
    await expect(dot?.hidden).toBe(false);
  },
});

export const NeutralFallback = meta.story({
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
