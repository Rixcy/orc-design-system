import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const roles = [
  "bg", "panel", "border", "text", "heading", "muted", "accent", "accent-soft",
  "chip", "code", "green", "yellow", "red", "purple", "cyan", "orange",
] as const;

const expected = {
  day: {
    bg: "#e3e5e4", panel: "#eceeec", border: "#a8b0aa", text: "#38423c",
    heading: "#202722", muted: "#6e7971", accent: "#2d6983", "accent-soft": "#cbd1cc",
    chip: "#cbd1cc", code: "#d4d8d5", green: "#53743a", yellow: "#8a6a2f",
    red: "#b83f50", purple: "#76518f", cyan: "#256f72", orange: "#9a5a25",
  },
  night: {
    bg: "#1a1c20", panel: "#16181b", border: "#3b4540", text: "#c7cfca",
    heading: "#e0e5e2", muted: "#707a73", accent: "#78a9c2", "accent-soft": "#29312c",
    chip: "#29312c", code: "#1f2422", green: "#9dc76b", yellow: "#d5b05c",
    red: "#e87878", purple: "#b497d6", cyan: "#77b8b1", orange: "#e69257",
  },
} as const;

describe("Orc theme contract", () => {
  it("keeps the canonical 16-role day/night source exact", async () => {
    const tokens = JSON.parse(await readFile(resolve(root, "src/theme/orc-tokens.json"), "utf8"));

    expect(tokens).toEqual(expected);
    expect(Object.keys(tokens)).toEqual(["day", "night"]);
    expect(Object.keys(tokens.day)).toEqual(roles);
    expect(Object.keys(tokens.night)).toEqual(roles);
  });

  it("records exact source paths, commit, and artifact hashes", async () => {
    const provenance = JSON.parse(
      await readFile(resolve(root, "src/theme/orc-theme.provenance.json"), "utf8"),
    );

    expect(provenance).toEqual({
      schemaVersion: 1,
      source: {
        repository: "https://github.com/Rixcy/orc",
        commit: "d6c5b8279668ca215114f0e662150c58e4bdc38b",
      },
      artifacts: {
        "src/theme/orc-tokens.json": {
          sourcePath: "theme/orc-tokens.json",
          sha256: "f2f5c91dabc1189abb409a72cb73efe908bbb9ab10da422aff2e0651888e4a49",
        },
        "src/assets/orc-logo.svg": {
          sourcePath: "assets/orc-logo.svg",
          sha256: "c37fcee66cfef7a827005213c56f330927f218f447a9f45196a0bf86b1ec0796",
        },
        "src/assets/orc-icon.svg": {
          sourcePath: "assets/orc-icon.svg",
          sha256: "1c8baf6bace1e6ec2b615caa9568ead402327b3728423aa1e19075580a27a920",
        },
      },
    });

    for (const [path, record] of Object.entries<{ sha256: string }>(provenance.artifacts)) {
      const digest = createHash("sha256")
        .update(await readFile(resolve(root, path)))
        .digest("hex");
      expect(digest, path).toBe(record.sha256);
    }
  });

  it("keeps generated CSS in sync with day/light and night/dark mappings", async () => {
    const result = spawnSync(process.execPath, ["scripts/sync-theme.mjs", "--check"], {
      cwd: root,
      encoding: "utf8",
    });

    expect(result.stderr).toBe("");
    expect(result.stdout).toContain("Theme CSS is synchronized.");
    expect(result.status).toBe(0);

    const css = await readFile(resolve(root, "src/styles/tokens.css"), "utf8");
    expect(themeValues(css, ":root")).toMatchObject(expected.day);
    expect(themeValues(css, '@media (prefers-color-scheme: dark) {\n  :root')).toMatchObject(expected.night);
    expect(themeValues(css, ':root[data-theme="dark"]')).toMatchObject(expected.night);
    expect(themeValues(css, ':root[data-theme="light"]')).toMatchObject(expected.day);
    expect(css).toContain("--orc-control-border: color-mix(in srgb, var(--orc-border) 65%, var(--orc-heading));");
    expect(css).toContain("--orc-font-sans:");
    expect(css).toContain("--orc-focus-ring: 1px solid var(--orc-green);");
    expect(css).toContain("--orc-focus-offset: 3px;");

    const typography = await readFile(resolve(root, "src/styles/typography.css"), "utf8");
    for (const role of ["display", "headline", "title", "body", "label", "mono"]) {
      expect(typography).toContain(`--orc-type-${role}:`);
    }
  });

  it("keeps every shadow-DOM focus fallback in sync with the token", async () => {
    const bothFallbacks = [
      "src/components/orc-button.ts",
      "src/components/orc-chip.ts",
      "src/components/orc-combobox.ts",
      "src/components/orc-dialog.ts",
      "src/components/orc-theme-toggle.ts",
      "src/components/orc-navbar.ts",
    ];
    for (const path of bothFallbacks) {
      const source = await readFile(resolve(root, path), "utf8");
      expect(source, path).toContain("var(--orc-focus-ring, 1px solid #9dc76b)");
      expect(source, path).toContain("var(--orc-focus-offset, 3px)");
      expect(source, path).not.toContain("2px solid #9dc76b");
      expect(source, path).not.toContain("var(--orc-focus-offset, 2px)");
    }

    const outlineOnlyFallbacks = ["src/components/orc-segmented.ts"];
    for (const path of outlineOnlyFallbacks) {
      const source = await readFile(resolve(root, path), "utf8");
      expect(source, path).toContain("var(--orc-focus-ring, 1px solid #9dc76b)");
      expect(source, path).not.toContain("2px solid #9dc76b");
    }

    const site = await readFile(resolve(root, "site/site.css"), "utf8");
    expect(site).toContain("var(--orc-focus-ring, 1px solid var(--orc-accent))");
    expect(site).toContain("var(--orc-focus-offset, 3px)");
    expect(site).not.toContain("2px solid var(--orc-accent)");
    expect(site).not.toContain("var(--orc-focus-offset, 2px)");
  });

  it("packages derived roles as resolved hex for both themes", () => {
    const result = spawnSync(
      process.execPath,
      [
        "-e",
        "const m = await import('./scripts/sync-theme.mjs');"
          + " console.log(JSON.stringify(m.buildTokens(await m.readPalettes())));",
      ],
      { cwd: root, encoding: "utf8" },
    );

    expect(result.stderr).toBe("");
    const tokens = JSON.parse(result.stdout);

    expect(Object.keys(tokens)).toEqual(["day", "night", "derived"]);
    expect(tokens.day).toEqual(expected.day);
    expect(tokens.night).toEqual(expected.night);

    expect(tokens.derived.day).toEqual({
      gate: mix(expected.day.orange, expected.day.heading, 0.6),
      "muted-strong": mix(expected.day.muted, expected.day.heading, 0.45),
      "accent-text": mix(expected.day.accent, expected.day.heading, 0.7),
      "red-text": mix(expected.day.red, expected.day.heading, 0.6),
      "yellow-text": mix(expected.day.yellow, expected.day.heading, 0.7),
      "green-text": mix(expected.day.green, expected.day.heading, 0.7),
      "purple-text": mix(expected.day.purple, expected.day.heading, 0.65),
      "cyan-text": mix(expected.day.cyan, expected.day.heading, 0.6),
      "orange-text": mix(expected.day.orange, expected.day.heading, 0.6),
      "accent-strong": mix(expected.day.accent, expected.day.heading, 0.7),
      "control-border": mix(expected.day.border, expected.day.heading, 0.65),
      "button-hover": mix(expected.day.green, expected.day.bg, 0.1),
      "button-hover-chip": mix(expected.day.green, expected.day.chip, 0.12),
      "button-hover-strong": mix(
        mix(expected.day.accent, expected.day.heading, 0.7),
        expected.day.heading,
        0.86,
      ),
    });

    expect(tokens.derived.night).toEqual({
      gate: expected.night.orange,
      "muted-strong": mix(expected.night.muted, expected.night.heading, 0.45),
      "accent-text": expected.night.accent,
      "red-text": expected.night.red,
      "yellow-text": expected.night.yellow,
      "green-text": expected.night.green,
      "purple-text": expected.night.purple,
      "cyan-text": expected.night.cyan,
      "orange-text": expected.night.orange,
      "accent-strong": expected.night.accent,
      "control-border": mix(expected.night.border, expected.night.heading, 0.65),
      "button-hover": mix(expected.night.green, expected.night.bg, 0.1),
      "button-hover-chip": mix(expected.night.green, expected.night.chip, 0.12),
      "button-hover-strong": mix(expected.night.accent, expected.night.heading, 0.86),
    });
  });

  it("keeps design guidance aligned with every swamp role", async () => {
    const designSource = await readFile(resolve(root, ".impeccable/design.json"), "utf8");
    const design = JSON.parse(designSource);
    const canonicalColors = Object.values(design.extensions.colorMeta)
      .map((entry) => (entry as { canonical: string }).canonical);

    for (const palette of Object.values(expected)) {
      for (const value of Object.values(palette)) expect(canonicalColors).toContain(value);
    }
    expect(designSource).toContain("Orc swamp");
    expect(designSource).not.toContain("Tokyo Night");
  });

  it("meets text and meaningful-boundary contrast on both surfaces", () => {
    for (const palette of Object.values(expected)) {
      const strengthened = {
        text: palette.text,
        heading: palette.heading,
        accent: palette.accent,
        cyan: palette.cyan,
        muted: mix(palette.muted, palette.heading, 0.45),
        green: palette === expected.day ? mix(palette.green, palette.heading, 0.70) : palette.green,
        yellow: palette === expected.day ? mix(palette.yellow, palette.heading, 0.70) : palette.yellow,
        red: palette === expected.day ? mix(palette.red, palette.heading, 0.60) : palette.red,
        purple: palette === expected.day ? mix(palette.purple, palette.heading, 0.65) : palette.purple,
        gate: palette === expected.day ? mix(palette.orange, palette.heading, 0.60) : palette.orange,
      };
      const controlBorder = mix(palette.border, palette.heading, 0.65);

      for (const surface of [palette.bg, palette.panel]) {
        for (const [name, color] of Object.entries(strengthened)) {
          expect(contrast(color, surface), `${name} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(contrast(controlBorder, surface), `control border on ${surface}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("validates foundations.tokens.json and generated DTCG output against W3C DTCG 2025.10", async () => {
    const foundations = JSON.parse(
      await readFile(resolve(root, "src/theme/foundations.tokens.json"), "utf8"),
    ) as Record<string, unknown>;
    validateDtcgDocument(foundations, "foundations.tokens.json");

    const dtcgResult = spawnSync(
      process.execPath,
      [
        "-e",
        "const m = await import('./scripts/sync-theme.mjs');"
          + " console.log(JSON.stringify(m.buildDtcgTokens(await m.readPalettes(), await m.readFoundations())));",
      ],
      { cwd: root, encoding: "utf8" },
    );
    expect(dtcgResult.stderr).toBe("");
    const dtcg = JSON.parse(dtcgResult.stdout) as Record<string, unknown>;
    validateDtcgDocument(dtcg, "tokens.dtcg.json");
  });

  it("wires every component and utility stylesheet to defined tokens or documented component hooks", async () => {
    const tokensCss = await readFile(resolve(root, "src/styles/tokens.css"), "utf8");
    const typographyCss = await readFile(resolve(root, "src/styles/typography.css"), "utf8");
    const definedTokens = new Set<string>();
    for (const css of [tokensCss, typographyCss]) {
      for (const match of css.matchAll(/(--orc-[a-z0-9-]+)\s*:/g)) {
        definedTokens.add(match[1]!);
      }
    }

    const componentScopedAllowlist = [
      /^--orc-beam-(?:angle|underlay)$/,
      /^--orc-button-(?:disabled-opacity|radius|text)$/,
      /^--orc-dialog-(?:bg|body-padding|border-color|border-width|close-size|margin|max-height|max-width|min-height|radius|shadow)$/,
      /^--orc-input-font-size$/,
      /^--orc-menu-(?:max-height|max-width|min-width)$/,
      /^--orc-select-compact-bg$/,
      /^--orc-split-button-(?:fill|fill-hover|ink|overlap|radius)$/,
      /^--orc-textarea-(?:font-size|min-height)$/,
    ];

    const componentFiles = (await readdir(resolve(root, "src/components")))
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".stories.ts"))
      .map((name) => `src/components/${name}`);
    const styleFiles = (await readdir(resolve(root, "src/styles")))
      .filter((name) => name.endsWith(".css"))
      .map((name) => `src/styles/${name}`);

    for (const relPath of [...componentFiles, ...styleFiles]) {
      const source = await readFile(resolve(root, relPath), "utf8");
      for (const match of source.matchAll(/var\(\s*(--orc-[a-z0-9-]+)/g)) {
        const token = match[1]!;
        const isDefined = definedTokens.has(token);
        const isAllowedScoped = componentScopedAllowlist.some((pattern) => pattern.test(token));
        expect(isDefined || isAllowedScoped, `${relPath} references undefined token ${token}`).toBe(true);
      }
    }
  });

  it("contains no stale dark-theme hex fallbacks or nonexistent radius tokens", async () => {
    const staleFallbacks = ["#0a0b0c", "#16161e", "#1d201f", "#7d8a85", "#eef1ee"];
    const brokenTokens = ["--orc-radius-1", "--orc-radius-2"];
    const componentFiles = (await readdir(resolve(root, "src/components")))
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".stories.ts"));

    for (const name of componentFiles) {
      const source = await readFile(resolve(root, "src/components", name), "utf8");
      for (const hex of staleFallbacks) {
        expect(source, `${name} still contains stale fallback ${hex}`).not.toContain(hex);
      }
      for (const broken of brokenTokens) {
        expect(source, `${name} still references broken token ${broken}`).not.toContain(broken);
      }
    }
  });
});

function themeValues(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  expect(start, selector).toBeGreaterThanOrEqual(0);
  const openingBrace = css.indexOf("{", start);
  let depth = 0;
  let end = openingBrace;
  for (; end < css.length; end += 1) {
    if (css[end] === "{") depth += 1;
    if (css[end] === "}" && --depth === 0) break;
  }
  const block = css.slice(openingBrace, end);
  const entries: Array<[string, string]> = roles.map((role) => {
    const value = block.match(new RegExp(`--orc-${role}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
    if (!value) throw new Error(`${selector} is missing --orc-${role}`);
    return [role, value];
  });
  return Object.fromEntries(entries);
}

function mix(first: string, second: string, firstWeight: number): string {
  const a = rgb(first);
  const b = rgb(second);
  return `#${a.map((value, index) => Math.round(value * firstWeight + b[index] * (1 - firstWeight))
    .toString(16).padStart(2, "0")).join("")}`;
}

function contrast(first: string, second: string): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function luminance(color: string): number {
  const channels = rgb(color).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function rgb(color: string): [number, number, number] {
  return [1, 3, 5].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16)) as [number, number, number];
}

const DTCG_ALLOWED_DOLLAR_KEYS = new Set([
  "$schema", "$type", "$value", "$description", "$deprecated", "$extensions",
]);

const DTCG_VALID_TYPES = new Set([
  "color", "dimension", "fontFamily", "fontWeight", "duration", "cubicBezier",
  "number", "strokeStyle", "border", "transition", "shadow", "gradient", "typography",
]);

const DTCG_STROKE_STYLES = new Set([
  "solid", "dashed", "dotted", "double", "groove", "ridge", "outset", "inset",
]);

function validateDtcgDocument(doc: Record<string, unknown>, label: string): void {
  expect(doc.$schema, `${label} $schema`).toBe("https://www.designtokens.org/schemas/2025.10/format.json");

  const tokensByPath = new Map<string, { type: string; value: unknown }>();

  function walk(node: Record<string, unknown>, path: string[], inheritedType?: string): void {
    for (const key of Object.keys(node)) {
      if (key.startsWith("$")) {
        expect(DTCG_ALLOWED_DOLLAR_KEYS.has(key), `${label} ${path.join(".")}: invalid key ${key}`).toBe(true);
      } else {
        expect(key, `${label} invalid token/group name "${key}"`).not.toMatch(/[.{}\s]/);
      }
    }

    const explicitType = node.$type;
    if (explicitType !== undefined) {
      expect(typeof explicitType, `${label} ${path.join(".")}.$type`).toBe("string");
      expect(DTCG_VALID_TYPES.has(explicitType as string), `${label} ${path.join(".")}.$type=${explicitType}`).toBe(true);
    }
    const activeType = (explicitType as string | undefined) ?? inheritedType;

    if ("$value" in node) {
      expect(activeType, `${label} ${path.join(".")} missing $type`).toBeTruthy();
      tokensByPath.set(path.join("."), { type: activeType!, value: node.$value });
      return;
    }

    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith("$")) continue;
      expect(typeof child === "object" && child !== null && !Array.isArray(child), `${label} ${[...path, key].join(".")} must be a group or token`).toBe(true);
      walk(child as Record<string, unknown>, [...path, key], activeType);
    }
  }

  walk(doc, []);
  expect(tokensByPath.size, `${label} token count`).toBeGreaterThan(0);

  function resolveAlias(ref: string, trail: Set<string>): { type: string; value: unknown } {
    const match = /^\{([^{}]+)\}$/.exec(ref);
    expect(match, `${label} invalid alias syntax ${ref}`).toBeTruthy();
    const targetPath = match![1]!;
    expect(trail.has(targetPath), `${label} alias cycle at ${targetPath}`).toBe(false);
    const target = tokensByPath.get(targetPath);
    expect(target, `${label} missing alias target ${targetPath}`).toBeDefined();
    if (typeof target!.value === "string" && target!.value.startsWith("{")) {
      const nextTrail = new Set(trail);
      nextTrail.add(targetPath);
      return resolveAlias(target!.value, nextTrail);
    }
    return target!;
  }

  function expectValueOrAlias(
    raw: unknown,
    expectedType: string,
    context: string,
  ): unknown {
    if (typeof raw === "string" && raw.startsWith("{")) {
      const target = resolveAlias(raw, new Set([context]));
      expect(target.type, `${label} ${context} alias type mismatch`).toBe(expectedType);
      return target.value;
    }
    return raw;
  }

  for (const [tokenPath, entry] of tokensByPath) {
    const resolvedValue = typeof entry.value === "string" && entry.value.startsWith("{")
      ? expectValueOrAlias(entry.value, entry.type, tokenPath)
      : entry.value;

    switch (entry.type) {
      case "color": {
        const val = resolvedValue as { colorSpace?: unknown; components?: unknown; alpha?: unknown; hex?: unknown };
        expect(val?.colorSpace, `${label} ${tokenPath}.colorSpace`).toBe("srgb");
        expect(Array.isArray(val?.components) && val.components.length === 3, `${label} ${tokenPath}.components`).toBe(true);
        const comps = val.components as number[];
        for (const c of comps) {
          expect(typeof c === "number" && c >= 0 && c <= 1, `${label} ${tokenPath} component range`).toBe(true);
        }
        expect(typeof val.alpha === "number" && val.alpha >= 0 && val.alpha <= 1, `${label} ${tokenPath}.alpha`).toBe(true);
        expect(typeof val.hex === "string" && /^#[0-9a-f]{6}$/.test(val.hex), `${label} ${tokenPath}.hex`).toBe(true);
        const expectedRgb = rgb(val.hex as string).map((ch) => ch / 255);
        comps.forEach((c, idx) => {
          expect(Math.abs(c - expectedRgb[idx]!), `${label} ${tokenPath} sRGB mismatch`).toBeLessThan(0.002);
        });
        break;
      }
      case "dimension": {
        const val = resolvedValue as { value?: unknown; unit?: unknown };
        expect(typeof val?.value === "number" && Number.isFinite(val.value), `${label} ${tokenPath}.value`).toBe(true);
        expect(val?.unit === "px" || val?.unit === "rem", `${label} ${tokenPath}.unit`).toBe(true);
        break;
      }
      case "duration": {
        const val = resolvedValue as { value?: unknown; unit?: unknown };
        expect(typeof val?.value === "number" && val.value >= 0, `${label} ${tokenPath}.value`).toBe(true);
        expect(val?.unit === "ms" || val?.unit === "s", `${label} ${tokenPath}.unit`).toBe(true);
        break;
      }
      case "cubicBezier": {
        const val = resolvedValue as unknown[];
        expect(Array.isArray(val) && val.length === 4, `${label} ${tokenPath} tuple`).toBe(true);
        for (const num of val) {
          expect(typeof num === "number" && Number.isFinite(num), `${label} ${tokenPath} coord`).toBe(true);
        }
        expect((val[0] as number) >= 0 && (val[0] as number) <= 1, `${label} ${tokenPath} x1`).toBe(true);
        expect((val[2] as number) >= 0 && (val[2] as number) <= 1, `${label} ${tokenPath} x2`).toBe(true);
        break;
      }
      case "fontFamily": {
        const val = resolvedValue as unknown[];
        expect(Array.isArray(val) && val.length > 0 && val.every((f) => typeof f === "string" && f.length > 0), `${label} ${tokenPath}`).toBe(true);
        break;
      }
      case "fontWeight": {
        expect(typeof resolvedValue === "number" && resolvedValue >= 1 && resolvedValue <= 1000, `${label} ${tokenPath}`).toBe(true);
        break;
      }
      case "number": {
        expect(typeof resolvedValue === "number" && Number.isFinite(resolvedValue), `${label} ${tokenPath}`).toBe(true);
        break;
      }
      case "strokeStyle": {
        expect(typeof resolvedValue === "string" && DTCG_STROKE_STYLES.has(resolvedValue), `${label} ${tokenPath}`).toBe(true);
        break;
      }
      case "typography": {
        const val = resolvedValue as Record<string, unknown>;
        expectValueOrAlias(val.fontFamily, "fontFamily", `${tokenPath}.fontFamily`);
        expectValueOrAlias(val.fontSize, "dimension", `${tokenPath}.fontSize`);
        expectValueOrAlias(val.fontWeight, "fontWeight", `${tokenPath}.fontWeight`);
        expectValueOrAlias(val.lineHeight, "number", `${tokenPath}.lineHeight`);
        expectValueOrAlias(val.letterSpacing, "dimension", `${tokenPath}.letterSpacing`);
        break;
      }
      case "border": {
        const val = resolvedValue as Record<string, unknown>;
        expectValueOrAlias(val.color, "color", `${tokenPath}.color`);
        expectValueOrAlias(val.width, "dimension", `${tokenPath}.width`);
        expectValueOrAlias(val.style, "strokeStyle", `${tokenPath}.style`);
        break;
      }
      case "transition": {
        const val = resolvedValue as Record<string, unknown>;
        expectValueOrAlias(val.duration, "duration", `${tokenPath}.duration`);
        expectValueOrAlias(val.delay, "duration", `${tokenPath}.delay`);
        expectValueOrAlias(val.timingFunction, "cubicBezier", `${tokenPath}.timingFunction`);
        break;
      }
    }
  }
}
