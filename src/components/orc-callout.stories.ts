import { expect } from "storybook/test";

import preview from "../../.storybook/preview";
import { OrcCallout } from "./orc-callout";

if (!customElements.get("orc-callout")) {
  customElements.define("orc-callout", OrcCallout);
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

interface CalloutArgs {
  variant: (typeof VARIANTS)[number];
  heading: string;
  body: string;
  live: boolean;
}

function createCallout(
  variant: (typeof VARIANTS)[number],
  body: string,
  heading?: string,
  live = false,
): HTMLElement {
  const callout = document.createElement("orc-callout");
  callout.setAttribute("variant", variant);
  if (heading) callout.setAttribute("heading", heading);
  if (live) callout.setAttribute("live", "");
  callout.textContent = body;
  return callout;
}

const meta = preview.type<{ args: CalloutArgs }>().meta({
  title: "Components/Callout",
  component: "orc-callout",
  tags: ["autodocs", "test"],
  args: {
    variant: "green",
    heading: "Done",
    body: "The build finished and shipped clean.",
    live: false,
  },
  argTypes: {
    variant: { control: "select", options: [...VARIANTS] },
    heading: { control: "text" },
    body: { control: "text" },
    live: { control: "boolean" },
  },
  render: (args) => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.append(createCallout(args.variant, args.body, args.heading, args.live));
    return wrap;
  },
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const callout = canvasElement.querySelector("orc-callout");
    await expect(callout?.getAttribute("variant")).toBe("green");
    const heading = callout?.shadowRoot?.querySelector<HTMLElement>(".heading");
    await expect(heading?.hidden).toBe(false);
    await expect(heading?.textContent).toBe("Done");
    const wrapper = callout?.shadowRoot?.querySelector<HTMLElement>(".callout");
    await expect(wrapper?.getAttribute("role")).toBe(null);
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
    wrap.style.flexDirection = "column";
    wrap.style.gap = "8px";

    wrap.append(
      createCallout("neutral", "No blockers on this run.", "Status"),
      createCallout("green", "The build finished and shipped clean.", "Done"),
      createCallout("yellow", "This run is stale and needs a refresh.", "Stale"),
      createCallout("red", "The last deploy failed and was rolled back.", "Escalated"),
      createCallout("purple", "This branch merged into main.", "Merged"),
      createCallout("cyan", "A reviewer requested changes.", "Review"),
      createCallout("orange", "Waiting on an approval gate.", "Gate"),
      createCallout("accent", "The agent is still working on this task.", "Working"),
    );

    return wrap;
  },
  play: async ({ canvasElement }) => {
    const callouts = [...canvasElement.querySelectorAll("orc-callout")];
    await expect(callouts).toHaveLength(8);
    await expect(callouts[0]?.getAttribute("variant")).toBe("neutral");
  },
});

export const WithHeading = meta.story({
  args: {
    variant: "green",
    heading: "Done",
    body: "The build finished and shipped clean.",
  },
  play: async ({ canvasElement }) => {
    const callout = canvasElement.querySelector("orc-callout");
    const heading = callout?.shadowRoot?.querySelector<HTMLElement>(".heading");
    await expect(heading?.hidden).toBe(false);
    await expect(heading?.textContent).toBe("Done");
  },
});

export const WithoutHeading = meta.story({
  args: {
    variant: "neutral",
    heading: "",
    body: "No heading here, body content only.",
  },
  play: async ({ canvasElement }) => {
    const callout = canvasElement.querySelector("orc-callout");
    const heading = callout?.shadowRoot?.querySelector<HTMLElement>(".heading");
    await expect(heading?.hidden).toBe(true);
  },
});

export const NeutralFallback = meta.story({
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    const callout = document.createElement("orc-callout");
    callout.textContent = "Untagged notice.";
    wrap.append(callout);
    return wrap;
  },
  play: async ({ canvasElement }) => {
    const callout = canvasElement.querySelector("orc-callout");
    await expect(callout?.getAttribute("variant")).toBe("neutral");
  },
});

export const Live = meta.story({
  args: {
    variant: "red",
    heading: "Escalated",
    body: "This run failed and needs attention.",
    live: true,
  },
  play: async ({ canvasElement }) => {
    const callout = canvasElement.querySelector("orc-callout");
    const wrapper = callout?.shadowRoot?.querySelector<HTMLElement>(".callout");
    await expect(wrapper?.getAttribute("role")).toBe("status");
    await expect(wrapper?.getAttribute("aria-live")).toBe("polite");
  },
});
