import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";

const require = createRequire(import.meta.url);
const axe = require("axe-core") as { source: string };

const A11Y_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

interface AxeResult {
  violations: Array<{
    id: string;
    impact?: string;
    help: string;
    nodes: Array<{ target: string[]; failureSummary?: string }>;
  }>;
  incomplete: Array<{
    id: string;
    nodes: Array<{ target: string[] }>;
  }>;
}

let server: ViteDevServer;
let browser: Browser;
let baseUrl: string;

async function openSite(
  theme: "light" | "dark",
  viewport: { width: number; height: number },
): Promise<Page> {
  const page = await browser.newPage({ viewport });
  await page.addInitScript((mode) => {
    localStorage.setItem("orcTheme", mode);
  }, theme);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector('footer[aria-label="Accessibility status"]');
  await page.addScriptTag({ content: axe.source });
  return page;
}

async function runAxe(page: Page): Promise<AxeResult> {
  return page.evaluate(async (tags) => {
    const win = window as unknown as {
      axe: {
        run: (
          doc: Document,
          options: { runOnly: { type: string; values: string[] } },
        ) => Promise<AxeResult>;
      };
    };
    return win.axe.run(document, {
      runOnly: { type: "tag", values: tags },
    });
  }, A11Y_TAGS);
}

function formatViolations(violations: AxeResult["violations"]): string {
  return violations
    .map((v) => {
      const nodes = v.nodes
        .map((n) => `${JSON.stringify(n.target)} (${n.failureSummary ?? ""})`)
        .join("; ");
      return `[${v.impact ?? "unknown"}] ${v.id}: ${v.help} -> ${nodes}`;
    })
    .join("\n");
}

beforeAll(async () => {
  server = await createServer({
    configFile: "./vite.site.config.ts",
    server: { host: "127.0.0.1", port: 0, strictPort: false },
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === "string") {
    throw new Error("Expected Vite site server to bind an IPv4 port.");
  }
  baseUrl = `http://127.0.0.1:${address.port}/`;
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

describe("docs site accessibility", () => {
  it.each([
    { theme: "light" as const, label: "Day desktop", width: 1280, height: 900 },
    { theme: "dark" as const, label: "Night desktop", width: 1280, height: 900 },
    { theme: "light" as const, label: "Day mobile", width: 390, height: 844 },
    { theme: "dark" as const, label: "Night mobile", width: 390, height: 844 },
  ])("passes WCAG 2.2 AA and best-practice checks in $label", async ({ theme, width, height }) => {
    const page = await openSite(theme, { width, height });
    try {
      const results = await runAxe(page);
      expect(results.violations, formatViolations(results.violations)).toEqual([]);

      const prohibited = results.incomplete.filter((item) => item.id === "aria-prohibited-attr");
      expect(prohibited).toEqual([]);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(overflow).toBeLessThanOrEqual(width);

      const footer = page.locator('footer[aria-label="Accessibility status"]');
      await expect(footer.textContent()).resolves.toContain("WCAG 2.2 AA");
      await expect(
        footer.locator('a[href="https://storybook.orc.tools"]').textContent(),
      ).resolves.toContain("Accessibility checks in Storybook");
    } finally {
      await page.close();
    }
  });

  it.each(["light", "dark"] as const)(
    "keeps interactive dialog and menu examples accessible in %s theme",
    async (theme) => {
      const page = await openSite(theme, { width: 1280, height: 900 });
      try {
        await page.locator('aside [value="dialog"]').click();
        await page.locator("#example orc-button").first().click();
        const dialogResults = await runAxe(page);
        expect(dialogResults.violations, formatViolations(dialogResults.violations)).toEqual([]);

        await page.locator('#example orc-dialog orc-button[slot="footer"]').click();

        await page.locator('aside [value="menu"]').click();
        await page.locator("#example orc-menu").click();
        const menuResults = await runAxe(page);
        expect(menuResults.violations, formatViolations(menuResults.violations)).toEqual([]);
      } finally {
        await page.close();
      }
    },
  );
});
