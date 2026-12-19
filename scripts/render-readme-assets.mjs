// Renders repository README artwork and real workbench screenshots into .github/:
// - .github/banner.png (1280x320)
// - .github/readme-tokens.png (1200x640, live Foundations Day & Night palette)
// - .github/readme-components.png (1200x640, live Web Components in dark & light themes)
//
// Colors come from dist/tokens.json (built from src/theme/orc-tokens.json), the
// icon is src/assets/orc-icon.png, and fonts are the vendored Inter and JetBrains
// Mono woff2 files — no network requests, no AI-invented UI. Run via:
//   bun run readme-assets
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { spawn } from 'node:child_process';

import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '..');
const outDir = resolve(root, '.github');
const BANNER_WIDTH = 1280;
const BANNER_HEIGHT = 320;
const CARD_WIDTH = 1200;
const CARD_HEIGHT = 640;
const SITE_PORT = 47613;
const SITE_URL = `http://127.0.0.1:${SITE_PORT}/`;

const tokens = JSON.parse(await readFile(resolve(root, 'dist/tokens.json'), 'utf8'));
const { night, derived } = tokens;
const mutedStrong = derived.night['muted-strong'];

const iconData = await readFile(resolve(root, 'src/assets/orc-icon.png'), 'base64');

const fontFace = async (family, file) => {
  const data = await readFile(resolve(root, 'src/assets/fonts', file), 'base64');
  return `@font-face{font-family:"${family}";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2");}`;
};

const sharedFonts = `${await fontFace('Inter', 'inter-latin-wght-normal.woff2')}
${await fontFace('JetBrains Mono', 'jetbrains-mono-latin-wght-normal.woff2')}`;

const hueStrip = ['accent', 'green', 'yellow', 'orange', 'red', 'purple', 'cyan']
  .map((role) => `<i style="background:${night[role]}"></i>`)
  .join('');

const bannerHtml = `<!doctype html>
<meta charset="utf-8">
<style>
  ${sharedFonts}
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{
    width:${BANNER_WIDTH}px;height:${BANNER_HEIGHT}px;overflow:hidden;
    background:transparent;
    font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased;
  }
  .banner{
    position:relative;width:100%;height:100%;
    background:${night.panel};
    border:1px solid ${night.border};
    border-radius:16px;
    overflow:hidden;
    display:flex;align-items:center;gap:42px;
    padding:32px 68px 40px;
  }
  .mark{display:flex;align-items:center;gap:24px;flex:none}
  .mark img{width:128px;height:128px;display:block;border-radius:20px}
  .lockup{
    font-family:"JetBrains Mono",monospace;
    font-size:60px;font-weight:700;letter-spacing:-0.03em;
    color:${night.heading};line-height:1;
  }
  .lockup span{color:${night.green}}
  .divider{width:1px;height:104px;background:${night.border};flex:none}
  .copy{display:flex;flex-direction:column;gap:12px;min-width:0}
  h1{
    font-size:48px;font-weight:700;letter-spacing:-0.025em;
    line-height:1.06;color:${night.heading};
  }
  p{
    font-size:22px;line-height:1.35;color:${night.text};
  }
  p code{
    font-family:"JetBrains Mono",monospace;font-size:20px;
    color:${night.accent};
  }
  .strip{
    position:absolute;left:0;right:0;bottom:0;
    height:8px;display:flex;
  }
  .strip i{flex:1;display:block}
</style>
<div class="banner">
  <div class="mark">
    <img src="data:image/png;base64,${iconData}" alt="">
    <div class="lockup"><span>/</span>orc</div>
  </div>
  <div class="divider"></div>
  <div class="copy">
    <h1>ORC DESIGN SYSTEM</h1>
    <p>Framework-neutral foundations &amp; Web Components &middot; <code>ds.orc.tools</code></p>
  </div>
  <div class="strip">${hueStrip}</div>
</div>
`;

function buildCardHtml(title, meta, bodyHtml) {
  return `<!doctype html>
<meta charset="utf-8">
<style>
  ${sharedFonts}
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{
    width:${CARD_WIDTH}px;height:${CARD_HEIGHT}px;overflow:hidden;
    background:transparent;
    font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased;
  }
  .card{
    width:100%;height:100%;
    background:${night.bg};
    border:1px solid ${night.border};
    border-radius:14px;
    overflow:hidden;
    display:flex;flex-direction:column;
  }
  .bar{
    height:48px;flex:none;
    padding:0 20px;
    background:${night.panel};
    border-bottom:1px solid ${night.border};
    display:flex;align-items:center;justify-content:space-between;
  }
  .bar b{font-size:17px;font-weight:600;color:${night.heading};letter-spacing:-0.01em}
  .bar span{
    font-family:"JetBrains Mono",monospace;
    font-size:14px;font-weight:400;color:${mutedStrong};
  }
  .body{
    flex:1;min-height:0;
    padding:18px;
    display:flex;align-items:center;justify-content:center;
    background:${night.bg};
  }
  .body img.full{
    max-width:100%;max-height:100%;
    width:auto;height:auto;
    display:block;border-radius:6px;
  }
  .split{
    width:100%;height:100%;
    display:grid;grid-template-columns:1fr 1fr;gap:14px;
    align-items:center;
  }
  .split img{
    width:100%;height:auto;max-height:100%;
    object-fit:contain;display:block;
    border-radius:8px;
    border:1px solid ${night.border};
  }
</style>
<div class="card">
  <div class="bar"><b>${title}</b><span>${meta}</span></div>
  <div class="body">${bodyHtml}</div>
</div>
`;
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still starting.
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for local workbench at ${url}`);
}

const server = spawn(
  'bunx',
  ['vite', '--config', 'vite.site.config.ts', '--port', String(SITE_PORT), '--host', '127.0.0.1'],
  { cwd: root, stdio: 'ignore' },
);

let browser;
try {
  await waitForServer(SITE_URL);
  await mkdir(outDir, { recursive: true });

  browser = await chromium.launch();

  // 1. Capture live workbench screenshots (tokens + dark/light components) at 2x DPR
  const sitePage = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await sitePage.goto(SITE_URL, { waitUntil: 'networkidle' });
  await sitePage.evaluate(() => document.fonts.ready);
  await sitePage.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await sitePage.waitForTimeout(250);

  const foundations = sitePage.locator('#foundations');
  await foundations.scrollIntoViewIfNeeded();
  await sitePage.waitForTimeout(150);
  const fBox = await foundations.boundingBox();
  const h2Box = await sitePage.locator('#foundations h2').boundingBox();
  const dayPal = await sitePage.locator('#foundations .palette[data-palette="day"]').boundingBox();
  if (!fBox || !h2Box || !dayPal) {
    throw new Error('Could not locate #foundations palette on the local workbench.');
  }
  const clipTop = Math.max(fBox.y, h2Box.y - 8);
  const tokensPng = await sitePage.screenshot({
    clip: {
      x: fBox.x,
      y: clipTop,
      width: fBox.width,
      height: dayPal.y + dayPal.height - clipTop + 12,
    },
  });

  await sitePage.evaluate(() => window.scrollTo(0, 0));
  await sitePage.waitForTimeout(150);
  const runStage = sitePage.locator('#run');
  const darkPng = await runStage.screenshot();

  await sitePage.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await sitePage.waitForTimeout(250);
  const lightPng = await runStage.screenshot();
  await sitePage.close();

  // 2. Render 1280x320 banner
  const bannerPage = await browser.newPage({ viewport: { width: BANNER_WIDTH, height: BANNER_HEIGHT }, deviceScaleFactor: 1 });
  await bannerPage.setContent(bannerHtml, { waitUntil: 'load' });
  await bannerPage.evaluate(() => document.fonts.ready);
  const bannerOut = resolve(outDir, 'banner.png');
  await mkdir(dirname(bannerOut), { recursive: true });
  await writeFile(bannerOut, await bannerPage.screenshot({ type: 'png', omitBackground: true }));
  await bannerPage.close();
  console.log(`wrote ${bannerOut} (${BANNER_WIDTH}x${BANNER_HEIGHT})`);

  // 3. Frame real captures into matching 1200x640 README cards
  const cardPage = await browser.newPage({ viewport: { width: CARD_WIDTH, height: CARD_HEIGHT }, deviceScaleFactor: 1 });

  const tokensHtml = buildCardHtml(
    'Day &amp; Night Tokens',
    '16 semantic roles',
    `<img class="full" src="data:image/png;base64,${tokensPng.toString('base64')}" alt="">`,
  );
  await cardPage.setContent(tokensHtml, { waitUntil: 'load' });
  await cardPage.evaluate(() => document.fonts.ready);
  const tokensOut = resolve(outDir, 'readme-tokens.png');
  await writeFile(tokensOut, await cardPage.screenshot({ type: 'png', omitBackground: true }));
  console.log(`wrote ${tokensOut} (${CARD_WIDTH}x${CARD_HEIGHT})`);

  const componentsHtml = buildCardHtml(
    'Web Components',
    'dark / light',
    `<div class="split">
      <img src="data:image/png;base64,${darkPng.toString('base64')}" alt="">
      <img src="data:image/png;base64,${lightPng.toString('base64')}" alt="">
    </div>`,
  );
  await cardPage.setContent(componentsHtml, { waitUntil: 'load' });
  await cardPage.evaluate(() => document.fonts.ready);
  const componentsOut = resolve(outDir, 'readme-components.png');
  await writeFile(componentsOut, await cardPage.screenshot({ type: 'png', omitBackground: true }));
  console.log(`wrote ${componentsOut} (${CARD_WIDTH}x${CARD_HEIGHT})`);

  await cardPage.close();
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((r) => {
    const timer = setTimeout(r, 2000);
    server.once('exit', () => {
      clearTimeout(timer);
      r();
    });
  });
}
