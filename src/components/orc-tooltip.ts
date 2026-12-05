import { computeFloatingLayerPosition } from "./floating-layer";

const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

let nextId = 0;

/**
 * Wrap one focusable control. The hint supplements its accessible name.
 * @customElement orc-tooltip
 * @attr {string} text - Plain text description.
 * @slot - A focusable element or Orc button.
 * @csspart bubble - Visible hint.
 */
export class OrcTooltip extends HTMLElementBase {
  static observedAttributes = ["text"];
  private readonly bubble: HTMLElement;
  private readonly description = document.createElement("span");
  private readonly observer = new MutationObserver(() => this.link());
  private control?: HTMLElement;
  private savedTitle?: string;
  private hovered = false;
  private focused = false;
  private timer?: number;

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host { display: inline-flex; max-width: 100%; }
        :host([hidden]), [hidden] { display: none; }
        [part="bubble"] {
          position: fixed;
          inset: auto;
          z-index: calc(var(--orc-z-modal, 100) + 1);
          box-sizing: border-box;
          margin: 0;
          max-width: min(30ch, 100vw - 16px);
          max-height: calc(100vh - 16px);
          overflow-wrap: anywhere;
          padding: 5px 9px;
          border: var(--orc-border-width, 1px) solid transparent;
          border-radius: var(--orc-radius-sm, 4px);
          background: var(--orc-heading, #e0e5e2);
          color: var(--orc-bg, #1a1c20);
          font: 500 var(--orc-font-size-xs, 12px)/1.45 var(--orc-font-sans, system-ui, sans-serif);
          text-align: start;
        }
      </style>
      <slot></slot>
      <div part="bubble" popover="manual" aria-hidden="true" hidden></div>`;
    this.bubble = root.querySelector("div")!;
    this.description.hidden = true;
    this.description.id = "orc-tooltip-" + ++nextId;
    this.description.setAttribute("role", "tooltip");
    root.querySelector("slot")!.addEventListener("slotchange", () => this.link());
    this.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      this.hovered = true;
      this.schedule(350);
    });
    this.addEventListener("pointerleave", () => {
      this.hovered = false;
      if (!this.focused) this.schedule(120);
    });
    this.addEventListener("focusin", () => {
      this.focused = true;
      this.show();
    });
    this.addEventListener("focusout", () => {
      this.focused = false;
      if (!this.hovered) this.hide();
    });
  }

  connectedCallback(): void { this.link(); }
  disconnectedCallback(): void {
    this.hovered = this.focused = false;
    this.hide();
    this.unlink();
  }

  get text(): string { return this.getAttribute("text")?.trim() ?? ""; }
  set text(value: string) { this.setAttribute("text", value); }

  attributeChangedCallback(): void {
    this.description.textContent = this.bubble.textContent = this.text;
    this.link();
    if (!this.text) this.hide();
    else if (!this.bubble.hidden) this.position();
  }

  // ID references cannot cross a shadow root. Keep the hidden description
  // beside the actual focus target, including when a button becomes a link.
  private link(): void {
    if (!this.isConnected) return;
    const child = this.firstElementChild;
    const target = child?.shadowRoot?.querySelector("button, a, input") ?? child;
    if (!this.text || target === this.description || !(target instanceof HTMLElement)) {
      this.unlink();
      this.hide();
      return;
    }
    if (this.control !== target) {
      this.unlink();
      this.control = target;
      target.after(this.description);
      const ids = [target.getAttribute("aria-describedby"), this.description.id];
      target.setAttribute("aria-describedby", ids.filter(Boolean).join(" "));
      this.observer.observe(target, { attributes: true, attributeFilter: ["title"] });
      if (child?.shadowRoot) this.observer.observe(child.shadowRoot, { childList: true });
    }
    if (target.hasAttribute("title")) {
      this.savedTitle = target.title;
      target.removeAttribute("title");
    }
  }

  private unlink(): void {
    this.observer.disconnect();
    if (!this.control) return;
    const ids = (this.control.getAttribute("aria-describedby") ?? "").split(/\s+/)
      .filter(id => id && id !== this.description.id);
    if (ids.length) this.control.setAttribute("aria-describedby", ids.join(" "));
    else this.control.removeAttribute("aria-describedby");
    if (this.savedTitle !== undefined) this.control.title = this.savedTitle;
    this.savedTitle = undefined;
    this.description.remove();
    this.control = undefined;
  }

  private schedule(delay: number): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.hovered ? this.show() : this.hide(), delay);
  }

  private show(): void {
    window.clearTimeout(this.timer);
    this.link();
    if (!this.control || !this.bubble.hidden) return;
    this.bubble.hidden = false;
    this.bubble.showPopover?.();
    this.position();
    window.addEventListener("keydown", this.onKey, true);
    window.addEventListener("scroll", this.position, true);
    window.addEventListener("resize", this.position);
  }

  private readonly position = (): void => {
    const rect = this.getBoundingClientRect();
    const size = this.bubble.getBoundingClientRect();
    const { left, top } = computeFloatingLayerPosition(
      { left: rect.left + (rect.width - size.width) / 2, top: rect.top, bottom: rect.bottom },
      size, { width: window.innerWidth, height: window.innerHeight }, 6,
    );
    this.bubble.style.left = left + "px";
    this.bubble.style.top = top + "px";
  };

  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    this.hide();
  };

  private hide(): void {
    window.clearTimeout(this.timer);
    if (this.bubble.hidden) return;
    if (this.bubble.isConnected) this.bubble.hidePopover?.();
    this.bubble.hidden = true;
    window.removeEventListener("keydown", this.onKey, true);
    window.removeEventListener("scroll", this.position, true);
    window.removeEventListener("resize", this.position);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-tooltip": OrcTooltip;
  }
}
