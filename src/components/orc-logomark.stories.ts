import { expect } from "storybook/test";

import preview from "../../.storybook/preview";
import { OrcLogomark } from "./orc-logomark";
import { OrcNavbar } from "./orc-navbar";

if (!customElements.get("orc-logomark")) {
  customElements.define("orc-logomark", OrcLogomark);
}
if (!customElements.get("orc-navbar")) {
  customElements.define("orc-navbar", OrcNavbar);
}

interface LogomarkArgs {
  size: "sm" | "md" | "lg";
  product: string;
}

function createLogomark(size?: "sm" | "md" | "lg", product?: string): HTMLElement {
  const mark = document.createElement("orc-logomark");
  if (size) mark.setAttribute("size", size);
  if (product) mark.setAttribute("product", product);
  return mark;
}

const meta = preview.type<{ args: LogomarkArgs }>().meta({
  title: "Components/Logomark",
  component: "orc-logomark",
  tags: ["autodocs", "test"],
  args: {
    size: "md",
    product: "design-system",
  },
  argTypes: {
    size: { control: "radio", options: ["sm", "md", "lg"] },
    product: { control: "text" },
  },
  render: (args) => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.append(createLogomark(args.size, args.product));
    return wrap;
  },
});

export default meta;

export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector("orc-logomark");
    const word = mark?.shadowRoot?.querySelector(".word");
    await expect(word?.textContent?.trim()).toBe("/orc design-system");
  },
});

export const WithoutProduct = meta.story({
  args: {
    product: "",
  },
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector("orc-logomark");
    const product = mark?.shadowRoot?.querySelector(".product");
    await expect(product?.textContent).toBe("");
  },
});

export const Sizes = meta.story({
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.alignItems = "flex-start";
    wrap.style.gap = "16px";

    wrap.append(
      createLogomark("sm", "design-system"),
      createLogomark("md", "design-system"),
      createLogomark("lg", "design-system"),
    );

    return wrap;
  },
  play: async ({ canvasElement }) => {
    const marks = [...canvasElement.querySelectorAll("orc-logomark")];
    await expect(marks.map((m) => m.getAttribute("size"))).toEqual([
      "sm",
      "md",
      "lg",
    ]);
  },
});

export const InNavbar = meta.story({
  render: (args) => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface";

    const navbar = document.createElement("orc-navbar");
    navbar.setAttribute("brand-label", "Orc Design System");
    const brand = createLogomark(args.size, args.product);
    brand.setAttribute("slot", "brand");
    navbar.append(brand);

    wrap.append(navbar);
    return wrap;
  },
});

export const UnknownSizeFallsBackToMedium = meta.story({
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const wrap = document.createElement("div");
    wrap.className = "story-surface story-stack";
    wrap.append(createLogomark("xl" as "lg", "design-system"));
    return wrap;
  },
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector("orc-logomark");
    await expect(mark?.getAttribute("size")).toBe("md");
  },
});
