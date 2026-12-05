import type { StoryContextForEnhancers } from "storybook/internal/types";
import { describe, expect, it } from "vitest";

import {
  configureControlsArgTypes,
  extractCustomElementArgTypes,
  extractCustomElementDescription,
  parseUnionLiteralOptions,
} from "../.storybook/controls";

describe("parseUnionLiteralOptions", () => {
  it("parses double-quoted and single-quoted string unions", () => {
    expect(parseUnionLiteralOptions('"primary"|"ghost"')).toEqual([
      "primary",
      "ghost",
    ]);
    expect(
      parseUnionLiteralOptions(
        '"neutral" | "green" | "yellow" | "red" | "purple" | "cyan" | "orange" | "accent"',
      ),
    ).toEqual([
      "neutral",
      "green",
      "yellow",
      "red",
      "purple",
      "cyan",
      "orange",
      "accent",
    ]);
    expect(parseUnionLiteralOptions("'sm' | 'md' | 'lg'")).toEqual([
      "sm",
      "md",
      "lg",
    ]);
  });

  it("returns null for non-union or non-literal types", () => {
    expect(parseUnionLiteralOptions(undefined)).toBeNull();
    expect(parseUnionLiteralOptions("string")).toBeNull();
    expect(parseUnionLiteralOptions("boolean")).toBeNull();
    expect(parseUnionLiteralOptions("string | number")).toBeNull();
    expect(parseUnionLiteralOptions('"only-one"')).toBeNull();
  });
});

describe("extractCustomElementArgTypes", () => {
  it("keeps colliding attributes intact and namespaces parts/events", () => {
    const callout = extractCustomElementArgTypes("orc-callout");
    expect(callout).toBeDefined();
    expect(callout!.heading?.table?.category).toBe("attributes");
    expect(callout!.heading?.description).toContain("Bold heading line");
    expect(callout!["part:heading"]?.table?.category).toBe("css shadow parts");
    expect(callout!["part:heading"]?.name).toBe("heading");
    expect(callout!["part:heading"]?.control).toEqual({ disable: true });

    expect(callout!.variant?.type).toEqual({
      name: "enum",
      value: [
        "neutral",
        "green",
        "yellow",
        "red",
        "purple",
        "cyan",
        "orange",
        "accent",
      ],
    });
    expect(callout!.variant?.control).toEqual({
      type: "select",
      disable: false,
    });
    expect(callout!["--orc-chip"]?.table?.category).toBe(
      "css custom properties",
    );
    expect(callout!["--orc-chip"]?.control).toEqual({ disable: true });

    const chip = extractCustomElementArgTypes("orc-chip");
    expect(chip!.dot?.table?.category).toBe("attributes");
    expect(chip!["part:dot"]?.table?.category).toBe("css shadow parts");
    expect(chip!["part:dot"]?.control).toEqual({ disable: true });

    const range = extractCustomElementArgTypes("orc-range");
    expect(range!.label?.table?.category).toBe("attributes");
    expect(range!.value?.table?.category).toBe("attributes");
    expect(range!["part:label"]?.table?.category).toBe("css shadow parts");
    expect(range!["part:value"]?.table?.category).toBe("css shadow parts");

    const menu = extractCustomElementArgTypes("orc-menu");
    expect(menu!.open?.table?.category).toBe("attributes");
    expect(menu!["event:open"]?.table?.category).toBe("events");
    expect(menu!["event:open"]?.control).toEqual({ disable: true });

    const button = extractCustomElementArgTypes("orc-button");
    expect(button!.variant?.control).toEqual({
      type: "radio",
      disable: false,
    });
    expect(button!.variant?.options).toEqual(["primary", "ghost"]);
  });

  it("extracts component descriptions and returns undefined for unknown tags", () => {
    expect(extractCustomElementDescription("orc-callout")).toContain(
      "block-level notice",
    );
    expect(extractCustomElementArgTypes("orc-does-not-exist")).toBeUndefined();
    expect(
      extractCustomElementDescription("orc-does-not-exist"),
    ).toBeUndefined();
  });
});

describe("configureControlsArgTypes", () => {
  it("disables unwired CEM attributes/properties and non-editable docs rows", () => {
    const context = {
      componentId: "components-button",
      title: "Components/Button",
      id: "components-button--primary",
      name: "Primary",
      parameters: {},
      tags: [],
      initialArgs: {
        variant: "primary",
        label: "Send",
      },
      argTypes: {
        variant: {
          name: "variant",
          type: { name: "enum", value: ["primary", "ghost"] },
          options: ["primary", "ghost"],
          control: { type: "radio", disable: false },
          table: { category: "attributes" },
        },
        disabled: {
          name: "disabled",
          type: { name: "boolean" },
          control: { type: "boolean", disable: false },
          table: { category: "attributes" },
        },
        input: {
          name: "input",
          type: { name: "string" },
          control: { type: "text", disable: false },
          table: { category: "properties" },
        },
        label: {
          name: "label",
          type: { name: "string" },
          control: { type: "text", disable: false },
        },
        toggle: {
          name: "toggle",
          type: { name: "other", value: "void" },
          table: { category: "events" },
        },
      },
    } as unknown as StoryContextForEnhancers;

    const enhanced = configureControlsArgTypes(context);
    expect(enhanced.variant?.control).toEqual({
      type: "radio",
      disable: false,
    });
    expect(enhanced.label?.control).toEqual({ type: "text", disable: false });
    expect(enhanced.disabled?.control).toEqual({ disable: true });
    expect(enhanced.input?.control).toEqual({ disable: true });
    expect(enhanced.toggle?.control).toEqual({ disable: true });
  });
});
