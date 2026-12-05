const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

const CHEVRON = '<svg class="chevron" part="chevron" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M3.25 1.5 6.75 5l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MOVE_MS = 180;

/**
 * A single disclosure. Put interactive content in the panel.
 * @customElement orc-accordion
 * @attr {boolean} open - Expand the section.
 * @attr {string} label - Fallback summary.
 * @attr {number} heading-level - Optional heading rank from 1 to 6.
 * @attr {boolean} no-motion - Settle immediately for synchronous measurement.
 * @slot summary - Non-interactive summary content.
 * @slot - Panel contents.
 * @fires toggle - The expanded state changed. Does not bubble.
 * @csspart summary - Native button.
 * @csspart label - Summary text.
 * @csspart chevron - Disclosure indicator.
 * @csspart panel - Expandable content.
 */
export class OrcAccordion extends HTMLElementBase {
  private readonly header: HTMLElement;
  private readonly button: HTMLButtonElement;
  private readonly rows: HTMLElement;
  private readonly fallback: HTMLSlotElement;
  private settle?: number;
  private ready = false;
  static observedAttributes = ["open", "label", "heading-level"];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host { display: block; }
        :host([hidden]) { display: none; }
        * { box-sizing: border-box; }
        .header { display: block; margin: 0; font: inherit; }
        button {
          display: flex;
          align-items: center;
          gap: 6px;
          width: fit-content;
          max-width: 100%;
          margin: 0;
          padding: 0;
          border: 0;
          border-radius: var(--orc-radius-sm, 4px);
          background: none;
          color: inherit;
          font: inherit;
          letter-spacing: inherit;
          text-align: start;
          cursor: var(--orc-cursor-pointer, pointer);
          -webkit-tap-highlight-color: transparent;
        }
        button:focus-visible { outline: var(--orc-focus-ring, 2px solid currentColor); outline-offset: var(--orc-focus-offset, 3px); }
        .label { min-width: 0; overflow-wrap: anywhere; }
        .chevron { flex: none; opacity: .75; transition: transform ${MOVE_MS}ms ease-out; }
        button:hover .chevron, :host([open]) .chevron { opacity: 1; }
        :host([open]) .chevron { transform: rotate(90deg); }
        .rows { display: grid; grid-template-rows: 0fr; transition: grid-template-rows ${MOVE_MS}ms ease-out; }
        :host([open]) .rows { grid-template-rows: 1fr; }
        /* Clipping makes the fold; once open it would cut focus rings and menus. */
        .clip { min-width: 0; min-height: 0; overflow: hidden; visibility: hidden; }
        :host([open]) .clip, .rows.moving .clip { visibility: visible; }
        :host([open]) .rows:not(.moving) .clip { overflow: visible; }
        .still, .still .chevron { transition: none; }
        /* A flow root keeps the content's margins inside the fold, so the last
           frame of the animation is also the resting height. */
        .panel { display: flow-root; }
        @media (prefers-reduced-motion: reduce) {
          .rows, .chevron { transition: none; }
        }
        @media (forced-colors: active) {
          button:focus-visible { outline-color: Highlight; }
        }
      </style>
      <div class="header">
        <button type="button" part="summary" aria-expanded="false" aria-controls="panel">
          ${CHEVRON}
          <span class="label" part="label"><slot name="summary"></slot></span>
        </button>
      </div>
      <div class="rows" inert><div class="clip"><div class="panel" part="panel" id="panel"><slot></slot></div></div></div>`;
    this.header = root.querySelector(".header")!;
    this.button = root.querySelector("button")!;
    this.rows = root.querySelector(".rows")!;
    this.fallback = root.querySelector("slot")!;
    this.button.addEventListener("click", () => { this.open = !this.open; });
  }

  connectedCallback(): void { this.ready = true; }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (name === "label") this.fallback.textContent = after || "";
    if (name === "heading-level") {
      const level = Number(after);
      const valid = Number.isInteger(level) && level >= 1 && level <= 6;
      if (valid) {
        this.header.setAttribute("role", "heading");
        this.header.setAttribute("aria-level", String(level));
      } else {
        this.header.removeAttribute("role");
        this.header.removeAttribute("aria-level");
      }
    }
    if (name !== "open" || (before === null) === (after === null)) return;
    this.button.setAttribute("aria-expanded", String(after !== null));
    // Markup that arrives already open is a starting state, not a change.
    this.rows.toggleAttribute("inert", !this.open);
    if (!this.ready) return;
    const instant = this.hasAttribute("no-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.rows.classList.toggle("still", instant);
    this.button.classList.toggle("still", instant);
    window.clearTimeout(this.settle);
    this.rows.classList.toggle("moving", !instant);
    if (!instant) this.settle = window.setTimeout(() => this.rows.classList.remove("moving"), MOVE_MS + 40);
    this.dispatchEvent(new Event("toggle"));
  }

  disconnectedCallback(): void {
    this.ready = false;
    window.clearTimeout(this.settle);
    this.rows.classList.remove("moving");
  }

  get open(): boolean { return this.hasAttribute("open"); }

  set open(value: boolean) { this.toggleAttribute("open", Boolean(value)); }

  get label(): string { return this.getAttribute("label") || ""; }

  set label(value: string) { this.setAttribute("label", value); }

  focus(options?: FocusOptions): void { this.button.focus(options); }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-accordion": OrcAccordion;
  }
}
