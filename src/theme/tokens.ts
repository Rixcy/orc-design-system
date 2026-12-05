export type OrcColorRole =
  | "bg"
  | "panel"
  | "border"
  | "text"
  | "heading"
  | "muted"
  | "accent"
  | "accent-soft"
  | "chip"
  | "code"
  | "green"
  | "yellow"
  | "red"
  | "purple"
  | "cyan"
  | "orange";

export type OrcDerivedColorRole =
  | "gate"
  | "muted-strong"
  | "accent-text"
  | "red-text"
  | "yellow-text"
  | "green-text"
  | "purple-text"
  | "cyan-text"
  | "orange-text"
  | "accent-strong"
  | "control-border"
  | "button-hover"
  | "button-hover-chip"
  | "button-hover-strong";

export type OrcPalette = Record<OrcColorRole, string>;
export type OrcDerivedPalette = Record<OrcDerivedColorRole, string>;

export interface OrcTokens {
  day: OrcPalette;
  night: OrcPalette;
  derived: {
    day: OrcDerivedPalette;
    night: OrcDerivedPalette;
  };
}

export interface OrcDtcgColorValue {
  colorSpace: "srgb";
  components: [number, number, number];
  alpha: number;
  hex: string;
}

export interface OrcDtcgDimensionValue {
  value: number;
  unit: "px" | "rem";
}

export interface OrcDtcgDurationValue {
  value: number;
  unit: "ms" | "s";
}

export type OrcDtcgCubicBezierValue = [number, number, number, number];

export interface OrcDtcgTypographyValue {
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  letterSpacing: string;
}

export interface OrcDtcgBorderValue {
  color: string;
  width: string;
  style: string;
}

export interface OrcDtcgTransitionValue {
  duration: string;
  delay: string;
  timingFunction: string;
}

export interface OrcDtcgToken<TType extends string, TValue> {
  $type?: TType;
  $value: TValue;
  $description?: string;
  $extensions?: Record<string, unknown>;
}

export type OrcDtcgColorToken = OrcDtcgToken<"color", OrcDtcgColorValue>;
export type OrcDtcgDimensionToken = OrcDtcgToken<"dimension", OrcDtcgDimensionValue | string>;
export type OrcDtcgDurationToken = OrcDtcgToken<"duration", OrcDtcgDurationValue>;
export type OrcDtcgCubicBezierToken = OrcDtcgToken<"cubicBezier", OrcDtcgCubicBezierValue>;
export type OrcDtcgFontFamilyToken = OrcDtcgToken<"fontFamily", string[]>;
export type OrcDtcgFontWeightToken = OrcDtcgToken<"fontWeight", number>;
export type OrcDtcgNumberToken = OrcDtcgToken<"number", number>;
export type OrcDtcgStrokeStyleToken = OrcDtcgToken<"strokeStyle", string>;
export type OrcDtcgTypographyToken = OrcDtcgToken<"typography", OrcDtcgTypographyValue>;
export type OrcDtcgBorderToken = OrcDtcgToken<"border", OrcDtcgBorderValue>;
export type OrcDtcgTransitionToken = OrcDtcgToken<"transition", OrcDtcgTransitionValue>;

export interface OrcDtcgTokens {
  $schema: string;
  $description: string;
  color: {
    $type: "color";
    $description: string;
    day: Record<OrcColorRole, OrcDtcgColorToken>;
    night: Record<OrcColorRole, OrcDtcgColorToken>;
    derived: {
      day: Record<OrcDerivedColorRole, OrcDtcgColorToken>;
      night: Record<OrcDerivedColorRole, OrcDtcgColorToken>;
    };
  };
  space: {
    $type: "dimension";
    $description: string;
    "0": OrcDtcgDimensionToken;
    "1": OrcDtcgDimensionToken;
    "2": OrcDtcgDimensionToken;
    "3": OrcDtcgDimensionToken;
    "4": OrcDtcgDimensionToken;
    "5": OrcDtcgDimensionToken;
    "6": OrcDtcgDimensionToken;
    "7": OrcDtcgDimensionToken;
    "8": OrcDtcgDimensionToken;
  };
  radius: {
    $type: "dimension";
    $description: string;
    none: OrcDtcgDimensionToken;
    sm: OrcDtcgDimensionToken;
    md: OrcDtcgDimensionToken;
    lg: OrcDtcgDimensionToken;
    xl: OrcDtcgDimensionToken;
    pill: OrcDtcgDimensionToken;
    chip: OrcDtcgDimensionToken;
    callout: OrcDtcgDimensionToken;
  };
  font: {
    $description: string;
    family: {
      $type: "fontFamily";
      $description: string;
      sans: OrcDtcgFontFamilyToken;
      mono: OrcDtcgFontFamilyToken;
    };
    size: {
      $type: "dimension";
      $description: string;
      label: OrcDtcgDimensionToken;
      xs: OrcDtcgDimensionToken;
      mono: OrcDtcgDimensionToken;
      sm: OrcDtcgDimensionToken;
      body: OrcDtcgDimensionToken;
      title: OrcDtcgDimensionToken;
      headline: OrcDtcgDimensionToken;
      display: OrcDtcgDimensionToken;
    };
    weight: {
      $type: "fontWeight";
      $description: string;
      regular: OrcDtcgFontWeightToken;
      semibold: OrcDtcgFontWeightToken;
      bold: OrcDtcgFontWeightToken;
    };
    lineHeight: {
      $type: "number";
      $description: string;
      tight: OrcDtcgNumberToken;
      heading: OrcDtcgNumberToken;
      label: OrcDtcgNumberToken;
      body: OrcDtcgNumberToken;
      display: OrcDtcgNumberToken;
      mono: OrcDtcgNumberToken;
    };
    letterSpacing: {
      $type: "dimension";
      $description: string;
      normal: OrcDtcgDimensionToken;
      label: OrcDtcgDimensionToken;
    };
  };
  typography: {
    $type: "typography";
    $description: string;
    display: OrcDtcgTypographyToken;
    headline: OrcDtcgTypographyToken;
    title: OrcDtcgTypographyToken;
    body: OrcDtcgTypographyToken;
    label: OrcDtcgTypographyToken;
    mono: OrcDtcgTypographyToken;
  };
  motion: {
    $description: string;
    duration: {
      $type: "duration";
      $description: string;
      instant: OrcDtcgDurationToken;
      fast: OrcDtcgDurationToken;
      normal: OrcDtcgDurationToken;
    };
    easing: {
      $type: "cubicBezier";
      $description: string;
      standard: OrcDtcgCubicBezierToken;
      out: OrcDtcgCubicBezierToken;
    };
    transition: {
      $type: "transition";
      $description: string;
      fast: OrcDtcgTransitionToken;
      normal: OrcDtcgTransitionToken;
    };
  };
  border: {
    $description: string;
    width: {
      $type: "dimension";
      $description: string;
      hairline: OrcDtcgDimensionToken;
      accent: OrcDtcgDimensionToken;
      quote: OrcDtcgDimensionToken;
    };
    style: {
      $type: "strokeStyle";
      $description: string;
      solid: OrcDtcgStrokeStyleToken;
    };
    default: OrcDtcgBorderToken;
    control: OrcDtcgBorderToken;
  };
  focus: {
    $description: string;
    width: OrcDtcgDimensionToken;
    offset: OrcDtcgDimensionToken;
    ring: OrcDtcgBorderToken;
  };
  layer: {
    $type: "number";
    $description: string;
    base: OrcDtcgNumberToken;
    raised: OrcDtcgNumberToken;
    dropdown: OrcDtcgNumberToken;
    sticky: OrcDtcgNumberToken;
    modal: OrcDtcgNumberToken;
  };
  opacity: {
    $type: "number";
    $description: string;
    disabled: OrcDtcgNumberToken;
  };
}
