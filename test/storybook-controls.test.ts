import type { StoryContextForEnhancers } from "storybook/internal/types";
import { describe, expect, it } from "vitest";

import {
  configureControlsArgTypes,
  docgenDisabledArgTypes,
} from "../.storybook/controls";

function makeContext(
  component: unknown,
  initialArgs: Record<string, unknown>,
  argTypes: Record<string, unknown> = {},
): StoryContextForEnhancers {
  return {
    componentId: "components-test",
    title: "Components/Test",
    id: "components-test--default",
    name: "Default",
    component,
    parameters: {},
    tags: [],
    initialArgs,
    argTypes,
  } as unknown as StoryContextForEnhancers;
}

describe("configureControlsArgTypes", () => {
  it("runs as a first-pass enhancer so docgenServer does not skip it", () => {
    expect(configureControlsArgTypes.secondPass).toBeFalsy();
  });

  it("disables non-editable docgen-worker rows while preserving wired controls", () => {
    const enhanced = configureControlsArgTypes(
      makeContext(
        "orc-accordion",
        {
          label: "Advanced settings",
          body: "Changes take effect on the next run.",
          open: false,
          "heading-level": 0,
          "no-motion": false,
        },
        {
          label: { name: "label", control: { type: "text", disable: false } },
          body: { name: "body", control: { type: "text", disable: false } },
          open: { name: "open", control: { type: "boolean", disable: false } },
          "heading-level": {
            name: "heading-level",
            control: { type: "number", disable: false },
          },
          "no-motion": {
            name: "no-motion",
            control: { type: "boolean", disable: false },
          },
        },
      ),
    );

    // Non-editable docgen-worker keys are disabled cleanly without adding `name` overrides.
    expect(enhanced["toggle-event"]).toEqual({ control: { disable: true } });
    expect(enhanced["focus-method"]).toEqual({ control: { disable: true } });
    expect(enhanced["summary-slot"]).toEqual({ control: { disable: true } });
    expect(enhanced["default-slot"]).toEqual({ control: { disable: true } });
    expect(enhanced["summary-part"]).toEqual({ control: { disable: true } });
    expect(enhanced["label-part"]).toEqual({ control: { disable: true } });
    expect(enhanced["chevron-part"]).toEqual({ control: { disable: true } });
    expect(enhanced["panel-part"]).toEqual({ control: { disable: true } });

    // Wired initialArgs keep their interactive controls untouched.
    expect(enhanced.label?.control).toEqual({ type: "text", disable: false });
    expect(enhanced.open?.control).toEqual({ type: "boolean", disable: false });
    expect(enhanced["heading-level"]?.control).toEqual({
      type: "number",
      disable: false,
    });
    expect(enhanced["no-motion"]?.control).toEqual({
      type: "boolean",
      disable: false,
    });
  });

  it("disables unwired CEM attributes and CSS custom properties on callout and button", () => {
    const callout = docgenDisabledArgTypes("orc-callout", {
      variant: "green",
      heading: "Done",
      body: "Body",
    });
    expect(callout["default-slot"]).toEqual({ control: { disable: true } });
    expect(callout["callout-part"]).toEqual({ control: { disable: true } });
    expect(callout["heading-part"]).toEqual({ control: { disable: true } });
    expect(callout["--orc-chip"]).toEqual({ control: { disable: true } });
    expect(callout["--orc-radius-callout"]).toEqual({
      control: { disable: true },
    });
    // `live` is absent from initialArgs here, so it gets disabled.
    expect(callout.live).toEqual({ control: { disable: true } });
    // Wired args remain untouched.
    expect(callout.variant).toBeUndefined();
    expect(callout.heading).toBeUndefined();

    const button = docgenDisabledArgTypes("orc-button", {
      label: "Send",
      variant: "primary",
      size: "default",
      disabled: false,
      type: "button",
    });
    expect(button["default-slot"]).toEqual({ control: { disable: true } });
    expect(button["button-part"]).toEqual({ control: { disable: true } });
    expect(button["--orc-button-text"]).toEqual({ control: { disable: true } });
    expect(button["--orc-button-radius"]).toEqual({
      control: { disable: true },
    });
    expect(button.variant).toBeUndefined();
  });

  it("does not inject static fields like formAssociated on orc-range", () => {
    const range = docgenDisabledArgTypes("orc-range", {
      label: "Volume",
      value: 60,
      min: 0,
      max: 100,
      step: 5,
      disabled: false,
      "aria-valuetext": "",
    });
    expect("formAssociated" in range).toBe(false);
    expect(range.control).toEqual({ control: { disable: true } });
    expect("value-attr" in range).toBe(false);
    expect(range["input-part"]).toEqual({ control: { disable: true } });
    expect(range["label-part"]).toEqual({ control: { disable: true } });
    expect(range["value-part"]).toEqual({ control: { disable: true } });
    expect(range["input-event"]).toEqual({ control: { disable: true } });
    expect(range["change-event"]).toEqual({ control: { disable: true } });
  });

  it("returns existing argTypes unchanged when component is missing or unknown", () => {
    const existing = { foo: { name: "foo" } };
    expect(
      configureControlsArgTypes(makeContext(undefined, {}, existing)),
    ).toBe(existing);
    expect(
      docgenDisabledArgTypes("orc-does-not-exist", {}, existing),
    ).toBe(existing);
  });
});
