import type {
  ArgTypesEnhancer,
  StrictArgTypes,
  StrictInputType,
} from "storybook/internal/types";

import customElements from "../custom-elements.json";

interface ManifestType {
  text?: string;
}

interface ManifestItem {
  kind?: string;
  name?: string;
  description?: string;
  default?: string;
  defaultValue?: string;
  static?: boolean;
  readonly?: boolean;
  privacy?: string;
  type?: ManifestType;
}

interface ManifestDeclaration {
  tagName?: string;
  description?: string;
  attributes?: ManifestItem[];
  members?: ManifestItem[];
  properties?: ManifestItem[];
  events?: ManifestItem[];
  slots?: ManifestItem[];
  cssProperties?: ManifestItem[];
  cssParts?: ManifestItem[];
}

interface ManifestModule {
  declarations?: ManifestDeclaration[];
}

export interface CustomElementsManifest {
  modules?: ManifestModule[];
}

const NON_EDITABLE_CATEGORIES = new Set([
  "events",
  "slots",
  "css custom properties",
  "css shadow parts",
]);

const EDITABLE_CATEGORIES = new Set(["attributes", "properties"]);

/**
 * Parses a JSDoc union of string literals (e.g. `"primary"|"ghost"`) into
 * option values for radio/select controls. Returns null for non-unions.
 */
export function parseUnionLiteralOptions(
  typeText: string | undefined,
): string[] | null {
  if (!typeText || !typeText.includes("|")) return null;

  const segments = typeText.split("|").map((part) => part.trim());
  if (segments.length < 2) return null;

  const options: string[] = [];
  for (const segment of segments) {
    if (segment.length < 2) return null;
    const quote = segment[0];
    if ((quote !== '"' && quote !== "'") || segment[segment.length - 1] !== quote) {
      return null;
    }
    options.push(segment.slice(1, -1));
  }

  return options;
}

function findDeclaration(
  tagName: string,
  manifest: CustomElementsManifest,
): ManifestDeclaration | undefined {
  for (const mod of manifest.modules ?? []) {
    for (const declaration of mod.declarations ?? []) {
      if (declaration.tagName === tagName) {
        return declaration;
      }
    }
  }
  return undefined;
}

function addNonEditableEntries(
  result: Record<string, StrictInputType>,
  items: ManifestItem[] | undefined,
  category: "events" | "slots" | "css custom properties" | "css shadow parts",
  prefix: string,
): void {
  for (const item of items ?? []) {
    const rawName = item.name ?? "";
    const displayName = category === "slots" && rawName === "" ? "default" : rawName;
    if (!displayName) continue;

    // Keep attributes/properties intact when a CSS part, slot, or event shares
    // the same identifier (e.g. `heading`, `label`, `dot`, `open`).
    const key = displayName in result ? `${prefix}:${displayName}` : displayName;
    const typeText = item.type?.text;
    const defaultValue =
      item.default !== undefined ? item.default : item.defaultValue;

    const table: NonNullable<StrictInputType["table"]> = { category };
    if (typeText) {
      table.type = { summary: typeText };
    }
    if (defaultValue !== undefined) {
      table.defaultValue = { summary: String(defaultValue) };
    }

    result[key] = {
      name: displayName,
      description: item.description,
      type: { name: "other", value: "void" },
      control: { disable: true },
      table,
    };
  }
}

/**
 * Extracts a component's top-level JSDoc description from the Custom Elements
 * Manifest without relying on the deprecated runtime manifest setter.
 */
export function extractCustomElementDescription(
  tagName: string,
  manifest: CustomElementsManifest = customElements as CustomElementsManifest,
): string | undefined {
  return findDeclaration(tagName, manifest)?.description;
}

/**
 * Extracts Storybook ArgTypes from a Custom Elements Manifest declaration
 * without letting CSS parts, slots, or events collide with attributes.
 */
export function extractCustomElementArgTypes(
  tagName: string,
  manifest: CustomElementsManifest = customElements as CustomElementsManifest,
): StrictArgTypes | undefined {
  const declaration = findDeclaration(tagName, manifest);
  if (!declaration) return undefined;

  const result: Record<string, StrictInputType> = {};

  for (const attr of declaration.attributes ?? []) {
    if (!attr.name) continue;
    const typeText = attr.type?.text;
    const defaultValue =
      attr.default !== undefined ? attr.default : attr.defaultValue;
    const enumOptions = parseUnionLiteralOptions(typeText);

    const table: NonNullable<StrictInputType["table"]> = {
      category: "attributes",
      ...(typeText ? { type: { summary: typeText } } : {}),
      ...(defaultValue !== undefined
        ? { defaultValue: { summary: String(defaultValue) } }
        : {}),
    };

    if (enumOptions) {
      result[attr.name] = {
        name: attr.name,
        description: attr.description,
        type: { name: "enum", value: enumOptions },
        options: enumOptions,
        control: {
          type: enumOptions.length <= 5 ? "radio" : "select",
          disable: false,
        },
        table,
      };
    } else {
      result[attr.name] = {
        name: attr.name,
        description: attr.description,
        type: {
          name:
            typeText === "boolean" || typeText === "number" || typeText === "string"
              ? typeText
              : "string",
        },
        table,
      };
    }
  }

  const members = [
    ...(declaration.members ?? []),
    ...(declaration.properties ?? []),
  ];
  for (const member of members) {
    if (!member.name) continue;
    if (member.kind && member.kind !== "field") continue;
    if (member.static || member.readonly || member.privacy === "private") continue;
    if (member.name in result) continue;

    const typeText = member.type?.text;
    const defaultValue =
      member.default !== undefined ? member.default : member.defaultValue;

    result[member.name] = {
      name: member.name,
      description: member.description,
      type: {
        name:
          typeText === "boolean" || typeText === "number" || typeText === "string"
            ? typeText
            : "string",
      },
      table: {
        category: "properties",
        ...(typeText ? { type: { summary: typeText } } : {}),
        ...(defaultValue !== undefined
          ? { defaultValue: { summary: String(defaultValue) } }
          : {}),
      },
    };
  }

  addNonEditableEntries(result, declaration.events, "events", "event");
  addNonEditableEntries(result, declaration.slots, "slots", "slot");
  addNonEditableEntries(
    result,
    declaration.cssProperties,
    "css custom properties",
    "cssprop",
  );
  addNonEditableEntries(result, declaration.cssParts, "css shadow parts", "part");

  return result;
}

/**
 * Disables interactive controls on non-editable API documentation rows and on
 * custom-element attributes/properties that are not wired into `initialArgs`.
 */
export const configureControlsArgTypes: ArgTypesEnhancer = ((context) => {
  const argTypes = context.argTypes ?? {};
  const initialArgs = context.initialArgs ?? {};
  const next: StrictArgTypes = {};

  for (const [key, argType] of Object.entries(argTypes)) {
    const category = argType?.table?.category;
    const hasExplicitActiveControl = Boolean(
      argType?.control &&
        typeof argType.control === "object" &&
        "disable" in argType.control &&
        argType.control.disable === false,
    );
    const isVoid =
      argType?.type?.name === "other" &&
      "value" in argType.type &&
      argType.type.value === "void";

    if (
      (category && NON_EDITABLE_CATEGORIES.has(category) && !hasExplicitActiveControl) ||
      (category && EDITABLE_CATEGORIES.has(category) && !(key in initialArgs)) ||
      (isVoid && !(key in initialArgs))
    ) {
      next[key] = {
        ...argType,
        control: { disable: true },
      };
      continue;
    }

    next[key] = argType;
  }

  return next;
}) as ArgTypesEnhancer;

configureControlsArgTypes.secondPass = true;
