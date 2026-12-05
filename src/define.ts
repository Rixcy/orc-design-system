import { OrcAccordion } from "./components/orc-accordion";
import { OrcButton } from "./components/orc-button";
import { OrcCallout } from "./components/orc-callout";
import { OrcCheckbox } from "./components/orc-checkbox";
import { OrcChip } from "./components/orc-chip";
import { OrcCombobox } from "./components/orc-combobox";
import { OrcCopyButton } from "./components/orc-copy-button";
import { OrcDialog } from "./components/orc-dialog";
import { OrcIconButton } from "./components/orc-icon-button";
import { OrcInput } from "./components/orc-input";
import { OrcLogomark } from "./components/orc-logomark";
import { OrcMenu } from "./components/orc-menu";
import { OrcNavbar } from "./components/orc-navbar";
import { OrcRange } from "./components/orc-range";
import { OrcSegmented } from "./components/orc-segmented";
import { OrcSelect } from "./components/orc-select";
import { OrcSplitButton } from "./components/orc-split-button";
import { OrcStatusDot } from "./components/orc-status-dot";
import { OrcStepper } from "./components/orc-stepper";
import { OrcSwitch } from "./components/orc-switch";
import { OrcTabs } from "./components/orc-tabs";
import { OrcTextarea } from "./components/orc-textarea";
import { OrcThemeToggle } from "./components/orc-theme-toggle";
import { OrcToastStack } from "./components/orc-toast-stack";
import { OrcTooltip } from "./components/orc-tooltip";

export {
  OrcAccordion,
  OrcButton,
  OrcCallout,
  OrcCheckbox,
  OrcChip,
  OrcCombobox,
  OrcCopyButton,
  OrcDialog,
  OrcIconButton,
  OrcInput,
  OrcLogomark,
  OrcMenu,
  OrcNavbar,
  OrcRange,
  OrcSegmented,
  OrcSelect,
  OrcSplitButton,
  OrcStatusDot,
  OrcStepper,
  OrcSwitch,
  OrcTabs,
  OrcTextarea,
  OrcThemeToggle,
  OrcToastStack,
  OrcTooltip,
};

const ELEMENTS: ReadonlyArray<[string, CustomElementConstructor]> = [
  ["orc-accordion", OrcAccordion],
  ["orc-button", OrcButton],
  ["orc-callout", OrcCallout],
  ["orc-checkbox", OrcCheckbox],
  ["orc-chip", OrcChip],
  ["orc-combobox", OrcCombobox],
  ["orc-copy-button", OrcCopyButton],
  ["orc-dialog", OrcDialog],
  ["orc-icon-button", OrcIconButton],
  ["orc-input", OrcInput],
  ["orc-logomark", OrcLogomark],
  ["orc-menu", OrcMenu],
  ["orc-navbar", OrcNavbar],
  ["orc-range", OrcRange],
  ["orc-segmented", OrcSegmented],
  ["orc-select", OrcSelect],
  ["orc-split-button", OrcSplitButton],
  ["orc-status-dot", OrcStatusDot],
  ["orc-stepper", OrcStepper],
  ["orc-switch", OrcSwitch],
  ["orc-tabs", OrcTabs],
  ["orc-textarea", OrcTextarea],
  ["orc-theme-toggle", OrcThemeToggle],
  ["orc-toast-stack", OrcToastStack],
  ["orc-tooltip", OrcTooltip],
];

export function defineOrcElements(
  registry: CustomElementRegistry = customElements,
): void {
  for (const [tag, ctor] of ELEMENTS) {
    if (!registry.get(tag)) registry.define(tag, ctor);
  }
}
