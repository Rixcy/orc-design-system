const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

// A native-CSS action button: a filled `primary` action and a bordered
// `ghost` action, both sharing size and focus-ring rules.
const template = `
  <style>
    :host {
      display: inline-block;
      max-inline-size: 100%;
      font-family: var(--orc-font-sans, Inter, ui-sans-serif, system-ui, sans-serif);
    }

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      max-inline-size: 100%;
      padding: var(--orc-space-2, 8px) var(--orc-space-3, 12px);
      border: var(--orc-border-width, 1px) solid transparent;
      border-radius: var(--orc-button-radius, var(--orc-radius-md, 8px));
      background: transparent;
      color: inherit;
      font: inherit;
      font-weight: var(--orc-font-weight-semibold, 600);
      font-size: var(--orc-font-size-sm, 13px);
      line-height: var(--orc-line-height-tight, 1.25);
      overflow-wrap: anywhere;
      cursor: pointer;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
      transition: background-color var(--orc-duration-fast, 120ms) var(--orc-ease-standard, cubic-bezier(0.25, 0.1, 0.25, 1)), border-color var(--orc-duration-fast, 120ms) var(--orc-ease-standard, cubic-bezier(0.25, 0.1, 0.25, 1)), color var(--orc-duration-fast, 120ms) var(--orc-ease-standard, cubic-bezier(0.25, 0.1, 0.25, 1));
    }

    :host([size="compact"]) button {
      padding: calc(var(--orc-space-2, 8px) * 0.75) var(--orc-space-2, 8px);
      font-size: var(--orc-font-size-xs, 12px);
    }

    /* --orc-button-text is the label colour, and it exists so a consumer can
       recolour one button family without re-pointing a global token: the danger
       treatment in orc-ui used to set --orc-heading inside the button's scope,
       which is the page's heading colour wearing a component's hat. Left unset,
       each variant resolves to exactly the colour it had before. */
    :host(:not([variant])) button,
    :host([variant="primary"]) button {
      background: var(--orc-green, #9dc76b);
      border-color: var(--orc-green, #9dc76b);
      color: var(--orc-button-text, var(--orc-panel, #16181b));
    }

    :host(:not([variant])) button:hover:not(:disabled),
    :host([variant="primary"]) button:hover:not(:disabled) {
      background: color-mix(in srgb, var(--orc-green, #9dc76b) 86%, var(--orc-heading, #e0e5e2));
      border-color: color-mix(in srgb, var(--orc-green, #9dc76b) 86%, var(--orc-heading, #e0e5e2));
    }

    /* Ghost holds the same visual weight as primary without the fill: a faint
       neutral surface and a control-strength edge at rest, a green-tinted
       surface on hover, a deeper one while pressed. It tints from primary's own
       --orc-green rather than the accent, so a page's two button weights read
       as one action colour. Tints mix into \`transparent\` rather than a
       background token so the button composites correctly on panels as well as
       on the page background. */
    :host([variant="ghost"]) button {
      background: color-mix(in srgb, var(--orc-text, #c7cfca) 6%, transparent);
      border-color: var(--orc-control-border, var(--orc-border, #3b4540));
      color: var(--orc-button-text, var(--orc-heading, #e0e5e2));
    }

    :host([variant="ghost"]) button:hover:not(:disabled) {
      background: color-mix(in srgb, var(--orc-green, #9dc76b) 12%, transparent);
      border-color: var(--orc-green, #9dc76b);
      color: var(--orc-green-text, var(--orc-green, #9dc76b));
    }

    :host([variant="ghost"]) button:active:not(:disabled) {
      background: color-mix(in srgb, var(--orc-green, #9dc76b) 20%, transparent);
      border-color: var(--orc-green, #9dc76b);
    }

    :host([variant="ghost"]) button:disabled {
      background: transparent;
    }

    button:focus-visible {
      outline: var(--orc-focus-ring, 1px solid #9dc76b);
      outline-offset: var(--orc-focus-offset, 3px);
    }

    button:disabled {
      opacity: var(--orc-button-disabled-opacity, var(--orc-opacity-disabled, 0.55));
      cursor: not-allowed;
    }

    @media (prefers-reduced-motion: reduce) {
      button {
        transition: none;
      }
    }
  </style>
  <button type="button" part="button"><slot></slot></button>
`;

/**
 * `<orc-button>` is the primary action element: a filled `primary` button and a
 * bordered `ghost` button sharing size, focus-ring, and disabled behaviour.
 *
 * @customElement orc-button
 * @csspart button
 * @attr {"primary"|"ghost"} variant - Visual weight. Defaults to `primary`.
 * @attr {"default"|"compact"} size - Control density. Defaults to `default`.
 * @attr {boolean} disabled - Disables the inner native button.
 * @attr {"button"|"submit"} type - Native button type. Defaults to `button`.
 * @cssprop [--orc-button-text] - Label colour. Defaults to the variant's own
 *   colour, so setting it is the supported way to recolour one button family.
 * @cssprop [--orc-button-radius] - Corner radius, so a wrapper such as
 *   `<orc-split-button>` can square the edge that meets its chevron.
 * @slot - Button label content.
 */
export class OrcButton extends HTMLElementBase {
  static get observedAttributes(): string[] {
    return ["disabled", "type"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = template;
  }

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  // Reflected so `el.disabled = true` behaves the way it does on a native
  // button. Without it the assignment silently defines a plain expando
  // property: the attribute never lands, and the control stays clickable
  // while reading as disabled in code — a failure with nothing to notice.
  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(next: boolean) {
    this.toggleAttribute("disabled", Boolean(next));
  }

  focus(options?: FocusOptions): void {
    this.button?.focus(options);
  }

  private get button(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector("button") ?? null;
  }

  private render(): void {
    const button = this.button;
    if (!button) return;
    button.disabled = this.hasAttribute("disabled");
    const type = this.getAttribute("type");
    button.type = type === "submit" ? "submit" : "button";
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-button": OrcButton;
  }
}
