import markUrl from "../assets/orc-mark.png?inline";

const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

// The canonical Orc lockup: the 3D Orc icon, the `/orc` wordmark, then an
// optional product word. The icon is src/assets/orc-mark.png inlined as a data
// URI, so the element carries no asset URL a package consumer would have to
// resolve. The wordmark is theme-token coloured so it reads on light and dark
// surfaces alike.
const template = `
  <style>
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--orc-space-2, 8px);
      font-family: var(--orc-font-sans, Inter, ui-sans-serif, system-ui, sans-serif);
      font-weight: var(--orc-font-weight-semibold, 600);
      font-size: var(--orc-font-size-title, 15px);
      line-height: 1;
      letter-spacing: -0.01em;
      color: var(--orc-heading, #e0e5e2);
    }

    :host([size="sm"]) {
      gap: 0.375rem;
      font-size: var(--orc-font-size-sm, 13px);
    }

    :host([size="lg"]) {
      gap: 0.625rem;
      font-size: 22px;
    }

    .mark {
      display: block;
      width: 2em;
      height: 2em;
      flex: none;
    }

    .slash {
      color: var(--orc-green-text, var(--orc-green, #9dc76b));
    }

    /* muted-strong, not muted: the product word is body-size prose and must
       clear 4.5:1 on the day panel, which plain --orc-muted does not. */
    .product {
      color: var(--orc-muted-strong, #aeb5b0);
      font-weight: var(--orc-font-weight-regular, 400);
    }

    .product:empty {
      display: none;
    }
  </style>
  <img class="mark" src="${markUrl}" alt="" draggable="false">
  <span class="word" translate="no"><span class="slash">/</span>orc <span class="product"></span></span>
`;

const SIZES = new Set(["sm", "md", "lg"]);

/**
 * `<orc-logomark>` renders the Orc mark plus wordmark lockup, optionally
 * suffixed with a product name.
 *
 * @customElement orc-logomark
 * @attr {string} product - Product name shown after the wordmark.
 * @attr {"sm"|"md"|"lg"} size - Lockup size. Unknown values fall back to `md`.
 */
export class OrcLogomark extends HTMLElementBase {
  static get observedAttributes(): string[] {
    return ["product", "size"];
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

  private render(): void {
    const size = this.getAttribute("size");
    if (size !== null && !SIZES.has(size)) this.setAttribute("size", "md");
    const product = this.shadowRoot?.querySelector<HTMLElement>(".product");
    // The lockup's visible text is its accessible name — the icon has empty
    // alt text, so nothing announces twice.
    if (product) product.textContent = this.getAttribute("product")?.trim() ?? "";
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-logomark": OrcLogomark;
  }
}
