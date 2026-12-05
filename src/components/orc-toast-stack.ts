const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

export interface OrcToastAction {
  label: string;
  onClick: (toast: OrcToastHandle) => void;
  dismiss?: boolean;
}

export interface OrcToastOptions {
  description?: string;
  tone?: "info" | "success" | "error" | "loading";
  actions?: OrcToastAction[];
  /** Milliseconds. Zero keeps the notification until dismissed. */
  duration?: number;
}

export interface OrcToastHandle {
  update(next: string | (OrcToastOptions & { title?: string })): OrcToastHandle;
  dismiss(): void;
}

const template = `
  <style>
    :host {
      position: fixed;
      inset-inline-end: var(--orc-space-4, 16px);
      bottom: var(--orc-space-4, 16px);
      z-index: var(--orc-z-modal, 100);
      display: grid;
      gap: var(--orc-space-2, 8px);
      width: min(350px, 100vw - 32px);
      max-height: calc(100vh - 32px);
      overflow: auto;
      overscroll-behavior: contain;
      color: var(--orc-text, #c7cfca);
      font: var(--orc-font-weight-regular, 400) var(--orc-font-size-sm, 13px)/1.5 var(--orc-font-sans, system-ui, sans-serif);
      text-align: start;
    }
    :host([hidden]), [hidden] { display: none; }
    article {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: start;
      gap: var(--orc-space-2, 8px);
      padding: 12px;
      background: var(--orc-panel, #16181b);
      border: var(--orc-border-width, 1px) solid var(--orc-border, #3b4540);
      border-radius: var(--orc-radius-md, 8px);
      overflow-wrap: anywhere;
    }
    .mark {
      display: grid;
      place-items: center;
      box-sizing: border-box;
      width: 16px;
      height: 16px;
      margin-top: 2px;
      border: 1.5px solid;
      border-radius: 50%;
      color: var(--orc-accent-text, #78a9c2);
      font: 700 11px/1 var(--orc-font-mono, monospace);
    }
    [data-tone="success"] .mark { color: var(--orc-green-text, #9dc76b); }
    [data-tone="error"] .mark { color: var(--orc-red-text, #e87878); }
    [data-tone="loading"] .mark { border-inline-end-color: transparent; }
    @media (prefers-reduced-motion: no-preference) {
      [data-tone="loading"] .mark { animation: spin .8s linear infinite; }
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    strong { display: block; color: var(--orc-heading, #e0e5e2); font-weight: var(--orc-font-weight-semibold, 600); }
    [part="actions"] { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    [part="actions"]:empty { display: none; }
    button {
      border-radius: var(--orc-radius-sm, 4px);
      background: transparent;
      border: var(--orc-border-width, 1px) solid var(--orc-border, #3b4540);
      color: inherit;
      font: inherit;
      font-weight: 500;
      cursor: pointer;
      padding: 2px 8px;
    }
    button[part="dismiss"] { border: 0; margin: -2px; padding: 0; width: 24px; font: 18px/24px system-ui; }
    button:hover { background: var(--orc-chip, #303733); }
    button:focus-visible { outline: var(--orc-focus-ring, 2px solid currentColor); outline-offset: 2px; }
  </style>`;

/**
 * Mount once inside the application's theme scope. No global container is created.
 * @customElement orc-toast-stack
 * @csspart toast - One notification.
 * @csspart actions - Action buttons container.
 * @csspart dismiss - Close button.
 */
export class OrcToastStack extends HTMLElementBase {
  private readonly items = new Set<{ pause(): void; resume(): void; dismiss(): void }>();
  private hovered = false;
  private focused = false;

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = template;
    this.addEventListener("pointerenter", () => { this.hovered = true; this.syncTimers(); });
    this.addEventListener("pointerleave", () => { this.hovered = false; this.syncTimers(); });
    this.addEventListener("focusin", () => { this.focused = true; this.syncTimers(); });
    this.addEventListener("focusout", () => { this.focused = false; this.syncTimers(); });
  }

  connectedCallback(): void {
    this.ownerDocument.addEventListener("visibilitychange", this.syncTimers);
    this.syncTimers();
  }

  disconnectedCallback(): void {
    this.ownerDocument.removeEventListener("visibilitychange", this.syncTimers);
    this.hovered = this.focused = false;
    for (const item of this.items) item.dismiss();
  }

  private readonly syncTimers = (): void => {
    const paused = this.hovered || this.focused || this.ownerDocument.hidden || !this.isConnected;
    for (const item of this.items) paused ? item.pause() : item.resume();
  };

  show(title: string, options: OrcToastOptions = {}): OrcToastHandle {
    const card = document.createElement("article");
    card.setAttribute("part", "toast");
    card.innerHTML = `
      <span class="mark" aria-hidden="true"></span>
      <div>
        <div aria-atomic="true"><strong></strong><span></span></div>
        <div part="actions"></div>
      </div>
      <button type="button" part="dismiss" aria-label="Dismiss notification">×</button>`;
    const message = card.querySelector("[aria-atomic]")!;
    const actions = card.querySelector('[part="actions"]')!;
    const close = card.querySelector("button")!;
    const mark = card.querySelector(".mark")!;
    let settings: OrcToastOptions & { title: string } = { title };
    let remaining = 0;
    let started = 0;
    let timer: number | undefined;

    const pause = () => {
      if (timer === undefined) return;
      window.clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(1, remaining - (Date.now() - started));
    };
    const resume = () => {
      if (timer !== undefined || remaining <= 0) return;
      started = Date.now();
      timer = window.setTimeout(dismiss, remaining);
    };
    const dismiss = () => {
      if (!this.items.delete(item)) return;
      pause();
      card.remove();
      if (this.focused && !this.shadowRoot?.activeElement) {
        this.focused = false;
        this.syncTimers();
      }
    };
    const item = { pause, resume, dismiss };
    const handle: OrcToastHandle = {
      dismiss,
      update: next => {
        if (!this.items.has(item)) return handle;
        const patch = typeof next === "string" ? { title: next } : next;
        settings = { ...settings, ...patch };
        const { tone = "info", title, description = "" } = settings;
        card.dataset.tone = tone;
        mark.textContent = { info: "i", success: "✓", error: "!", loading: "" }[tone];
        // Only the message is live. Buttons and the rest of the stack stay quiet.
        message.setAttribute("role", tone === "error" ? "alert" : "status");
        const heading = message.querySelector("strong")!;
        const detail = message.querySelector("span")!;
        if (heading.textContent !== title) heading.textContent = title;
        if (detail.textContent !== description) detail.textContent = description;
        if (patch.actions) {
          if (actions.contains(this.shadowRoot?.activeElement ?? null)) close.focus();
          actions.replaceChildren(...patch.actions.map(action => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = action.label;
            button.addEventListener("click", () => {
              action.onClick(handle);
              if (action.dismiss !== false) dismiss();
            });
            return button;
          }));
        }
        pause();
        remaining = settings.duration ?? (tone === "loading" ? 0 : settings.actions?.length ? 10000 : 5000);
        this.syncTimers();
        return handle;
      },
    };
    close.addEventListener("click", dismiss);
    this.items.add(item);
    this.shadowRoot!.prepend(card);
    return handle.update(options);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-toast-stack": OrcToastStack;
  }
}
