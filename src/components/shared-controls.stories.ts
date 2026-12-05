import { expect } from "storybook/test";

import preview from "../../.storybook/preview";

const meta = preview.meta({
  title: "Components/Shared controls",
  tags: ["autodocs", "test"],
});

export default meta;

export const RadioGroup = meta.story({
  render: () => {
    const surface = document.createElement("div");
    surface.className = "story-surface story-stack";
    surface.innerHTML = `
      <fieldset class="orc-radio-group">
        <legend>Play a sound</legend>
        <label><input type="radio" name="when" value="all" checked> Every run</label>
        <label><input type="radio" name="when" value="errors"> Only on errors</label>
        <label><input type="radio" name="when" value="never" disabled> Never (disabled)</label>
      </fieldset>
    `;
    return surface;
  },
  play: async ({ canvasElement }) => {
    const radios = [...canvasElement.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    await expect(radios).toHaveLength(3);
    await expect(radios[0]?.checked).toBe(true);
    await expect(radios[2]).toBeDisabled();
  },
});

export const Keycaps = meta.story({
  render: () => {
    const surface = document.createElement("div");
    surface.className = "story-surface story-stack";
    surface.innerHTML = `
      <p>Press <kbd class="orc-kbd">Esc</kbd> or <kbd class="orc-kbd">⌘K</kbd> to dismiss.</p>
    `;
    return surface;
  },
  play: async ({ canvasElement }) => {
    const keycaps = canvasElement.querySelectorAll(".orc-kbd");
    await expect(keycaps).toHaveLength(2);
  },
});

export const Spinner = meta.story({
  render: () => {
    const surface = document.createElement("div");
    surface.className = "story-surface story-stack";
    surface.innerHTML = `
      <span role="status"><span class="orc-spinner" aria-hidden="true"></span> Saving changes</span>
    `;
    return surface;
  },
  play: async ({ canvasElement }) => {
    const status = canvasElement.querySelector('[role="status"]');
    await expect(status).toHaveTextContent("Saving changes");
  },
});
