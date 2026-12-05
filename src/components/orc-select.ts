import { FloatingLayerController } from "./floating-layer";
import { FormValue } from "./form-value";
import { syncDescription } from "./field-chrome";

const HTMLElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

let instanceCount = 0;

const CHEVRON = `
  <svg class="chevron" part="chevron" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
    <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
`;

const COMPACT_TRIGGER = `
  :host([size="compact"]) .trigger {
    padding: 3px 10px;
    font-size: var(--orc-font-size-xs, 12px);
    font-weight: var(--orc-font-weight-semibold, 600);
    line-height: var(--orc-line-height-label, 1.4);
    border-radius: var(--orc-radius-chip, 12px);
    min-height: 0;
    block-size: auto;
    background: var(--orc-select-compact-bg, var(--orc-panel, #16181b));
  }

  :host([size="compact"]) .chevron {
    width: 8px;
    height: 8px;
  }
`;

// A themed trigger + manually-positioned listbox in front of a real <select>,
// mirrored from light-DOM <option> data into the shadow root. Ported from
// orc-ui's enhanceSelect(); manual positioning (no Popover API) because
// Orc.app's WKWebView is Safari 16.5.
const template = `
  <style>
    :host {
      display: inline-block;
      max-inline-size: 100%;
      font-family: var(--orc-font-sans, Inter, ui-sans-serif, system-ui, sans-serif);
    }

    :host([disabled]) {
      cursor: not-allowed;
    }

    .wrap {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }

    .label {
      color: var(--orc-text, #c7cfca);
      font-size: var(--orc-font-size-sm, 13px);
      font-weight: var(--orc-font-weight-semibold, 600);
    }

    /* Same screen-reader-only treatment as the other Orc fields' .sr-only. */
    .label.sr-only,
    .description {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    .control {
      position: relative;
      display: flex;
      min-width: 0;
    }

    .trigger {
      font: inherit;
      font-size: var(--orc-font-size-sm, 13px);
      padding: 6px 10px;
      width: 100%;
      min-width: 0;
      min-height: 30px;
      background: var(--orc-panel, #16181b);
      color: var(--orc-text, #c7cfca);
      border: var(--orc-border-width, 1px) solid var(--orc-control-border, #757d79);
      border-radius: var(--orc-radius-md, 8px);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--orc-space-2, 8px);
      text-align: left;
    }

    ${COMPACT_TRIGGER}

    .trigger:hover:not(:disabled) {
      border-color: var(--orc-green, #9dc76b);
    }

    .trigger:focus-visible {
      outline: var(--orc-focus-ring, 1px solid #9dc76b);
      outline-offset: 1px;
    }

    .trigger[aria-expanded="true"] {
      border-color: var(--orc-green, #9dc76b);
    }

    .trigger[aria-expanded="true"] .chevron {
      transform: rotate(180deg);
    }

    .trigger:disabled {
      opacity: var(--orc-opacity-disabled, 0.55);
      cursor: not-allowed;
    }

    .value {
      flex: 1;
      min-width: 0;
      min-block-size: 1lh;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .chevron {
      flex-shrink: 0;
      color: var(--orc-muted-strong, #aeb5b0);
    }

    @media (prefers-reduced-motion: no-preference) {
      .chevron {
        transition: transform var(--orc-duration-normal, 160ms) var(--orc-ease-out, cubic-bezier(0, 0, 0.2, 1));
      }
    }

    /* position:fixed escapes any ancestor's scroll clip and needs no
       top-layer support — no Popover API in Orc.app's WKWebView. */
    .menu {
      display: none;
      position: fixed;
      z-index: var(--orc-z-dropdown, 30);
      margin: 0;
      padding: var(--orc-space-1, 4px);
      box-sizing: border-box;
      max-width: calc(100vw - 16px);
      background: var(--orc-panel, #16181b);
      color: var(--orc-text, #c7cfca);
      border: var(--orc-border-width, 1px) solid var(--orc-border, #3b4540);
      border-radius: var(--orc-radius-md, 8px);
    }

    .menu.open {
      display: block;
      animation: orc-select-in var(--orc-duration-fast, 120ms) var(--orc-ease-out, cubic-bezier(0, 0, 0.2, 1));
    }

    /* Slide only, no opacity ramp: an opacity keyframe starting at 0 makes
       getComputedStyle(menu).opacity read "0" synchronously right after
       open() adds this class (the animation's own from-state), so anything
       that reads content/contrast immediately after open — including the
       a11y scan and the empty-state visibility check — could see a
       transiently invisible, contrast-blended menu. */
    @keyframes orc-select-in {
      from {
        transform: translateY(-4px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .menu.open {
        animation: none;
      }
    }

    .search {
      display: block;
      width: 100%;
      box-sizing: border-box;
      margin: 0 0 4px;
      padding: 6px 9px;
      border: var(--orc-border-width, 1px) solid var(--orc-control-border, #757d79);
      border-radius: var(--orc-radius-sm, 4px);
      background: var(--orc-bg, #1a1c20);
      color: var(--orc-text, #c7cfca);
      font: inherit;
      font-size: var(--orc-font-size-sm, 13px);
    }

    .search[hidden] {
      display: none;
    }

    .search:focus-visible {
      outline: var(--orc-focus-ring, 1px solid #9dc76b);
      outline-offset: -1px;
    }

    .listbox {
      max-height: min(280px, 50vh);
      overflow-y: auto;
      overscroll-behavior: contain;
    }

    .empty {
      padding: 8px 9px;
      color: var(--orc-muted-strong, #aeb5b0);
      font-size: var(--orc-font-size-xs, 12px);
    }

    .empty[hidden] {
      display: none;
    }

    .option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 5px 9px;
      border-radius: var(--orc-radius-sm, 4px);
      cursor: pointer;
      font-size: var(--orc-font-size-sm, 13px);
      color: var(--orc-text, #c7cfca);
      white-space: nowrap;
    }

    .option[hidden] {
      display: none;
    }

    .option-label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .option:hover {
      background: var(--orc-chip, #29312c);
      color: var(--orc-heading, #e0e5e2);
    }

    /* Roving-tabindex listbox: focus itself is the "currently highlighted
       option" cue, so this fires on any focus, not just :focus-visible. */
    .option:focus {
      background: var(--orc-chip, #29312c);
      color: var(--orc-heading, #e0e5e2);
      outline: var(--orc-focus-ring, 1px solid #9dc76b);
      outline-offset: -2px;
    }

    /* Selection is never colour-only: a checkmark (single) or a filled
       checkbox glyph (multi) carries the state too. */
    .option[aria-disabled="true"] {
      opacity: var(--orc-opacity-disabled, 0.55);
      cursor: default;
    }

    .option[aria-selected="true"] {
      color: var(--orc-green-text, var(--orc-green, #9dc76b));
      font-weight: var(--orc-font-weight-semibold, 600);
    }

    .option[aria-selected="true"]::after {
      content: "\\2713";
      font-size: var(--orc-font-size-label, 11px);
    }

    .listbox[aria-multiselectable="true"] .option {
      justify-content: flex-start;
    }

    .listbox[aria-multiselectable="true"] .option::before {
      content: "";
      width: 13px;
      height: 13px;
      flex-shrink: 0;
      border: var(--orc-border-width, 1px) solid var(--orc-muted-strong, #aeb5b0);
      border-radius: var(--orc-radius-sm, 4px);
      background: var(--orc-bg, #1a1c20);
    }

    .listbox[aria-multiselectable="true"] .option[aria-selected="true"]::before {
      content: "\\2713";
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--orc-accent-strong, #78a9c2);
      border-color: var(--orc-accent-strong, #78a9c2);
      color: var(--orc-bg, #1a1c20);
      font-size: var(--orc-font-size-label, 11px);
      line-height: 1;
    }

    .listbox[aria-multiselectable="true"] .option[aria-selected="true"]::after {
      content: none;
    }

    @media (forced-colors: active) {
      .trigger:focus-visible,
      .search:focus-visible,
      .option:focus {
        outline-color: Highlight;
      }
    }

    /* The mirrored value holder — never shown, never focusable. */
    .native-select {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      border: 0;
    }
  </style>
  <div class="wrap">
    <span class="label" part="label"></span>
    <div class="control" part="control field">
      <button type="button" class="trigger" part="trigger" aria-haspopup="listbox" aria-expanded="false">
        <span class="value" part="value"></span>
        ${CHEVRON}
      </button>
      <div class="menu" part="menu panel" tabindex="-1">
        <input class="search" part="search" type="search" autocomplete="off" spellcheck="false" placeholder="Search…" hidden />
        <div class="listbox" part="listbox list" role="listbox"></div>
        <div class="empty" role="status" aria-live="polite" hidden></div>
      </div>
    </div>
    <select class="native-select" tabindex="-1" aria-hidden="true"></select>
    <p class="description" hidden></p>
  </div>
`;

function matchesQuery(text: string, query: string): boolean {
  return text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}

/**
 * `<orc-select>` is Orc's custom select: a themed trigger button and a
 * manually-positioned listbox in front of a real `<select>` mirrored into the
 * shadow root, so every ARIA IDREF stays inside one shadow tree. Ported from
 * orc-ui's `enhanceSelect`.
 *
 * Content API: provide light-DOM `<option>` children, exactly as with a
 * native `<select>`. They are read as data — hidden from the a11y tree and
 * mirrored into the shadow-root `<select>`, which is the real value holder.
 * Read/write selection through this element's `value`/`selectedOptions`
 * properties or its mirrored `select`, not the light-DOM options directly.
 * After mutating the light-DOM options from JS (e.g. an async fetch), call
 * `syncCustomSelect()` to refresh the mirror; a `MutationObserver` also does
 * this automatically for simple childList changes.
 *
 * @customElement orc-select
 * @csspart label
 * @csspart control
 * @csspart field
 * @csspart trigger
 * @csspart value
 * @csspart chevron
 * @csspart menu
 * @csspart panel
 * @csspart search
 * @csspart listbox
 * @csspart list
 * @csspart option
 * @attr {string} name - Form field name. Multiple selections submit repeated values.
 * @attr {string} label - Visible label text.
 * @attr {boolean} label-hidden - Visually hides the label while keeping it as the accessible name.
 * @attr {string} aria-label - Accessible name used when no visible label is set.
 * @attr {boolean} searchable - Shows a search box that filters options case-insensitively.
 * @attr {boolean} disable-search - Reflected. Hides search and overrides `searchable`.
 * @attr {boolean} disabled - Reflected. Disables the trigger and the mirrored select.
 * @attr {boolean} multiple - Reflected. Enables multi-select with checkbox-style options.
 * @attr {string} description - Extra hint announced with the trigger (rendered visually hidden).
 * @attr {"default"|"compact"} size - Trigger density. Defaults to `default`.
 * @fires change - Fired when the selection changes, mirroring the native `<select>` `change` event.
 * @cssprop [--orc-select-compact-bg] - Compact-trigger background. Defaults to
 *   `--orc-panel`; set it to `transparent` for a borderless badge trigger. The
 *   open menu keeps reading `--orc-panel` directly and ignores this property.
 */
export class OrcSelect extends HTMLElementBase {
  static readonly formAssociated = true;
  private readonly formValue = new FormValue(this, () => this.formResetCallback());
  private layer?: FloatingLayerController;
  private fieldsetDisabled = false;

  static get observedAttributes(): string[] {
    return [
      "name",
      "label",
      "label-hidden",
      "aria-label",
      "description",
      "disabled",
      "multiple",
      "searchable",
      "disable-search",
    ];
  }

  private readonly elementId = `orc-select-${++instanceCount}`;
  private mutationObserver: MutationObserver | undefined;
  private statusMessage = "";

  private readonly onTriggerClick = (): void => {
    if (this.menuEl?.classList.contains("open")) this.close();
    else this.open();
  };

  private readonly onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.open();
    }
  };

  private readonly onSearchInput = (): void => {
    this.updateVisibility();
  };

  private readonly onMenuKeydown = (event: KeyboardEvent): void => {
    const search = this.searchEl;
    const active = this.shadowRoot?.activeElement ?? null;
    const opts = this.visibleOptions();

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      this.triggerEl?.focus();
      return;
    }

    if (search && active === search) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        opts[0]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        opts[opts.length - 1]?.focus();
      } else if (event.key === "Enter" && !event.isComposing) {
        if (opts.length) {
          event.preventDefault();
          this.pick(opts[0]);
        }
      } else if (event.key === "Tab") {
        this.close();
      }
      return;
    }

    const index = opts.indexOf(active as HTMLElement);
    if (event.key === "ArrowDown") {
      opts[Math.min(index + 1, opts.length - 1)]?.focus();
    } else if (event.key === "ArrowUp") {
      opts[Math.max(index - 1, 0)]?.focus();
    } else if (event.key === "Home") {
      opts[0]?.focus();
    } else if (event.key === "End") {
      opts[opts.length - 1]?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      if (opts[index]) this.pick(opts[index]);
    } else if (event.key === "Tab") {
      // single-select Tab commits; multi-select Tab keeps the checked set
      if (this.multiple || !opts[index]) this.close();
      else this.pick(opts[index]);
      return;
    } else if (
      this.searchEnabled &&
      search &&
      event.key.length === 1 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      search.focus();
      search.value += event.key;
      this.updateVisibility();
      return;
    } else if (/^[a-z0-9]$/i.test(event.key)) {
      // typeahead: jump to the first match
      opts
        .find((option) =>
          (option.querySelector(".option-label")?.textContent ?? "")
            .toLowerCase()
            .startsWith(event.key.toLowerCase()),
        )
        ?.focus();
      return;
    } else {
      return;
    }
    event.preventDefault();
  };

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = template;

    const trigger = this.triggerEl;
    const listbox = this.listboxEl;
    const label = this.labelEl;
    const value = this.valueEl;
    const search = this.searchEl;

    if (trigger) trigger.id = this.elementId;
    if (listbox) listbox.id = `${this.elementId}-listbox`;
    if (label) label.id = `${this.elementId}-label`;
    if (value) value.id = `${this.elementId}-value`;
    if (trigger && listbox) trigger.setAttribute("aria-controls", listbox.id);
    if (search && listbox) search.setAttribute("aria-controls", listbox.id);

    trigger?.addEventListener("click", this.onTriggerClick);
    trigger?.addEventListener("keydown", this.onTriggerKeydown);
    this.menuEl?.addEventListener("keydown", this.onMenuKeydown);
    search?.addEventListener("input", this.onSearchInput);
  }

  connectedCallback(): void {
    this.syncLabelling();
    this.syncDescriptionState();
    this.syncSearchableState();
    this.syncCustomSelect();

    this.mutationObserver = new MutationObserver((records) => {
      const changes = records.filter(record =>
        record.target instanceof HTMLOptionElement ||
        [...record.addedNodes, ...record.removedNodes].some(node => node instanceof HTMLOptionElement),
      );
      if (!changes.length) return;
      if (changes.some(record => record.attributeName !== "disabled" && record.attributeName !== "value")) {
        this.syncCustomSelect();
        return;
      }
      // Refresh metadata in place so an availability change keeps the user's selection.
      const options = this.options;
      const rows = this.listboxEl?.children;
      this.querySelectorAll(":scope > option").forEach((source, index) => {
        const row = rows?.[index];
        const option = options[index];
        if (!(source instanceof HTMLOptionElement) || !option || !row) return;
        option.disabled = source.disabled;
        option.value = source.value;
        row.setAttribute("data-value", option.value);
        if (option.disabled) row.setAttribute("aria-disabled", "true");
        else row.removeAttribute("aria-disabled");
      });
      this.syncFormValue();
    });
    this.mutationObserver.observe(this, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["disabled", "selected", "value"],
    });
  }

  disconnectedCallback(): void {
    this.mutationObserver?.disconnect();
    this.mutationObserver = undefined;
    this.formValue.disconnect();
    this.close();
  }

  attributeChangedCallback(name: string): void {
    switch (name) {
      case "name":
        this.syncFormValue();
        break;
      case "label":
      case "label-hidden":
      case "aria-label":
        this.syncLabelling();
        break;
      case "description":
        this.syncDescriptionState();
        break;
      case "disabled":
        this.syncDisabledState();
        this.syncFormValue();
        break;
      case "multiple":
        this.syncCustomSelect();
        break;
      case "searchable":
      case "disable-search":
        this.syncSearchableState();
        break;
      default:
        break;
    }
  }

  formResetCallback(): void {
    this.close();
    this.syncCustomSelect();
  }

  formDisabledCallback(disabled: boolean): void {
    this.fieldsetDisabled = disabled;
    this.syncDisabledState();
  }

  get name(): string { return this.getAttribute("name") ?? ""; }
  set name(value: string) { this.setAttribute("name", value); }

  private syncFormValue(): void {
    this.formValue.sync(this.selectedNativeOptions().filter(option => !option.disabled).map(option => option.value));
  }

  /** The mirrored native `<select>` in the shadow root — the real value holder. */
  get select(): HTMLSelectElement | null {
    return this.shadowRoot?.querySelector(".native-select") ?? null;
  }

  get value(): string {
    return this.select?.value ?? "";
  }

  set value(next: string) {
    const select = this.select;
    if (select) select.value = next;
    this.updateTriggerValue();
    this.refreshOptionSelectedStates();
  }

  get selectedOptions(): HTMLOptionElement[] {
    return this.selectedNativeOptions();
  }

  get options(): HTMLOptionElement[] {
    return [...(this.select?.options ?? [])];
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(next: boolean) {
    this.toggleAttribute("disabled", Boolean(next));
  }

  get multiple(): boolean {
    return this.hasAttribute("multiple");
  }

  set multiple(next: boolean) {
    this.toggleAttribute("multiple", Boolean(next));
  }

  get searchable(): boolean {
    return this.hasAttribute("searchable");
  }

  set searchable(next: boolean) {
    this.toggleAttribute("searchable", Boolean(next));
  }

  /** Reflected. Hides search and overrides `searchable`. */
  get disableSearch(): boolean {
    return this.hasAttribute("disable-search");
  }

  set disableSearch(next: boolean) {
    this.toggleAttribute("disable-search", Boolean(next));
  }

  focus(options?: FocusOptions): void {
    this.triggerEl?.focus(options);
  }

  /**
   * Rebuilds the mirrored `<select>` and the visible listbox from the
   * current light-DOM `<option>` children. Call this after adding, removing
   * or mutating (e.g. `selected`) light-DOM options from JS — an async
   * fetch that populates the list, for instance. A `MutationObserver` calls
   * this automatically for plain childList changes, so this is mainly for
   * cases that also need `setCustomSelectStatus()` in the same tick.
   */
  syncCustomSelect(): void {
    // A synchronous refresh already includes pending option mutations.
    this.mutationObserver?.takeRecords();
    this.syncMultiselectState();
    this.mirrorLightOptions();
    this.renderListboxOptions();
    this.syncDisabledState();
    this.updateTriggerValue();
  }

  /**
   * Sets the empty-state message shown in the listbox (e.g. while options
   * load asynchronously) and its `aria-busy` state. Call with no arguments
   * to clear back to the default "No matches" / "No options available" text.
   */
  setCustomSelectStatus(message = "", busy = false): void {
    this.statusMessage = message;
    const listbox = this.listboxEl;
    if (listbox) {
      if (busy) listbox.setAttribute("aria-busy", "true");
      else listbox.removeAttribute("aria-busy");
    }
    this.updateVisibility();
  }

  private get labelEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector(".label") ?? null;
  }

  private get triggerEl(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector(".trigger") ?? null;
  }

  private get valueEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector(".value") ?? null;
  }

  private get menuEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector(".menu") ?? null;
  }

  private get searchEl(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector(".search") ?? null;
  }

  private get listboxEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector(".listbox") ?? null;
  }

  private get emptyEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector(".empty") ?? null;
  }

  private get searchEnabled(): boolean {
    return this.searchable && !this.disableSearch;
  }

  private syncLabelling(): void {
    const label = this.labelEl;
    const value = this.valueEl;
    const trigger = this.triggerEl;
    if (!label || !trigger) return;

    const labelText = this.getAttribute("label")?.trim() ?? "";
    const ariaLabel = this.getAttribute("aria-label")?.trim() ?? "";
    const text = labelText || ariaLabel;

    label.textContent = text;
    // Visible label wins; an aria-label-only host still needs a name, kept
    // in the accessible-name computation via aria-labelledby but rendered
    // visually hidden — same sr-only technique the text fields use.
    label.classList.toggle("sr-only", labelText === "" || this.hasAttribute("label-hidden"));

    // name = "<label> <current value>", the same "Label, currently: value"
    // shape a native select announces — a plain <button> has no accessible
    // value of its own, so the current selection is folded into the name.
    const ids = [label.id, value?.id].filter(Boolean).join(" ");
    if (ids) trigger.setAttribute("aria-labelledby", ids);
    // The listbox names itself after the field label alone (not the current
    // value) — same id, reused rather than duplicated as a literal string.
    if (this.listboxEl) this.listboxEl.setAttribute("aria-labelledby", label.id);
    if (this.searchEl) {
      this.searchEl.setAttribute("aria-label", `Search ${text || "options"}`);
    }
  }

  private syncDescriptionState(): void {
    const trigger = this.triggerEl;
    if (!trigger) return;
    syncDescription(
      this.shadowRoot,
      trigger,
      this.getAttribute("description")?.trim() ?? "",
      this.elementId,
    );
  }

  private syncDisabledState(): void {
    const trigger = this.triggerEl;
    const select = this.select;
    const disabled = this.disabled || this.fieldsetDisabled;
    if (trigger) trigger.disabled = disabled;
    if (select) select.disabled = disabled;
    if (disabled) this.close();
  }

  private syncSearchableState(): void {
    const search = this.searchEl;
    const wasFocused = this.menuEl?.classList.contains("open") && this.shadowRoot?.activeElement === search;
    if (search && !this.searchEnabled) search.value = "";
    if (search) search.hidden = !this.searchEnabled;
    this.updateVisibility();
    if (wasFocused && !this.searchEnabled) {
      this.focusSelectedOrFirstOption();
    }
  }

  private syncMultiselectState(): void {
    const select = this.select;
    const listbox = this.listboxEl;
    if (select) select.multiple = this.multiple;
    // Written as an explicit "true"/"false" token, per the ARIA spec's
    // enumerated value for aria-multiselectable — not a bare boolean
    // attribute, which would leave a meaningless empty-string value.
    if (listbox) listbox.setAttribute("aria-multiselectable", String(this.multiple));
  }

  // Light-DOM <option> children are the content API and stay in the DOM as
  // pure data: hidden from the a11y tree and copied into the shadow-root
  // <select>, which is the interactive value holder. Copies, not references,
  // so every ARIA IDREF the widget needs stays inside this one shadow tree.
  private mirrorLightOptions(): void {
    const select = this.select;
    if (!select) return;
    const sourceOptions = [...this.children].filter(
      (child): child is HTMLOptionElement => child instanceof HTMLOptionElement,
    );
    sourceOptions.forEach((option) => {
      option.hidden = true;
    });
    select.replaceChildren(
      ...sourceOptions.map((option) => {
        const mirrored = document.createElement("option");
        mirrored.value = option.value;
        mirrored.textContent = option.textContent ?? "";
        mirrored.selected = option.selected;
        mirrored.disabled = option.disabled;
        return mirrored;
      }),
    );
  }

  private renderListboxOptions(): void {
    const listbox = this.listboxEl;
    const select = this.select;
    if (!listbox || !select) return;
    listbox.replaceChildren(
      ...[...select.options].map((option) => {
        const row = document.createElement("div");
        row.className = "option";
        row.setAttribute("part", "option");
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(option.selected));
        if (option.disabled) row.setAttribute("aria-disabled", "true");
        row.tabIndex = -1;
        row.dataset.value = option.value;
        const label = document.createElement("span");
        label.className = "option-label";
        label.textContent = option.textContent ?? "";
        label.title = option.textContent ?? "";
        row.append(label);
        row.addEventListener("click", () => this.pick(row));
        return row;
      }),
    );
    this.updateVisibility();
  }

  private visibleOptions(): HTMLElement[] {
    return [...(this.listboxEl?.querySelectorAll<HTMLElement>(".option") ?? [])].filter(
      (option) => !option.hidden && !option.hasAttribute("aria-disabled"),
    );
  }

  private updateVisibility(): void {
    const listbox = this.listboxEl;
    const empty = this.emptyEl;
    if (!listbox || !empty) return;

    const options = [...listbox.querySelectorAll<HTMLElement>(".option")];
    const query = this.searchEnabled ? (this.searchEl?.value ?? "") : "";
    let visible = 0;
    options.forEach((option) => {
      const label = option.querySelector(".option-label")?.textContent ?? "";
      const matches = !this.searchEnabled || matchesQuery(label, query);
      option.hidden = !matches;
      if (matches) visible += 1;
    });

    const message =
      this.statusMessage ||
      (options.length === 0 ? "No options available" : query.trim() && visible === 0 ? "No matches" : "");
    empty.textContent = message;
    empty.hidden = message === "";
  }

  private updateTriggerValue(): void {
    this.syncFormValue();
    const value = this.valueEl;
    if (value) value.textContent = this.selectedLabel();
  }

  // select.selectedOptions is a live collection some engines (happy-dom,
  // notably, in this project's own test environment) don't reliably keep in
  // sync with direct option.selected mutation; filtering options by their own
  // .selected getter is the same result and doesn't depend on that collection.
  private selectedNativeOptions(): HTMLOptionElement[] {
    return [...(this.select?.options ?? [])].filter((option) => option.selected);
  }

  private selectedLabel(): string {
    if (!this.select) return "";
    const labels = this.selectedNativeOptions().map((option) => option.textContent ?? "");
    if (this.multiple) return labels.length ? labels.join(", ") : "Select values";
    return labels[0] ?? "";
  }

  private refreshOptionSelectedStates(): void {
    const listbox = this.listboxEl;
    if (!this.select || !listbox) return;
    const options = this.select.options;
    listbox.querySelectorAll<HTMLElement>(".option").forEach((row, index) => {
      row.setAttribute("aria-selected", String(options[index]?.selected ?? false));
    });
  }

  private focusSelectedOrFirstOption(): void {
    const options = this.visibleOptions();
    const selected = options.find((option) => option.getAttribute("aria-selected") === "true");
    (selected ?? options[0] ?? this.menuEl)?.focus();
  }

  private pick(row: HTMLElement): void {
    const select = this.select;
    if (!select || select.disabled || !this.listboxEl) return;
    const index = [...this.listboxEl.children].indexOf(row);
    const option = select.options[index];
    if (!option || option.disabled) return;
    if (this.multiple) {
      if (option.selected && this.selectedNativeOptions().length === 1) return;
      option.selected = !option.selected;
    } else {
      select.selectedIndex = index;
    }
    this.updateTriggerValue();
    this.refreshOptionSelectedStates();
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    if (!this.multiple) {
      this.close();
      this.triggerEl?.focus();
    }
  }

  private open(): void {
    const trigger = this.triggerEl;
    const menu = this.menuEl;
    if (!trigger || !menu || trigger.disabled) return;
    if (menu.classList.contains("open")) return;

    menu.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");

    menu.style.minWidth = trigger.getBoundingClientRect().width + "px";
    this.layer = new FloatingLayerController({
      anchor: trigger,
      layer: menu,
      onDismiss: () => this.close(),
      returnFocus: reason => { if (reason === "escape") trigger.focus(); },
    });
    this.layer.open();

    const search = this.searchEl;
    if (this.searchEnabled && search) {
      search.focus();
    } else {
      this.focusSelectedOrFirstOption();
    }
  }

  private close(): void {
    const menu = this.menuEl;
    const trigger = this.triggerEl;
    if (!menu || !menu.classList.contains("open")) return;

    this.layer?.destroy();
    this.layer = undefined;
    menu.classList.remove("open");
    trigger?.setAttribute("aria-expanded", "false");

    const search = this.searchEl;
    if (search && search.value) {
      search.value = "";
      this.updateVisibility();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "orc-select": OrcSelect;
  }
}
