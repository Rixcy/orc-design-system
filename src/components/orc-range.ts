import { FormValue } from "./form-value";

const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

// Keep vendor pseudo-elements in separate rules so an unknown selector
// doesn't invalidate the focus style for the other engine.
const thumbFocus = `
  border-radius: 50%;
  outline: var(--orc-focus-ring, 1px solid #9dc76b);
  outline-offset: var(--orc-focus-offset, 3px);
  box-shadow: 0 0 0 var(--orc-focus-offset, 3px) var(--orc-bg, Canvas);
`;

/**
 * A labelled native slider. The value attribute supplies the initial and reset value.
 * @customElement orc-range
 * @attr {string} label - Visible slider name.
 * @attr {string} name - Form field name.
 * @attr {number} min - Lower bound.
 * @attr {number} max - Upper bound.
 * @attr {string} step - Increment or any.
 * @attr {number} value - Initial value.
 * @attr {boolean} disabled - Disable interaction and submission.
 * @attr {string} aria-valuetext - Human-readable equivalent of the current number.
 * @fires input - Value changed while sliding.
 * @fires change - Value committed.
 * @csspart input - Native range input.
 * @csspart label - Visible label.
 * @csspart value - Current value.
 */
export class OrcRange extends HTMLElementBase {
  static readonly formAssociated = true;
  static observedAttributes = ["name", "label", "min", "max", "step", "value", "disabled", "aria-valuetext"];
  private readonly field = new FormValue(this, () => this.formResetCallback());
  private readonly output: HTMLElement;
  private readonly caption: HTMLElement;
  readonly control: HTMLInputElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host {
          display: block;
          font: 500 var(--orc-font-size-sm, 13px)/1.5 var(--orc-font-sans, system-ui, sans-serif);
          color: var(--orc-text, #c7cfca);
        }
        :host([hidden]) { display: none; }
        label { display: flex; gap: var(--orc-space-2, 8px); justify-content: space-between; }
        [part="value"] {
          font-family: var(--orc-font-mono, monospace);
          color: var(--orc-green-text, #9dc76b);
        }
        input {
          display: block;
          margin: var(--orc-space-1, 4px) 0 0;
          width: 100%;
          height: 24px;
          accent-color: var(--orc-green, #9dc76b);
          cursor: pointer;
        }
        /* Styling a Firefox thumb opts the entire slider out of native paint.
           Keep the track and fill identical when focus comes and goes. */
        @supports selector(input::-moz-range-thumb) {
          input { appearance: none; background: transparent; }
          input::-moz-range-track, input::-moz-range-progress {
            height: 6px;
            border-radius: var(--orc-radius-pill, 999px);
            background: var(--orc-control-border, #757d79);
          }
          input::-moz-range-progress, input::-moz-range-thumb {
            background: var(--orc-green, #9dc76b);
          }
          input::-moz-range-thumb {
            width: 16px;
            height: 16px;
            border: 0;
            border-radius: 50%;
          }
          @media (forced-colors: active) {
            input::-moz-range-track { border: 1px solid ButtonText; }
            input::-moz-range-thumb { border: 2px solid ButtonText; }
          }
        }
        @supports selector(input::-webkit-slider-thumb) or selector(input::-moz-range-thumb) {
          input:focus-visible { outline: none; }
          input:focus-visible::-webkit-slider-thumb { ${thumbFocus} }
          input:focus-visible::-moz-range-thumb { ${thumbFocus} }
        }
        @media (forced-colors: active) {
          input:focus-visible { --orc-focus-ring: 2px solid Highlight; }
        }
        input:disabled { cursor: default; }
        :host([disabled]), :host(:disabled) { opacity: var(--orc-opacity-disabled, 0.55); }
      </style>
      <label for="slider"><span part="label"></span><span part="value" aria-hidden="true"></span></label>
      <input part="input" id="slider" type="range">`;
    this.control = root.querySelector("input")!;
    this.caption = root.querySelector('[part="label"]')!;
    this.output = root.querySelector('[part="value"]')!;
    this.control.addEventListener("input", () => this.syncValue());
    this.control.addEventListener("change", event => {
      this.syncValue();
      if (!event.composed) this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    });
  }

  connectedCallback(): void { this.syncValue(); }
  disconnectedCallback(): void { this.field.disconnect(); }
  formDisabledCallback(disabled: boolean): void { this.control.disabled = disabled; }
  formResetCallback(): void {
    this.control.value = this.getAttribute("value") ?? "";
    this.syncValue();
  }

  attributeChangedCallback(name: string, _previous: string | null, value: string | null): void {
    if (name === "label") this.caption.textContent = value ?? "";
    else if (name !== "name") {
      if (value === null) this.control.removeAttribute(name);
      else this.control.setAttribute(name, value);
    }
    this.syncValue();
  }

  private syncValue(): void {
    this.output.textContent = this.getAttribute("aria-valuetext") ?? this.value;
    this.field.sync([this.value]);
  }

  get value(): string { return this.control.value; }
  set value(next: string | number) {
    this.control.value = String(next);
    this.syncValue();
  }
  get disabled(): boolean { return this.hasAttribute("disabled"); }
  set disabled(value: boolean) { this.toggleAttribute("disabled", value); }
  focus(options?: FocusOptions): void { this.control.focus(options); }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-range": OrcRange;
  }
}
