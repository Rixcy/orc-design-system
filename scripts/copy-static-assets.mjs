import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { buildDtcgTokens, buildTokens, readFoundations, readPalettes } from './sync-theme.mjs';

const root = resolve(import.meta.dirname, '..');
const copies = [
  ['src/styles/tokens.css', 'dist/tokens.css'],
  ['src/styles/components.css', 'dist/components.css'],
  ['src/styles/fonts.css', 'dist/fonts.css'],
  ['src/styles/prose.css', 'dist/prose.css'],
  ['src/styles/scrollbar.css', 'dist/scrollbar.css'],
  ['src/styles/typography.css', 'dist/typography.css'],
  ['src/theme/preflight.js', 'dist/preflight.js'],
  ['src/assets/orc-logo.svg', 'dist/assets/orc-logo.svg'],
  ['src/assets/orc-icon.svg', 'dist/assets/orc-icon.svg'],
  ['src/assets/ASSETS.md', 'dist/assets/ASSETS.md'],
  ['src/assets/fonts/inter-latin-wght-normal.woff2', 'dist/fonts/inter-latin-wght-normal.woff2'],
  ['src/assets/fonts/jetbrains-mono-latin-wght-normal.woff2', 'dist/fonts/jetbrains-mono-latin-wght-normal.woff2'],
  ['src/assets/fonts/LICENSE.txt', 'dist/fonts/LICENSE.txt'],
  ['src/assets/fonts/PROVENANCE.md', 'dist/fonts/PROVENANCE.md'],
];

const preflightSource = await readFile(resolve(root, 'src/theme/preflight.js'), 'utf8');
if (/^\s*(?:import|export)\s/mu.test(preflightSource)) {
  throw new Error('src/theme/preflight.js must remain a classic script without ESM syntax.');
}

for (const [sourcePath, outputPath] of copies) {
  const source = resolve(root, sourcePath);
  const output = resolve(root, outputPath);
  await mkdir(dirname(output), { recursive: true });
  await copyFile(source, output);
}

// tokens.json and tokens.dtcg.json are generated, not copied: consumers get the
// legacy palette payload, the W3C DTCG 2025.10 payload, and their type declarations.
const palettes = await readPalettes();
const foundations = await readFoundations();

const tokensOutput = resolve(root, 'dist/tokens.json');
await mkdir(dirname(tokensOutput), { recursive: true });
await writeFile(tokensOutput, `${JSON.stringify(buildTokens(palettes), null, 2)}\n`);

const dtcgTokensOutput = resolve(root, 'dist/tokens.dtcg.json');
await writeFile(dtcgTokensOutput, `${JSON.stringify(buildDtcgTokens(palettes, foundations), null, 2)}\n`);

await writeFile(
  resolve(root, 'dist/tokens.json.d.ts'),
  'import type { OrcTokens } from "./theme/tokens.js";\ndeclare const tokens: OrcTokens;\nexport default tokens;\n',
);
await writeFile(
  resolve(root, 'dist/tokens.dtcg.json.d.ts'),
  'import type { OrcDtcgTokens } from "./theme/tokens.js";\ndeclare const tokens: OrcDtcgTokens;\nexport default tokens;\n',
);

// vite-plugin-dts preserves source structure. Add the public controller alias
// while retaining dist/theme/controller.d.ts for root declaration re-exports.
await copyFile(resolve(root, 'dist/theme/controller.d.ts'), resolve(root, 'dist/controller.d.ts'));
const controllerMap = resolve(root, 'dist/theme/controller.d.ts.map');
try {
  await copyFile(controllerMap, resolve(root, 'dist/controller.d.ts.map'));
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}
