import { expect, userEvent } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcAccordion } from "./orc-accordion";

defineOrcElements();

interface AccordionArgs {
  label: string;
  body: string;
  open: boolean;
  "heading-level": number;
  "no-motion": boolean;
}

function renderAccordion(args: AccordionArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface story-stack";

  const section = document.createElement("orc-accordion") as OrcAccordion;
  section.label = args.label;
  if (args.open) section.setAttribute("open", "");
  const headingLevel = args["heading-level"];
  if (Number.isInteger(headingLevel) && headingLevel >= 1 && headingLevel <= 6) {
    section.setAttribute("heading-level", String(headingLevel));
  }
  if (args["no-motion"]) section.setAttribute("no-motion", "");

  const body = document.createElement("p");
  body.textContent = args.body;
  section.append(body);

  surface.append(section);
  return surface;
}

const meta = preview.type<{ args: AccordionArgs }>().meta({
  title: "Components/Accordion",
  component: "orc-accordion",
  tags: ["autodocs", "test"],
  args: {
    label: "Advanced settings",
    body: "Changes take effect on the next run.",
    open: false,
    "heading-level": 0,
    "no-motion": false,
  },
  argTypes: {
    label: { control: "text" },
    body: { control: "text" },
    open: { control: "boolean" },
    "heading-level": {
      control: { type: "number", min: 0, max: 6, step: 1 },
      description: "Heading rank (1-6); 0 omits the heading role.",
    },
    "no-motion": { control: "boolean" },
  },
  render: (args) => renderAccordion(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector("orc-accordion")!;
    await userEvent.click(section.shadowRoot!.querySelector("button")!);
    await expect(section.open).toBe(true);
    await userEvent.keyboard("{Enter}");
    await expect(section.open).toBe(false);
  },
});

export const Open = meta.story({
  args: {
    open: true,
    "no-motion": true,
  },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector("orc-accordion")!;
    const button = section.shadowRoot!.querySelector("button")!;
    await expect(section.open).toBe(true);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(section.querySelector("p")).toBeVisible();
  },
});

export const WithHeadingLevel = meta.story({
  args: {
    open: true,
    "heading-level": 3,
    "no-motion": true,
  },
  render: (args) => {
    const surface = document.createElement("div");
    surface.className = "story-surface story-stack";

    const section = document.createElement("orc-accordion") as OrcAccordion;
    if (args.open) section.setAttribute("open", "");
    const headingLevel = args["heading-level"];
    if (Number.isInteger(headingLevel) && headingLevel >= 1 && headingLevel <= 6) {
      section.setAttribute("heading-level", String(headingLevel));
    }
    if (args["no-motion"]) section.setAttribute("no-motion", "");

    const summary = document.createElement("span");
    summary.slot = "summary";
    summary.textContent = "Notifications";

    const body = document.createElement("p");
    body.textContent = "Notify when builds finish or fail.";

    section.append(summary, body);
    surface.append(section);
    return surface;
  },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector("orc-accordion")!;
    const header = section.shadowRoot!.querySelector(".header")!;
    await expect(header).toHaveAttribute("role", "heading");
    await expect(header).toHaveAttribute("aria-level", "3");
  },
});
