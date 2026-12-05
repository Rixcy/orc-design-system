import type {
  ArgTypesEnhancer,
  InputType,
  StrictArgTypes,
} from "storybook/internal/types";

import customElements from "../custom-elements.json";

interface ManifestItem {
  kind?: string;
  name?: string;
  privacy?: string;
  static?: boolean;
  fieldName?: string;
}

interface ManifestDeclaration {
  tagName?: string;
  attributes?: ManifestItem[];
  members?: ManifestItem[];
  events?: ManifestItem[];
  slots?: ManifestItem[];
  cssProperties?: ManifestItem[];
  cssParts?: ManifestItem[];
  cssStates?: ManifestItem[];
}

interface ManifestModule {
  declarations?: ManifestDeclaration[];
}

export interface CustomElementsManifest {
  modules?: ManifestModule[];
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

function isPublicMember(member: ManifestItem): member is ManifestItem & { name: string } {
  return (
    Boolean(member.name) &&
    member.privacy !== "private" &&
    member.privacy !== "protected" &&
    member.static !== true &&
    !member.name!.startsWith("#")
  );
}

function hasActiveControl(argType: InputType | undefined): boolean {
  const control = argType?.control;
  if (!control) return false;
  if (typeof control === "string") return true;
  if (typeof control === "object") {
    return !("disable" in control && control.disable === true);
  }
  return false;
}

function backingField(
  attribute: ManifestItem,
  fields: Array<ManifestItem & { name: string }>,
): (ManifestItem & { name: string }) | undefined {
  if (attribute.fieldName === undefined) return undefined;
  return fields.find((field) => field.name === attribute.fieldName);
}

function isAttributeField(
  attribute: ManifestItem,
  boundField: (ManifestItem & { name: string }) | undefined,
  field: ManifestItem & { name: string },
): boolean {
  return (
    boundField === field ||
    (attribute.fieldName === undefined && attribute.name === field.name)
  );
}

function disableKey(
  next: Record<string, InputType>,
  existingArgTypes: Record<string, InputType>,
  key: string,
): void {
  if (hasActiveControl(existingArgTypes[key])) return;
  next[key] = {
    ...existingArgTypes[key],
    control: { disable: true },
  };
}

/**
 * Emits `{ control: { disable: true } }` overrides for Storybook 11's
 * `docgen-worker` argType keys (`-event`, `-method`, `-slot`, `-part`,
 * `-state`, CSS custom properties, and unwired attributes/properties) so
 * `mergeServiceArgTypes` does not show dead `"Set string"` / `"Setup controls"`
 * widgets while preserving full API documentation in Docs.
 */
export function docgenDisabledArgTypes(
  tagName: string,
  initialArgs: Record<string, unknown>,
  existingArgTypes: StrictArgTypes = {},
  manifest: CustomElementsManifest = customElements as CustomElementsManifest,
): StrictArgTypes {
  const declaration = findDeclaration(tagName, manifest);
  if (!declaration) return existingArgTypes;

  const existing = existingArgTypes as Record<string, InputType>;
  const next: Record<string, InputType> = { ...existing };

  for (const event of declaration.events ?? []) {
    if (event.name) disableKey(next, existing, `${event.name}-event`);
  }

  for (const member of declaration.members ?? []) {
    if (member.kind === "method" && isPublicMember(member)) {
      disableKey(next, existing, `${member.name}-method`);
    }
  }

  for (const slot of declaration.slots ?? []) {
    disableKey(next, existing, `${slot.name || "default"}-slot`);
  }

  for (const part of declaration.cssParts ?? []) {
    if (part.name) disableKey(next, existing, `${part.name}-part`);
  }

  for (const state of declaration.cssStates ?? []) {
    if (state.name) disableKey(next, existing, `${state.name}-state`);
  }

  for (const prop of declaration.cssProperties ?? []) {
    if (prop.name) disableKey(next, existing, prop.name);
  }

  const allFields = (declaration.members ?? []).filter(
    (member): member is ManifestItem & { name: string } =>
      member.kind === "field" && Boolean(member.name),
  );
  const publicFields = allFields.filter(isPublicMember);
  const attributes = (declaration.attributes ?? []).flatMap((attribute) => {
    if (!attribute.name) return [];
    const bound = backingField(attribute, allFields);
    if (bound && !isPublicMember(bound)) return [];
    return [{ attribute, bound }];
  });

  const propertyKeys = new Set<string>();
  for (const field of publicFields) {
    const folds = attributes.some(
      ({ attribute, bound }) =>
        attribute.name === field.name && isAttributeField(attribute, bound, field),
    );
    if (folds) continue;

    propertyKeys.add(field.name);
    if (!(field.name in initialArgs)) {
      disableKey(next, existing, field.name);
    }
  }

  for (const { attribute } of attributes) {
    const attrName = attribute.name!;
    const key = propertyKeys.has(attrName) ? `${attrName}-attr` : attrName;
    if (!(key in initialArgs)) {
      disableKey(next, existing, key);
    }
  }

  return next as StrictArgTypes;
}

/**
 * First-pass argTypes enhancer (runs even when `features.docgenServer` is
 * enabled) that merges `control: { disable: true }` overrides onto non-editable
 * and unwired Custom Elements Manifest rows.
 */
export const configureControlsArgTypes: ArgTypesEnhancer = (context) => {
  if (typeof context.component !== "string") {
    return context.argTypes;
  }

  return docgenDisabledArgTypes(
    context.component,
    context.initialArgs ?? {},
    context.argTypes ?? {},
  );
};
