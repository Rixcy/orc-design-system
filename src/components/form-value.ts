// Earlier WebKit needs one light-DOM field per value for FormData.
export class FormValue {
  private readonly internals: ElementInternals | undefined;
  private fields: HTMLInputElement[] = [];
  private form: HTMLFormElement | null = null;

  constructor(private host: HTMLElement, private reset: () => void) {
    this.internals = host.attachInternals?.();
  }

  sync(values: string[]): void {
    const name = this.host.getAttribute("name") ?? "";
    if (!name || this.host.hasAttribute("disabled")) values = [];
    if (this.internals?.setFormValue) {
      if (values.length < 2) {
        this.internals.setFormValue(values[0] ?? null);
      } else {
        const data = new FormData();
        for (const value of values) data.append(name, value);
        this.internals.setFormValue(data);
      }
      return;
    }

    if (!this.host.isConnected) return;
    const form = this.host.closest("form");
    if (form !== this.form) {
      this.disconnect();
      this.form = form;
      form?.addEventListener("reset", this.onReset);
    }
    for (const field of this.fields.splice(values.length)) field.remove();
    values.forEach((value, index) => {
      const field = this.fields[index] ??= document.createElement("input");
      field.type = "hidden";
      field.name = name;
      field.value = value;
      if (field.parentElement !== this.host) this.host.append(field);
    });
  }

  private readonly onReset = (event: Event): void => {
    queueMicrotask(() => {
      if (!event.defaultPrevented && this.form === event.target) this.reset();
    });
  };

  disconnect(): void {
    this.form?.removeEventListener("reset", this.onReset);
    this.form = null;
  }
}
