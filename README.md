<p align="center">
  <img src="src/assets/orc-design-system-logo.svg" alt="/orc Design System" width="520">
</p>

<p align="center"><b>Framework-neutral Orc design foundations and Web Components — one swamp palette, shared everywhere.</b></p>

Orc Design System is the single source of truth for Orc's restrained swamp
identity: a 16-color semantic palette, type and motion rules, and a small set of
standards-based Web Components. Everything ships as plain CSS, JSON, and custom
elements, so any framework — or none — can consume it without copying color
values around.

## What it ships

- **Design tokens** — `--orc-*` CSS custom properties covering the 16-color
  day/night swamp palette, 14 derived roles, spacing (`0`–`8`), corner radii,
  granular typography primitives, motion timings/easings, border widths, z-index
  layers, focus geometry, and disabled opacity. Ships both as a standards-compliant
  **W3C DTCG 2025.10** JSON export (`tokens.dtcg.json`) and as the
  backwards-compatible `{ day, night, derived }` hex map (`tokens.json`).
  Green, yellow, red, orange, purple, and cyan keep the fixed meanings
  documented in `.impeccable/design.json`.
- **Automatic theming** — the stylesheet follows system preference by default;
  an explicit `data-theme="light"` / `data-theme="dark"` on the root wins either
  way. A parser-time `preflight.js` avoids the first-paint flash for persisted
  choices.
- **Web Components** registered with `defineOrcElements()` include
  `<orc-accordion>`, `<orc-button>`, `<orc-callout>`, `<orc-checkbox>`,
  `<orc-chip>`, `<orc-combobox>`, `<orc-copy-button>`, `<orc-dialog>`,
  `<orc-icon-button>`, `<orc-input>`, `<orc-logomark>`, `<orc-menu>`,
  `<orc-navbar>`, `<orc-range>`, `<orc-segmented>`, `<orc-select>`,
  `<orc-split-button>`, `<orc-status-dot>`, `<orc-stepper>`, `<orc-switch>`,
  `<orc-tabs>`, `<orc-textarea>`, `<orc-theme-toggle>`, `<orc-toast-stack>`
  and `<orc-tooltip>`.
- **Utility CSS** — opt-in `scrollbar.css` (`.orc-scrollbar`), `typography.css`
  (`--orc-type-*` variables + `.orc-type-*` classes), and `prose.css`
  (`.orc-prose`, the Markdown typography block).
- **Fonts** — opt-in Inter (body) and JetBrains Mono (code); the platform sans
  and mono stacks are the default so nothing is required.
- **Preflight & assets** — the theme preflight snippet plus the packaged 3D Orc
  icon (`orc-icon.png`).

## Install

[Bun](https://bun.sh/) is the project's package manager and script runner.

```bash
bun install
```

## Usage

Import the tokens before your application styles, then use the public roles:

```css
@import "@orc-tools/orc-design-system/tokens.css";

.card {
  background: var(--orc-panel);
  color: var(--orc-text);
  border: 1px solid var(--orc-border);
}
```

Register the components and let the controller manage theme:

```ts
import { defineOrcElements } from "@orc-tools/orc-design-system/define";

defineOrcElements();
// <orc-navbar> and <orc-theme-toggle> are now usable in your markup.
```

Non-CSS and standards-based consumers can import either the full W3C DTCG
2025.10 token set or the flat `{ day, night, derived }` hex palette (both with
TypeScript types):

```ts
import dtcgTokens from "@orc-tools/orc-design-system/tokens.dtcg.json";
import tokens from "@orc-tools/orc-design-system/tokens.json";

const lightThemeColor = tokens.day.bg;
const darkThemeColor = tokens.night.bg;
const lightGate = tokens.derived.day.gate;
const space4 = dtcgTokens.space["4"].$value;
```

See [`docs/theme-consumption.md`](docs/theme-consumption.md) for the full theming
contract and the list of derived roles.

## Shared controls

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

### Context menus and command palettes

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

### Adopting these controls in Orc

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

## Upgrading

Each breaking release ships a migration beside it. From a consumer project:

```bash
npx @orc-tools/orc-design-system@latest upgrade --dry-run   # show what would change
npx @orc-tools/orc-design-system@latest upgrade             # bump, install, migrate
```

`upgrade` moves the dependency to the version of the CLI you ran, installs with
whichever package manager the lockfile names, then applies the migrations. Use
`migrate` instead when the dependency is already at the target version and you
only want the codemods.

Pin the CLI with `@latest` (or `@5.0.0`): a bare `npx` resolves the copy already
in `node_modules`, which neither knows about the new version nor ships its
migration.

Mechanical changes are applied; anything that is a design decision is reported
for you to settle. A new breaking release needs a matching
`migrations/<version>-<slug>.mjs`.

To move multiple local consumers at once, create a local gitignored
`consumers.json` (an array of relative paths, e.g. `["../my-app"]`) and run
from this repo:

```bash
bun run rollout --dry-run     # per-project report, no writes
bun run rollout               # branch, bump, migrate, build, test, commit
bun run rollout --pr          # ...and push + open PRs
```

Projects with uncommitted changes are skipped, a failed build stops that project
only, and nothing is pushed without `--pr`.

## Develop

```bash
bun run storybook       # component workbench + docs at :6006
bun run test            # unit + browser tests (Vitest)
bun run test:a11y       # Storybook + docs site WCAG 2.2 AA checks
bun run typecheck       # type-only pass
bun run build           # theme check → Vite build → static assets → verify
```

`bun run consumer:proof` packs the library and builds a real Vite consumer to
prove the published package works end to end.

## The palette is the API

Consumers import token surfaces instead of copying hex values, so the swamp
identity can evolve in one place. Ordinary UI color must always flow through the
semantic `--orc-*` roles — the logo and icon artwork keep their own first-party
colors and never define interface token meaning.

## License

The **code** — tokens, components, styles, and scripts — is [MIT](LICENSE). Fork
it, ship it, sell it; keep the copyright notice.

The **marks are not**. The Orc name and the emblem, icon, and lockup artwork
(`orc-icon.png`, `orc-mark.png`, `orc-design-system-logo.svg`) are reserved — no
trademark or brand licence is granted here. Build on the system, but use your own
identity. See [`src/assets/ASSETS.md`](src/assets/ASSETS.md) for their provenance.

The packaged fonts carry their own terms: Inter and JetBrains Mono are
distributed under the SIL Open Font License 1.1 (see
[`src/assets/fonts/PROVENANCE.md`](src/assets/fonts/PROVENANCE.md)). They are
opt-in — the default stacks are the platform sans and mono.
