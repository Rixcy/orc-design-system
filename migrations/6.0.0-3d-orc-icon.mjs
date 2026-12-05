export const description =
  "The flat Orc marks are gone: assets/orc-icon.svg and assets/orc-logo.svg become the 3D assets/orc-icon.png";

export function run({ files, read, edit, report }) {
  for (const file of files) {
    const before = read(file);
    const renamed = edit(file, (text) =>
      text.replaceAll("orc-design-system/assets/orc-icon.svg", "orc-design-system/assets/orc-icon.png"),
    );
    if (renamed)
      report(file, "now imports the 3D orc-icon.png — check any size or ?no-inline query still fits a PNG");
    if (before.includes("orc-design-system/assets/orc-logo.svg"))
      report(file, "orc-logo.svg no longer exists — use <orc-logomark> or assets/orc-icon.png beside your own wordmark");
    if (before.includes("M-52 -14 L-78 -34"))
      report(file, "draws the retired flat Orc emblem inline — replace it with <orc-logomark> or assets/orc-icon.png");
  }
}
