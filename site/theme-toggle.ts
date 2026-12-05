import type { ResolvedTheme, ThemeController } from "../src/theme/controller";

/**
 * Binds the two-state Night/Day header button so every click toggles directly
 * between dark and light without cycling through a hidden third system state.
 */
export function bindThemeToggle(
  theme: ThemeController,
  toggle: HTMLButtonElement,
): () => void {
  let current: ResolvedTheme = "light";

  const unsubscribe = theme.subscribe((mode, resolved) => {
    current = resolved;
    const isDark = resolved === "dark";
    const label = isDark ? "Night" : "Day";
    const nextLabel = isDark ? "Day" : "Night";
    toggle.dataset.theme = resolved;
    const text = toggle.querySelector("span");
    if (text) text.textContent = label;
    const description =
      mode === "system"
        ? `${label} (system). Switch to ${nextLabel}`
        : `${label} theme. Switch to ${nextLabel}`;
    toggle.title = description;
    toggle.setAttribute("aria-label", description);
  });

  const onClick = () => {
    theme.setMode(current === "dark" ? "light" : "dark");
  };

  toggle.addEventListener("click", onClick);

  return () => {
    toggle.removeEventListener("click", onClick);
    unsubscribe();
  };
}
