# Orc theme consumption

The package owns Orc's restrained swamp palette and non-color foundation tokens.
Consumers should import the package surfaces instead of copying values.

## CSS

Import tokens before application styles:

```css
@import "@orc-tools/orc-design-system/tokens.css";
```

Use the public `--orc-*` semantic roles:

- **Colour**: `--orc-bg` and `--orc-panel` are canvases; `--orc-text` and
  `--orc-heading` carry prose; `--orc-accent` is for interaction; `green`,
  `yellow`, `red`, `orange`, `purple`, and `cyan` retain the meanings documented
  in `.impeccable/design.json`. Small colored text should use `--orc-*-text` or
  `--orc-muted-strong`, and resting control edges should use `--orc-control-border`.
- **Space & radius**: `--orc-space-0` through `--orc-space-8` (4px scale), plus
  `--orc-radius-none`, `--orc-radius-sm`, `--orc-radius-md`, `--orc-radius-lg`,
  `--orc-radius-xl`, `--orc-radius-pill`, `--orc-radius-chip`, and
  `--orc-radius-callout`.
- **Typography**: `--orc-font-sans`, `--orc-font-mono`, `--orc-font-size-*`,
  `--orc-font-weight-*`, `--orc-line-height-*`, and `--orc-letter-spacing-*`
  (plus `--orc-type-*` composite roles via `typography.css`).
- **Motion, borders, layers & opacity**: `--orc-duration-instant`,
  `--orc-duration-fast`, `--orc-duration-normal`, `--orc-ease-standard`,
  `--orc-ease-out`, `--orc-border-width*`, `--orc-focus-ring`,
  `--orc-focus-offset`, `--orc-z-*`, and `--orc-opacity-disabled`.

The stylesheet follows system preference by default. An explicit
`data-theme="light"` or `data-theme="dark"` on the root wins in either
direction. Use the exported controller and parser-time `preflight.js` when a
consumer offers a persisted theme choice.

## JSON (Legacy palette & W3C DTCG 2025.10)

### W3C Design Tokens Format Module 2025.10 (`tokens.dtcg.json`)

Standards-compliant tools, Figma token sync, Style Dictionary, and typed TS
consumers can import the full DTCG 2025.10 token set (typed via `OrcDtcgTokens`):

```ts
import dtcgTokens from "@orc-tools/orc-design-system/tokens.dtcg.json";

const dayBgHex = dtcgTokens.color.day.bg.$value.hex;
const spaceMd = dtcgTokens.space["4"].$value; // { value: 16, unit: "px" }
```

### Backwards-compatible colour JSON (`tokens.json`)

Build tools and non-CSS consumers that expect flat hex maps can import
`tokens.json` (typed via `OrcTokens`):

```ts
import tokens from "@orc-tools/orc-design-system/tokens.json";

const lightThemeColor = tokens.day.bg;
const darkThemeColor = tokens.night.bg;
const lightGate = tokens.derived.day.gate;
```

The schema is `{ day, night, derived }`. CSS maps `day` to light and `night` to
dark; both hold the 16 raw semantic roles. `derived.day` and `derived.night`
hold all 14 derived roles resolved to hex per theme (`gate`, `muted-strong`,
the six `*-text` roles, `accent-strong`, `control-border`, and the three
`button-hover*` roles). One generator (`scripts/sync-theme.mjs`) emits CSS,
`tokens.json`, and `tokens.dtcg.json` from `src/theme/orc-tokens.json` and
`src/theme/foundations.tokens.json`, so none can drift.

## Brand assets

The package exports `assets/orc-logo.svg` and `assets/orc-icon.svg`. Their
first-party artwork may compose palette colors, but embedded artwork colors do
not create additional UI token meanings.

## Adoption

1. Import `tokens.css` before app styles and map legacy variables temporarily.
2. Load the classic `preflight.js` synchronously in `<head>` when persistence is needed.
3. Initialize one `createThemeController` per document with `tokens.day.bg` and `tokens.night.bg` as theme colors.
4. Verify system, explicit light, explicit dark, contrast, focus, and reduced motion before removing aliases.

Orc itself remains a downstream consumer. Updating Orc's embedded declarations
belongs in a separate adoption change after this package surface is approved.
