import { burstConfetti } from "./confetti";

const modePicker = `<orc-segmented value="orc" label="Mode">
  <button value="orc">/orc</button>
  <button value="orc-quick">/orc-quick</button>
</orc-segmented>`;

export const runMarkup = `<orc-stepper current="Plan"
  steps="Plan,Build,Review,QA,Ship">
</orc-stepper>
<orc-input label="Run name"
  placeholder="Release notes"></orc-input>
<orc-select label="Release channel">
  <option>Stable</option>
  <option>Preview</option>
</orc-select>
${modePicker}
<orc-textarea label="Task" label-hidden
  placeholder="Describe the change…">
  <span slot="footer">
    <orc-status-dot tone="green"
      aria-hidden="true"></orc-status-dot> Ready
  </span>
  <orc-button slot="footer" size="compact">
    Send
  </orc-button>
</orc-textarea>
<orc-switch label="Auto-merge when green"
  checked></orc-switch>
<orc-callout variant="orange" heading="Gate">
  Review the plan before the build starts.
</orc-callout>
<orc-button variant="ghost">Cancel</orc-button>
<orc-button>Start run</orc-button>`;

export const examples = {
  button: `<orc-button>Run checks</orc-button>
<orc-button variant="ghost">Cancel</orc-button>`,
  switch: '<orc-switch label="Notify on escalation" checked></orc-switch>',
  "copy-button": '<orc-copy-button value="npm install @orc-tools/orc-design-system" variant="ghost">Copy install command</orc-copy-button>',
  "icon-button": `<orc-icon-button label="Jump to setup" href="#setup">
  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
    <path stroke="currentColor" fill="none" stroke-width="2" d="M12 4v16m-7-7 7 7 7-7"/>
  </svg>
</orc-icon-button>`,
  "split-button": `<orc-split-button label="Examples">
  <orc-button>Run checks</orc-button>
  <a slot="menu" role="menuitem" href="#setup">View setup</a>
</orc-split-button>`,
  input: '<orc-input label="Run name" placeholder="Release notes"></orc-input>',
  textarea: '<orc-textarea label="Task" placeholder="Describe the change…"></orc-textarea>',
  select: `<orc-select label="Release channel">
  <option>Stable</option>
  <option>Preview</option>
  <option disabled>Nightly</option>
</orc-select>`,
  combobox: '<orc-combobox label="Find a branch" placeholder="Filter branches"></orc-combobox>',
  checkbox: `<orc-checkbox label="Send me updates"></orc-checkbox>
<orc-checkbox label="Auto-merge on green" checked></orc-checkbox>
<orc-checkbox label="Select all rows" indeterminate></orc-checkbox>
<orc-checkbox label="Requires admin" disabled></orc-checkbox>`,
  range: '<orc-range name="volume" label="Volume" min="0" max="100" step="5" value="65"></orc-range>',
  accordion: `<orc-accordion label="Notification settings" open>
  <form>
    <fieldset class="orc-radio-group">
      <legend>Play a sound</legend>
      <label><input type="radio" name="alerts" checked> When a run finishes</label>
      <label><input type="radio" name="alerts"> Only on errors</label>
    </fieldset>
    <orc-range label="Volume" name="volume" value="65"></orc-range>
  </form>
</orc-accordion>`,
  tooltip: `<orc-tooltip text="Keep this run at the top">
  <orc-icon-button label="Pin run" pressed="false">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M7 3h10l-1 8 3 3v1H5v-1l3-3zM12 15v7"/>
    </svg>
  </orc-icon-button>
</orc-tooltip>
<span>Focus the pin, then press <kbd class="orc-kbd">Esc</kbd></span>`,
  "toast-stack": `<orc-button>Archive run</orc-button>
<orc-toast-stack></orc-toast-stack>`,
  segmented: modePicker,
  "status-dot": '<orc-status-dot tone="green" pulse aria-hidden="true"></orc-status-dot> Build passing',
  chip: `<orc-chip variant="green" dot>done</orc-chip>
<orc-chip variant="orange" dot>gate</orc-chip>
<orc-chip variant="accent" dot>working</orc-chip>
<orc-chip variant="purple" dot>merged</orc-chip>
<orc-chip variant="red" dot>escalated</orc-chip>`,
  callout: '<orc-callout variant="orange" heading="Gate">Review the plan before the build starts.</orc-callout>',
  stepper: '<orc-stepper steps="Plan,Build,Review,QA,Ship" current="Review"></orc-stepper>',
  navbar: `<orc-navbar brand-label="Orc" home-href="#top">
  <a slot="nav" href="#setup">Setup</a>
  <orc-theme-toggle slot="actions"></orc-theme-toggle>
</orc-navbar>`,
  logomark: `<orc-logomark size="sm" product="design-system"></orc-logomark>
<orc-logomark size="lg"></orc-logomark>`,
  "theme-toggle": '<orc-theme-toggle></orc-theme-toggle>',
  tabs: `<orc-tabs selected="0">
  <div data-tab="Plan">Review the release notes.</div>
  <div data-tab="Build">Run the checks.</div>
</orc-tabs>`,
  menu: `<orc-menu label="Jump to">
  <span slot="trigger">Jump to</span>
  <a role="menuitem" href="#foundations">Foundations</a>
  <a role="menuitem" href="#setup">Setup</a>
</orc-menu>`,
  dialog: `<orc-button>Open dialog</orc-button>
<orc-dialog heading="Native under the hood">
  Press Escape or click the backdrop to close.
  <orc-button slot="footer" variant="ghost">Close</orc-button>
</orc-dialog>`,
};

export type Example = keyof typeof examples;

export const groups: Record<string, Example[]> = {
  Actions: ["button", "copy-button", "icon-button", "split-button"],
  Fields: ["input", "textarea", "select", "combobox", "checkbox", "switch", "segmented", "range"],
  Status: ["status-dot", "chip", "callout", "stepper", "toast-stack"],
  Structure: ["navbar", "logomark", "theme-toggle", "tabs", "menu", "accordion", "tooltip", "dialog"],
};

export function mountRun(stage: HTMLElement, onAnnounce?: (message: string) => void) {
  stage.innerHTML = runMarkup;
  const task = stage.querySelector("orc-textarea")!;
  const send = task.querySelector("orc-button")!;
  const [cancel, start] = stage.querySelectorAll(":scope > orc-button");
  const status = document.createElement("output");
  status.textContent = "Local demo only";
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.append(status, cancel, start);
  stage.append(actions);
  send.addEventListener("click", () => {
    burstConfetti(send);
    task.value = "";
    task.focus();
    status.textContent = "Sent locally";
  });
  cancel.addEventListener("click", () => {
    mountRun(stage, onAnnounce);
    stage.querySelector("orc-input")!.focus();
    onAnnounce?.("Demo reset");
  });
  start.addEventListener("click", () => {
    stage.querySelector("orc-stepper")!.setAttribute("current", "Build");
    status.textContent = "Demo started locally";
    burstConfetti(start);
  });
}

export function mountExample(container: HTMLElement, name: Example) {
  container.innerHTML = examples[name];
  if (name === "tooltip") {
    const pin = container.querySelector("orc-icon-button")!;
    pin.onclick = () => {
      pin.pressed = !pin.pressed;
      container.querySelector("orc-tooltip")!.text = pin.pressed
        ? "Remove from pinned runs" : "Keep this run at the top";
    };
    return;
  }
  if (name === "toast-stack") {
    const stack = container.querySelector("orc-toast-stack")!;
    container.querySelector("orc-button")!.onclick = () => {
      stack.show("Run archived", {
        description: "Release notes moved to the archive.",
        tone: "success",
        actions: [{ label: "Undo", onClick: () => stack.show("Run restored") }],
      });
    };
    return;
  }
  const dialog = container.querySelector("orc-dialog");
  if (dialog) {
    container.querySelector("orc-button")!.onclick = () => dialog.show();
    dialog.querySelector("orc-button")!.onclick = () => dialog.close();
  } else {
    const button = container.querySelector("orc-button");
    if (button) {
      const result = document.createElement("output");
      container.append(result);
      button.onclick = () => {
        result.textContent = "Checks passed";
        burstConfetti(button);
      };
      const cancel = container.querySelector<HTMLElement>('orc-button[variant="ghost"]');
      if (cancel) cancel.onclick = () => { result.textContent = "Cancelled"; };
    }
  }
  const branches = container.querySelector("orc-combobox");
  if (branches) {
    branches.options = [{
      id: "branches", label: "Branches",
      options: ["main", "release"].map(label => ({ id: label, label })),
    }];
    branches.addEventListener("activate", event => {
      branches.value = (event as CustomEvent).detail.label;
    });
  }
}
