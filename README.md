<p align="center">
  <img src=".github/banner.png" alt="/orc Design System — Framework-neutral foundations and Web Components" width="100%">
</p>

Framework-neutral design tokens and 25 accessible Web Components sharing one restrained day/night swamp palette.

**[ds.orc.tools ↗](https://ds.orc.tools)** · [Storybook ↗](https://storybook.orc.tools) · [Theming](docs/theme-consumption.md) · [Controls](docs/controls.md) · [Upgrading](docs/upgrading.md)

<table>
  <tr>
    <td width="50%"><img src=".github/readme-tokens.png" alt="Live Orc Foundations color tokens across Night and Day themes"></td>
    <td width="50%"><img src=".github/readme-components.png" alt="Live Orc Web Components in dark and light themes"></td>
  </tr>
</table>

## Quick Start

```bash
npm install @orc-tools/orc-design-system
```

```ts
import "@orc-tools/orc-design-system/tokens.css";
import "@orc-tools/orc-design-system/components.css";
import { defineOrcElements } from "@orc-tools/orc-design-system/define";

defineOrcElements();
```

Ordinary UI colors flow through semantic `--orc-*` tokens; W3C DTCG 2025.10 (`tokens.dtcg.json`) and flat `{ day, night, derived }` (`tokens.json`) exports are covered in [`docs/theme-consumption.md`](docs/theme-consumption.md).

## Develop

```bash
bun install
bun run dev            # local component workbench
bun run storybook      # component docs at :6006
bun run test           # unit tests (Vitest)
bun run test:a11y      # Storybook + site WCAG 2.2 AA checks
bun run build          # theme check, Vite build, static assets, verify
```

`bun run readme-assets` regenerates the banner and README screenshots from the live local workbench.

## License

Code is [MIT](LICENSE). The Orc name, icon, emblem, and lockup marks are reserved (see [`src/assets/ASSETS.md`](src/assets/ASSETS.md)); opt-in Inter and JetBrains Mono fonts are SIL OFL 1.1 (see [`src/assets/fonts/PROVENANCE.md`](src/assets/fonts/PROVENANCE.md)).
