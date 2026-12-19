# Shared controls and Web Components

`defineOrcElements()` registers all 25 standards-based Web Components:

`<orc-accordion>`, `<orc-button>`, `<orc-callout>`, `<orc-checkbox>`,
`<orc-chip>`, `<orc-combobox>`, `<orc-copy-button>`, `<orc-dialog>`,
`<orc-icon-button>`, `<orc-input>`, `<orc-logomark>`, `<orc-menu>`,
`<orc-navbar>`, `<orc-range>`, `<orc-segmented>`, `<orc-select>`,
`<orc-split-button>`, `<orc-status-dot>`, `<orc-stepper>`, `<orc-switch>`,
`<orc-tabs>`, `<orc-textarea>`, `<orc-theme-toggle>`, `<orc-toast-stack>`,
and `<orc-tooltip>`.

Opt-in utility stylesheets and fonts:

- `scrollbar.css` (`.orc-scrollbar`), `typography.css` (`--orc-type-*` variables and `.orc-type-*` classes), and `prose.css` (`.orc-prose`, the Markdown typography block).
- `fonts.css` for opt-in Inter (body) and JetBrains Mono (code); platform sans and mono stacks are the default so nothing is required.
- `preflight.js` for parser-time persisted theme loading, plus the packaged 3D Orc icon (`assets/orc-icon.png`).

## Form and overlay controls

Import `@orc-tools/orc-design-system/components.css` alongside the tokens for
keycaps, spinners and radio groups. The custom elements carry their own styles.

```html
<form>
  <orc-accordion open heading-level="3">
    <span slot="summary">Notifications</span>
    <fieldset class="orc-radio-group">
      <legend>Play a sound</legend>
      <label><input type="radio" name="when" value="all" checked> Every run</label>
      <label><input type="radio" name="when" value="errors"> Only on errors</label>
    </fieldset>
    <orc-range label="Volume" name="volume" min="0" max="100" step="5" value="65"></orc-range>
    <orc-select name="sound" label="Sound">
      <option value="bell">Bell</option>
      <option value="custom" disabled>Custom</option>
    </orc-select>
  </orc-accordion>
</form>
<orc-tooltip text="Keep this run at the top">
  <orc-icon-button label="Pin run" pressed="false">☆</orc-icon-button>
</orc-tooltip>
<kbd class="orc-kbd">Esc</kbd>
<span role="status"><span class="orc-spinner" aria-hidden="true"></span> Saving</span>
<orc-toast-stack></orc-toast-stack>
```

- Set `accordion.open` and listen on the section itself for `toggle`. Use
  `label` for plain text or the summary slot for non-interactive content.
  `no-motion` makes measurement immediate. Reduced motion also stops the fold.
- Read `range.value` on `input` or `change`. For discrete labels update
  `aria-valuetext` as the value changes. A named range submits its current
  string value. Named selects submit one entry per enabled selection in
  option order. Use `new FormData(form).getAll("sound")` for multiple values.
  Disable a control to exclude it. Collapsing its section preserves its value.
- Give a tooltip one focusable child with its own accessible name. Keep
  `text` brief and supplemental. Hover or focus to show it and press Escape
  to dismiss. For a toggle, the caller sets `pressed` to `"true"` or `"false"`.
  Omit the attribute on momentary actions. Links retain link semantics.
- Mount a toast stack once. A zero duration or loading tone keeps a toast
  open. Timers pause on hover, focus or when the document is hidden.
  Actions dismiss by default. Call `handle.dismiss()` to close programmatically.
  Only the message is announced. Errors use `alert` and other tones use `status`.

```js
const pin = document.querySelector("orc-icon-button");
pin.onclick = () => { pin.pressed = !pin.pressed; };

const stack = document.querySelector("orc-toast-stack");
const handle = stack.show("Saving settings", { tone: "loading" });
// When saving completes
handle.update({
  title: "Settings saved",
  tone: "success",
  actions: [{ label: "Review", onClick: () => document.querySelector("orc-range").focus() }],
});
```

## Context menus and command palettes

Use `<orc-menu context label="Actions">` with slotted `role="menuitem"` buttons.
Pass the invoking element for focus return and optional viewport coordinates.
The caller owns checked states on `menuitemcheckbox` and `menuitemradio`.

```js
const menu = document.querySelector("orc-menu[context]");
const row = document.querySelector("button[data-row]");
row.addEventListener("contextmenu", event => {
  event.preventDefault();
  menu.showAt(row, { x: event.clientX, y: event.clientY });
});
row.addEventListener("keydown", event => {
  if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
    event.preventDefault();
    menu.showAt(row);
  }
});
```

For a command palette put `<orc-combobox label="Find a command"></orc-combobox>`
inside `<orc-dialog heading="Commands">`. Bind the app's shortcut to the
dialog's `show()` method. Keep command execution and routing in the app.

```js
const dialog = document.querySelector("orc-dialog");
const commands = dialog.querySelector("orc-combobox");
commands.options = [{
  id: "navigation", label: "Navigation",
  options: [{ id: "settings", label: "Open settings" }],
}];
commands.addEventListener("activate", event => {
  dialog.close();
  if (event.detail.id === "settings") location.hash = "settings";
});
```

## Adopting these controls in Orc

Upgrade the vendored package and adapters together. Remove `OrcPaneSelect`
and `OrcPaneMenu` from `ui/vendor/orc-ds.entry.js` to avoid duplicate form
entries and scroll listeners. Drop the local accordion registration. Replace
`exposeThemeHooks` and `seamlessSplitButton` in `ui/vendor/orc-ds.build.mjs`
with the shipped parts and tokens. These rewrites expect exact compiled text.
Keep separate app-specific animation, pointer and typography customizations
under review when rebuilding the bundle. Migrate tooltips and toast callers
one at a time, removing duplicate titles and announcements at each call site.

Use `::part(button)` on buttons, `::part(trigger)` and `::part(option)` on
selects, and `::part(dialog)`, `::part(header)`, `::part(body)` and
`::part(footer)` on dialogs. Dialogs read `--orc-dialog-bg`,
`--orc-dialog-radius`, `--orc-dialog-border-color`, `--orc-dialog-border-width`
and `--orc-dialog-shadow` with the existing `--dialog-*` fallbacks.
Filled splits overlap by 1px via `--orc-split-button-overlap`. Disable both
the primary Orc button and the split to dim the pair once.
