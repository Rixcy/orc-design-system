const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

// A native-CSS phase stepper: small rounded steps
// joined by connector rules, with `done` (green tint) and `current` (accent
// tint) states layered over a muted pending default. Presentational only —
// an ordered progress indicator, not a navigation control.
const template = `
  <style>
    :host {
      display: block;
      max-inline-size: 100%;
      font-family: var(--orc-font-sans, Inter, ui-sans-serif, system-ui, sans-serif);
    }

    ol {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--orc-space-1, 4px);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: var(--orc-space-1, 4px);
      margin: 0;
    }

    li:not(:last-child)::after {
      content: "";
      inline-size: 14px;
      block-size: 1px;
      background: var(--orc-border, #3b4540);
      flex-shrink: 0;
    }

    .step {
      font-size: var(--orc-font-size-label, 11px);
      padding: 2px 8px;
      border-radius: var(--orc-radius-lg, 12px);
      border: var(--orc-border-width, 1px) solid var(--orc-border, #3b4540);
      color: var(--orc-heading, #e0e5e2);
      background: var(--orc-chip, #29312c);
    }

    .step.pending {
      color: var(--orc-muted-strong, #aeb5b0);
    }

    .step.done {
      border-color: var(--orc-green, #9dc76b);
      background: color-mix(in srgb, var(--orc-green, #9dc76b) 12%, transparent);
      color: var(--orc-green-text, #9dc76b);
    }

    .step.current {
      border-color: var(--orc-accent, #78a9c2);
      background: color-mix(in srgb, var(--orc-accent, #78a9c2) 12%, transparent);
      color: var(--orc-accent-text, #78a9c2);
      font-weight: var(--orc-font-weight-semibold, 600);
    }

    .visually-hidden {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      margin: -1px;
      padding: 0;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  </style>
  <ol part="list"></ol>
`;

function parseSteps(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((label) => label.trim())
    .filter((label) => label.length > 0);
}

function resolveCurrentIndex(steps: string[], current: string | null): number {
  if (current === null) return -1;
  const trimmed = current.trim();
  if (trimmed.length === 0) return -1;

  if (/^\d+$/.test(trimmed)) {
    // An index past the last step means every step is done and none is current.
    const index = Number.parseInt(trimmed, 10);
    return Math.min(index, steps.length);
  }

  return steps.findIndex((label) => label === trimmed);
}

/**
 * `<orc-stepper>` renders an ordered progress trail from a comma-separated
 * step list, marking one step as current.
 *
 * @customElement orc-stepper
 * @attr {string} steps - Comma-separated step labels.
 * @attr {string} current - Current step, as a zero-based index or a step label.
 * @csspart list - The ordered list wrapper.
 * @csspart step - Each step pill.
 */
export class OrcStepper extends HTMLElementBase {
  static get observedAttributes(): string[] {
    return ["steps", "current"];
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

  private get list(): HTMLOListElement | null {
    return this.shadowRoot?.querySelector("ol") ?? null;
  }

  private render(): void {
    const list = this.list;
    if (!list) return;

    const steps = parseSteps(this.getAttribute("steps"));
    const currentIndex = resolveCurrentIndex(steps, this.getAttribute("current"));

    list.replaceChildren(
      ...steps.map((label, index) => {
        const item = document.createElement("li");

        const pill = document.createElement("span");
        pill.className = "step";
        pill.setAttribute("part", "step");
        pill.textContent = label;

        if (index === currentIndex) {
          pill.classList.add("current");
          item.setAttribute("aria-current", "step");
        } else if (currentIndex !== -1 && index < currentIndex) {
          pill.classList.add("done");
          const affix = document.createElement("span");
          affix.className = "visually-hidden";
          affix.textContent = " (done)";
          pill.append(affix);
        } else {
          pill.classList.add("pending");
        }

        item.append(pill);
        return item;
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-stepper": OrcStepper;
  }
}
