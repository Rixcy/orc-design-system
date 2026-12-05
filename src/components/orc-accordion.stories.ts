import { expect, userEvent } from "storybook/test";

import preview from "../../.storybook/preview";
import { defineOrcElements } from "../define";
import type { OrcAccordion } from "./orc-accordion";

defineOrcElements();

interface AccordionArgs {
  label: string;
  open: boolean;
  headingLevel: number;
  noMotion: boolean;
}

function createAccordion(args: AccordionArgs): HTMLElement {
  const surface = document.createElement("div");
  surface.className = "story-surface story-stack";

  const section = document.createElement("orc-accordion") as OrcAccordion;
  section.label = args.label;
  if (args.open) section.setAttribute("open", "");
  if (args.headingLevel > 0) section.setAttribute("heading-level", String(args.headingLevel));
  if (args.noMotion) section.setAttribute("no-motion", "");
  section.innerHTML = "<p>Changes take effect on the next run.</p>";

  surface.append(section);
  return surface;
}

const meta = preview.meta({
  title: "Components/Accordion",
  component: "orc-accordion",
  tags: ["autodocs", "test"],
  args: {
    label: "Advanced settings",
    open: false,
    headingLevel: 0,
    noMotion: false,
  },
  argTypes: {
    label: { control: "text" },
    open: { control: "boolean" },
    headingLevel: { control: "number" },
    noMotion: { control: "boolean" },
  },
  render: (args: AccordionArgs) => createAccordion(args),
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector<OrcAccordion>("orc-accordion")!;
    await userEvent.click(section.shadowRoot!.querySelector("button")!);
    await expect(section.open).toBe(true);
    await userEvent.keyboard("{Enter}");
    await expect(section.open).toBe(false);
  },
});

export const Expanded = meta.story({
  args: {
    open: true,
    noMotion: true,
  },
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector<OrcAccordion>("orc-accordion")!;
    const button = section.shadowRoot!.querySelector("button")!;
    await expect(section.open).toBe(true);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(section.querySelector("p")).toBeVisible();
  },
});

export const WithHeadingLevel = meta.story({
  args: {
    open: true,
    headingLevel: 3,
    noMotion: true,
  },
  render: (args: AccordionArgs) => {
    const surface = document.createElement("div");
    surface.className = "story-surface story-stack";

    const section = document.createElement("orc-accordion") as OrcAccordion;
    if (args.open) section.setAttribute("open", "");
    if (args.headingLevel > 0) section.setAttribute("heading-level", String(args.headingLevel));
    if (args.noMotion) section.setAttribute("no-motion", "");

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
    const section = canvasElement.querySelector<OrcAccordion>("orc-accordion")!;
    const header = section.shadowRoot!.querySelector(".header")!;
    await expect(header).toHaveAttribute("role", "heading");
    await expect(header).toHaveAttribute("aria-level", "3");
  },
});
