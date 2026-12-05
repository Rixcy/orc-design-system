import { readFile, realpath, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const sourcePath = resolve(root, "src/theme/orc-tokens.json");
const foundationsPath = resolve(root, "src/theme/foundations.tokens.json");
const targetPath = resolve(root, "src/styles/tokens.css");
const typographyTargetPath = resolve(root, "src/styles/typography.css");

const DTCG_SCHEMA = "https://www.designtokens.org/schemas/2025.10/format.json";

const colorDescriptions = {
  bg: "Primary page canvas background.",
  panel: "Elevated surface background for panels, cards, and inputs.",
  border: "Structural hairline border for panels and dividers.",
  text: "Default body copy and prose ink.",
  heading: "High-emphasis ink for headings and primary text.",
  muted: "Low-emphasis secondary ink (use muted-strong for small text).",
  accent: "Informational blue accent for active/interactive markers.",
  "accent-soft": "Soft tint surface for highlighted lines and selections.",
  chip: "Neutral chip and badge surface fill.",
  code: "Inline code and code block surface background.",
  green: "Interaction and passing status green.",
  yellow: "Warning status yellow.",
  red: "Failure and destructive status red.",
  purple: "Lineage status purple.",
  cyan: "Informational data status cyan.",
  orange: "Gate and attention status orange.",
};

const derivedColorDescriptions = {
  gate: "High-contrast gate status text derived from orange.",
  "muted-strong": "AA-compliant muted text mixed toward heading.",
  "accent-text": "AA-compliant accent text.",
  "red-text": "AA-compliant error text.",
  "yellow-text": "AA-compliant warning text.",
  "green-text": "AA-compliant success text.",
  "purple-text": "AA-compliant lineage text.",
  "cyan-text": "AA-compliant cyan text.",
  "orange-text": "AA-compliant orange text.",
  "accent-strong": "High-contrast accent fill and text.",
  "control-border": "AA non-text contrast border for resting controls.",
  "button-hover": "Subtle green-tinted hover surface over canvas.",
  "button-hover-chip": "Subtle green-tinted hover surface over chip.",
  "button-hover-strong": "Strong accent hover fill.",
};

// Derived roles, declared once so the stylesheet and the packaged JSON cannot drift.
// `mix(a, percent, b)` mirrors CSS `color-mix(in srgb, …)`; `alias(role)` mirrors `var(--orc-role)`.
const themeDerivations = {
  day: {
    gate: mix("orange", 60, "heading"),
    "muted-strong": mix("muted", 45, "heading"),
    "accent-text": mix("accent", 70, "heading"),
    "red-text": mix("red", 60, "heading"),
    "yellow-text": mix("yellow", 70, "heading"),
    "green-text": mix("green", 70, "heading"),
    "purple-text": mix("purple", 65, "heading"),
    "cyan-text": mix("cyan", 60, "heading"),
    "orange-text": mix("orange", 60, "heading"),
    "accent-strong": mix("accent", 70, "heading"),
  },
  night: {
    gate: alias("orange"),
    "muted-strong": mix("muted", 45, "heading"),
    "accent-text": alias("accent"),
    "red-text": alias("red"),
    "yellow-text": alias("yellow"),
    "green-text": alias("green"),
    "purple-text": alias("purple"),
    "cyan-text": alias("cyan"),
    "orange-text": alias("orange"),
    "accent-strong": alias("accent"),
  },
};

// Declared once on :root; they reference theme-dependent roles, so they resolve per theme.
const sharedDerivations = {
  "control-border": mix("border", 65, "heading"),
  // Green, not accent: the controls these tint already fill and focus in green,
  // so an accent-blue hover put a second interaction colour on the same button.
  "button-hover": mix("green", 10, "bg"),
  "button-hover-chip": mix("green", 12, "chip"),
  // Still accent: this is the accent family's own strong step, and nothing uses it.
  "button-hover-strong": mix("accent-strong", 86, "heading"),
};

export async function readPalettes() {
  const palettes = JSON.parse(await readFile(sourcePath, "utf8"));
  validatePalettes(palettes);
  return palettes;
}

export async function readFoundations() {
  const foundations = JSON.parse(await readFile(foundationsPath, "utf8"));
  validateFoundations(foundations);
  return foundations;
}

/** Packaged token payload: the raw day/night palettes plus resolved derived roles. */
export function buildTokens(palettes) {
  return {
    ...palettes,
    derived: {
      day: resolveDerivations(palettes.day, themeDerivations.day),
      night: resolveDerivations(palettes.night, themeDerivations.night),
    },
  };
}

/** W3C Design Tokens Format Module 2025.10 export combining palette and foundations. */
export function buildDtcgTokens(palettes, foundations) {
  const resolved = buildTokens(palettes);

  const buildColorGroup = (palette, descriptions, recipes) => {
    const group = {};
    for (const [role, hex] of Object.entries(palette)) {
      const token = {
        $value: hexToDtcgColor(hex),
        $description: descriptions[role] ?? `${role} color token.`,
      };
      if (recipes?.[role]) {
        token.$extensions = {
          "dev.orc.derivation": {
            from: recipes[role].from,
            percent: recipes[role].percent,
            to: recipes[role].to,
          },
        };
      }
      group[role] = token;
    }
    return group;
  };

  const dayRecipes = { ...themeDerivations.day, ...sharedDerivations };
  const nightRecipes = { ...themeDerivations.night, ...sharedDerivations };

  return {
    $schema: DTCG_SCHEMA,
    $description:
      "Complete Orc Design System tokens following the W3C Design Tokens Format Module 2025.10.",
    color: {
      $type: "color",
      $description: "Orc 16-color swamp palette (day and night) and surface-aware derived roles.",
      day: buildColorGroup(resolved.day, colorDescriptions),
      night: buildColorGroup(resolved.night, colorDescriptions),
      derived: {
        day: buildColorGroup(resolved.derived.day, derivedColorDescriptions, dayRecipes),
        night: buildColorGroup(resolved.derived.night, derivedColorDescriptions, nightRecipes),
      },
    },
    space: structuredClone(foundations.space),
    radius: structuredClone(foundations.radius),
    font: structuredClone(foundations.font),
    typography: structuredClone(foundations.typography),
    motion: structuredClone(foundations.motion),
    border: {
      ...structuredClone(foundations.border),
      default: {
        $type: "border",
        $value: {
          color: "{color.day.border}",
          width: "{border.width.hairline}",
          style: "{border.style.solid}",
        },
        $description: "Default 1px structural border (day theme; night theme uses color.night.border).",
        $extensions: {
          "dev.orc.modes": {
            day: "{color.day.border}",
            night: "{color.night.border}",
          },
        },
      },
      control: {
        $type: "border",
        $value: {
          color: "{color.derived.day.control-border}",
          width: "{border.width.hairline}",
          style: "{border.style.solid}",
        },
        $description: "Resting interactive control border (day theme; night theme uses color.derived.night.control-border).",
        $extensions: {
          "dev.orc.modes": {
            day: "{color.derived.day.control-border}",
            night: "{color.derived.night.control-border}",
          },
        },
      },
    },
    focus: {
      ...structuredClone(foundations.focus),
      ring: {
        $type: "border",
        $value: {
          color: "{color.day.green}",
          width: "{focus.width}",
          style: "{border.style.solid}",
        },
        $description: "Visible keyboard focus indicator border (day theme; night theme uses color.night.green).",
        $extensions: {
          "dev.orc.modes": {
            day: "{color.day.green}",
            night: "{color.night.green}",
          },
        },
      },
    },
    layer: structuredClone(foundations.layer),
    opacity: structuredClone(foundations.opacity),
  };
}

// realpath, not argv[1] directly: a symlinked invocation path would otherwise skip
// the CLI silently and let `theme:check` report success without checking anything.
const invokedPath = process.argv[1]
  ? await realpath(process.argv[1]).catch(() => process.argv[1])
  : "";

if (invokedPath === import.meta.filename) {
  const mode = process.argv[2] ?? "--check";

  if (!["--check", "--write"].includes(mode) || process.argv.length > 3) {
    console.error("Usage: node scripts/sync-theme.mjs [--check|--write]");
    process.exitCode = 2;
  } else {
    const palettes = await readPalettes();
    const foundations = await readFoundations();
    const targets = [
      { path: targetPath, label: "src/styles/tokens.css", desired: renderCss(palettes, foundations) },
      {
        path: typographyTargetPath,
        label: "src/styles/typography.css",
        desired: renderTypographyCss(foundations),
      },
    ];

    const drifted = [];
    for (const target of targets) {
      const current = await readFile(target.path, "utf8").catch((error) => {
        if (error?.code === "ENOENT") return "";
        throw error;
      });
      if (current !== target.desired) drifted.push(target);
    }

    if (drifted.length === 0) {
      console.log("Theme CSS is synchronized.");
    } else if (mode === "--write") {
      for (const target of drifted) {
        await writeFile(target.path, target.desired);
        console.log(`Synchronized ${target.label}.`);
      }
    } else {
      const labels = drifted.map((target) => target.label).join(", ");
      console.error(`${labels} has drifted. Run \`bun run theme:write\`.`);
      process.exitCode = 1;
    }
  }
}

function mix(from, percent, to) {
  return { from, percent, to };
}

function alias(role) {
  return { from: role, percent: 100, to: role };
}

function hexToDtcgColor(hex) {
  const components = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16);
    return Number((channel / 255).toFixed(6));
  });
  return {
    colorSpace: "srgb",
    components,
    alpha: 1,
    hex,
  };
}

function resolveDerivations(palette, themeRecipes) {
  const resolved = {};
  const lookup = (role) => palette[role] ?? resolved[role];
  // Theme recipes first: shared `button-hover-strong` mixes the derived `accent-strong`.
  for (const [role, recipe] of [...Object.entries(themeRecipes), ...Object.entries(sharedDerivations)]) {
    resolved[role] = mixHex(lookup(recipe.from), lookup(recipe.to), recipe.percent / 100);
  }
  return resolved;
}

/** CSS `color-mix(in srgb, …)` over two opaque colors is a component-wise sRGB mix. */
function mixHex(first, second, firstWeight) {
  const channels = [1, 3, 5].map((offset) => {
    const a = Number.parseInt(first.slice(offset, offset + 2), 16);
    const b = Number.parseInt(second.slice(offset, offset + 2), 16);
    return Math.round(a * firstWeight + b * (1 - firstWeight)).toString(16).padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

function validatePalettes(palettes) {
  const expectedThemes = ["day", "night"];
  const expectedRoles = [
    "bg", "panel", "border", "text", "heading", "muted", "accent", "accent-soft",
    "chip", "code", "green", "yellow", "red", "purple", "cyan", "orange",
  ];

  if (JSON.stringify(Object.keys(palettes)) !== JSON.stringify(expectedThemes)) {
    throw new Error("Theme source must contain only ordered day and night palettes.");
  }
  for (const theme of expectedThemes) {
    if (JSON.stringify(Object.keys(palettes[theme])) !== JSON.stringify(expectedRoles)) {
      throw new Error(`${theme} must contain the canonical 16 ordered roles.`);
    }
    for (const [role, value] of Object.entries(palettes[theme])) {
      if (!/^#[0-9a-f]{6}$/.test(value)) {
        throw new Error(`${theme}.${role} must be a lowercase six-digit hex color.`);
      }
    }
  }
}

function validateFoundations(foundations) {
  const requiredGroups = [
    "space", "radius", "font", "typography", "motion", "border", "focus", "layer", "opacity",
  ];
  for (const group of requiredGroups) {
    if (!foundations || typeof foundations[group] !== "object" || foundations[group] === null) {
      throw new Error(`foundations.tokens.json is missing required group "${group}".`);
    }
  }
  if (foundations.$schema !== DTCG_SCHEMA) {
    throw new Error(`foundations.tokens.json must target schema ${DTCG_SCHEMA}.`);
  }
}

function resolveTokenRef(foundations, refOrValue) {
  if (typeof refOrValue !== "string") return refOrValue;
  const match = /^\{([a-z0-9.-]+)\}$/iu.exec(refOrValue);
  if (!match) return refOrValue;
  const parts = match[1].split(".");
  let cursor = foundations;
  for (const part of parts) {
    cursor = cursor?.[part];
  }
  if (!cursor || typeof cursor !== "object" || !("$value" in cursor)) {
    throw new Error(`Unresolved foundation token reference: ${refOrValue}`);
  }
  return resolveTokenRef(foundations, cursor.$value);
}

function formatDimension(foundations, tokenOrRef) {
  const resolved = resolveTokenRef(foundations, tokenOrRef);
  if (resolved && typeof resolved === "object" && "value" in resolved && "unit" in resolved) {
    return `${resolved.value}${resolved.unit}`;
  }
  throw new Error(`Invalid dimension value: ${JSON.stringify(tokenOrRef)}`);
}

function formatDuration(foundations, tokenOrRef) {
  const resolved = resolveTokenRef(foundations, tokenOrRef);
  if (resolved && typeof resolved === "object" && "value" in resolved && "unit" in resolved) {
    return `${resolved.value}${resolved.unit}`;
  }
  throw new Error(`Invalid duration value: ${JSON.stringify(tokenOrRef)}`);
}

function formatFontFamily(families) {
  return families
    .map((name) => (/\s/.test(name) ? JSON.stringify(name) : name))
    .join(", ");
}

function formatCubicBezier(coords) {
  return `cubic-bezier(${coords.join(", ")})`;
}

function tokenEntries(group) {
  return Object.entries(group).filter(([key]) => !key.startsWith("$"));
}

function renderCss({ day, night }, foundations) {
  const sansStack = formatFontFamily(foundations.font.family.sans.$value);
  const monoStack = formatFontFamily(foundations.font.family.mono.$value);

  const fontSizeLines = tokenEntries(foundations.font.size).map(
    ([name, token]) => `  --orc-font-size-${name}: ${formatDimension(foundations, token.$value)};`,
  );
  const fontWeightLines = tokenEntries(foundations.font.weight).map(
    ([name, token]) => `  --orc-font-weight-${name}: ${token.$value};`,
  );
  const lineHeightLines = tokenEntries(foundations.font.lineHeight).map(
    ([name, token]) => `  --orc-line-height-${name}: ${token.$value};`,
  );
  const letterSpacingLines = tokenEntries(foundations.font.letterSpacing).map(
    ([name, token]) => `  --orc-letter-spacing-${name}: ${formatDimension(foundations, token.$value)};`,
  );

  const spaceLines = tokenEntries(foundations.space).map(
    ([step, token]) => `  --orc-space-${step}: ${formatDimension(foundations, token.$value)};`,
  );

  const radiusLines = tokenEntries(foundations.radius).map(([name, token]) => {
    if (typeof token.$value === "string") {
      const target = token.$value.replace(/^\{radius\.([a-z0-9-]+)\}$/u, "$1");
      return `  --orc-radius-${name}: var(--orc-radius-${target});`;
    }
    return `  --orc-radius-${name}: ${formatDimension(foundations, token.$value)};`;
  });

  const durationLines = tokenEntries(foundations.motion.duration).map(
    ([name, token]) => `  --orc-duration-${name}: ${formatDuration(foundations, token.$value)};`,
  );
  const easingLines = tokenEntries(foundations.motion.easing).map(
    ([name, token]) => `  --orc-ease-${name}: ${formatCubicBezier(token.$value)};`,
  );

  const borderWidthLines = tokenEntries(foundations.border.width).map(([name, token]) => {
    const cssName = name === "hairline" ? "--orc-border-width" : `--orc-border-width-${name}`;
    return `  ${cssName}: ${formatDimension(foundations, token.$value)};`;
  });

  const layerLines = tokenEntries(foundations.layer).map(
    ([name, token]) => `  --orc-z-${name}: ${token.$value};`,
  );
  const opacityLines = tokenEntries(foundations.opacity).map(
    ([name, token]) => `  --orc-opacity-${name}: ${token.$value};`,
  );

  const focusWidth = formatDimension(foundations, foundations.focus.width.$value);
  const focusOffset = formatDimension(foundations, foundations.focus.offset.$value);
  const focusStyle = foundations.border.style.solid.$value;

  return `/* Generated by scripts/sync-theme.mjs from src/theme/orc-tokens.json and src/theme/foundations.tokens.json. */
:root {
  color-scheme: light dark;

  /* Orc day */
${renderPalette(day, "  ")}

  /* Surface-aware semantic derivations. */
${renderDayDerivations("  ")}
${renderSharedDerivations("  ")}

  /* Stable typography, layout, motion, border, layer, and focus tokens. */
  --orc-font-sans: ${sansStack};
  --orc-font-mono: ${monoStack};
${fontSizeLines.join("\n")}
${fontWeightLines.join("\n")}
${lineHeightLines.join("\n")}
${letterSpacingLines.join("\n")}
${spaceLines.join("\n")}
${radiusLines.join("\n")}
${durationLines.join("\n")}
${easingLines.join("\n")}
${borderWidthLines.join("\n")}
${layerLines.join("\n")}
${opacityLines.join("\n")}
  /* Green, not accent: fields already mark focus with a green border, so a
     blue ring on the controls beside them read as two focus languages. */
  --orc-focus-ring: ${focusWidth} ${focusStyle} var(--orc-green);
  --orc-focus-offset: ${focusOffset};
}

@media (prefers-color-scheme: dark) {
  :root {
    /* Orc night */
${renderPalette(night, "    ")}
${renderNightDerivations("    ")}
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;
${renderPalette(night, "  ")}
${renderNightDerivations("  ")}
}

:root[data-theme="light"] {
  color-scheme: light;
${renderPalette(day, "  ")}
${renderDayDerivations("  ")}
}
`;
}

function renderTypographyCss(foundations) {
  const roles = ["display", "headline", "title", "body", "label", "mono"];
  const lines = roles.map((role) => {
    const spec = foundations.typography[role].$value;
    const weight = resolveTokenRef(foundations, spec.fontWeight);
    const size = formatDimension(foundations, spec.fontSize);
    const lineHeight = resolveTokenRef(foundations, spec.lineHeight);
    const familyVar = spec.fontFamily === "{font.family.mono}"
      ? "var(--orc-font-mono)"
      : "var(--orc-font-sans)";
    return `  --orc-type-${role}: ${weight} ${size}/${lineHeight} ${familyVar};`;
  });

  const labelTracking = formatDimension(foundations, foundations.typography.label.$value.letterSpacing);

  return `/* Generated by scripts/sync-theme.mjs from src/theme/foundations.tokens.json. */
/*
 * Orc typography utility (opt-in).
 *
 * The documented Orc type scale (see orc/DESIGN.md, "3. Typography"):
 * one sans (Inter) in three weights plus one mono (JetBrains Mono), six
 * named roles — display, headline, title, body, label, mono.
 *
 *   display  700 / 24px   / 1.6   — page/H1 titles
 *   headline 600 / 17px   / 1.3   — section/run titles
 *   title    600 / 15px   / 1.3   — sidebar/H2-level titles
 *   body     400 / 14px   / 1.55  — UI and prose
 *   label    600 / 11px   / 1.4   — tags, captions, uppercase-tracked
 *                                    (orc-chip carries §5's own 12px)
 *   mono     400 / 12.5px / 1.7   — inline/block code, logs
 *
 * Font stacks match src/styles/fonts.css: --orc-font-sans resolves to
 * "Inter" (falling back to the platform sans stack) once fonts.css is
 * imported, otherwise it stays on the platform stack defined in
 * tokens.css; --orc-font-mono works the same way for "JetBrains Mono".
 *
 * Usage: import this file for the --orc-type-* custom properties (font
 * shorthand: weight/size/line-height family), the .orc-type-* utility
 * classes, or both. Requires src/styles/tokens.css to be loaded for
 * --orc-font-sans / --orc-font-mono; import src/styles/fonts.css as well
 * to get the packaged Inter / JetBrains Mono faces.
 */

:root {
${lines.join("\n")}
}

.orc-type-display {
  font: var(--orc-type-display);
  text-wrap: balance;
}

.orc-type-headline {
  font: var(--orc-type-headline);
}

.orc-type-title {
  font: var(--orc-type-title);
}

.orc-type-body {
  font: var(--orc-type-body);
}

.orc-type-label {
  font: var(--orc-type-label);
  text-transform: uppercase;
  letter-spacing: var(--orc-letter-spacing-label, ${labelTracking});
}

.orc-type-mono {
  font: var(--orc-type-mono);
}
`;
}

function renderPalette(palette, indent) {
  return Object.entries(palette)
    .map(([role, value]) => `${indent}--orc-${role}: ${value};`)
    .join("\n");
}

function renderDayDerivations(indent) {
  return renderDerivations(themeDerivations.day, indent);
}

function renderNightDerivations(indent) {
  return renderDerivations(themeDerivations.night, indent);
}

function renderSharedDerivations(indent) {
  return renderDerivations(sharedDerivations, indent);
}

function renderDerivations(recipes, indent) {
  return Object.entries(recipes)
    .map(([role, { from, percent, to }]) => (percent === 100
      ? `${indent}--orc-${role}: var(--orc-${from});`
      : `${indent}--orc-${role}: color-mix(in srgb, var(--orc-${from}) ${percent}%, var(--orc-${to}));`))
    .join("\n");
}
