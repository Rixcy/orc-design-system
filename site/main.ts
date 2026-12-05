import "../src/styles/tokens.css";
import "../src/styles/components.css";
import "../src/styles/typography.css";
import "../src/styles/scrollbar.css";
import "./site.css";

import { initWorkbench } from "./workbench";
import { defineOrcElements } from "../src/define";
import { createThemeController } from "../src/theme/controller";
import tokens from "../src/theme/orc-tokens.json";

defineOrcElements();
const theme = createThemeController({ document });
const toggle = document.querySelector<HTMLButtonElement>("#theme")!;
toggle.onclick = () => theme.cycle();
theme.subscribe((mode, resolved) => {
  const label = resolved === "dark" ? "Night" : "Day";
  toggle.dataset.theme = resolved;
  toggle.querySelector("span")!.textContent = label;
  const description =
    mode === "system"
      ? `${label} (system). ${resolved === "light" ? "Lock to Day" : "Switch to Day"}`
      : mode === "light"
        ? "Day theme. Switch to Night"
        : "Night theme. Switch to system";
  toggle.title = description;
  toggle.setAttribute("aria-label", description);
});

initWorkbench();
document.querySelector("#copy-install")!.setAttribute("value", document.querySelector("#install")!.textContent!);

for (const theme of ["day", "night"] as const) {
  const band = document.querySelector(`[data-palette="${theme}"]`)!;
  for (const [name, value] of Object.entries(tokens[theme])) {
    const stripe = document.createElement("div");
    stripe.style.setProperty("--swatch", value);
    stripe.innerHTML = `<span>${name}</span><code>${value}</code>`;
    band.append(stripe);
  }
}

// Type specimen: annotate each role with its live spec, read from the
// --orc-type-* custom properties so the sheet renders straight from
// typography.css and can't drift. getComputedStyle resolves the font
// shorthand to "<weight> <size>/<line-height> <family stack>".
const rootStyle = getComputedStyle(document.documentElement);
for (const row of document.querySelectorAll<HTMLElement>(
  ".type-row[data-role]",
)) {
  const role = row.dataset.role;
  const spec = row.querySelector(".type-spec");
  if (!role || !spec) continue;
  const shorthand = rootStyle.getPropertyValue(`--orc-type-${role}`).trim();
  const parts = shorthand.match(/^(\d+)\s+([\d.]+px)\/([\d.]+)\s+(.+)$/);
  if (!parts) continue;
  const [, weight, size, lineHeight, familyStack] = parts;
  const family = /mono/i.test(familyStack) ? "JetBrains Mono" : "Inter";
  spec.textContent = `${weight} · ${size}/${lineHeight} · ${family}`;
}
