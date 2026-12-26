/**
 * axe on every page in light, dark, mobile and print, plus the checks axe can't do. Runs on SITE_DIR too.
 * Every guide counts, also drafts, which no list on the site shows. GUIDE=<slug> tests only that one.
 */
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const content = process.env.SITE_DIR ? 'content/guides' : 'tests/fixtures/content/guides';
const everyGuide = fs
  .readdirSync(content, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => `/guides/${name}/`);

const pages = async (request) => {
  if (process.env.GUIDE) return [`/guides/${process.env.GUIDE}/`];
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  const published = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((match) => match[1]);
  const guides = await (await request.get('/guides/')).text();
  const listed = [...guides.matchAll(/href="(\/guides\/[^"/]+\/)"/g)].map((match) => match[1]);
  return [...new Set([...published, ...listed, ...everyGuide])];
};

const MODES = {
  light: {},
  dark: { colorScheme: 'dark' },
  mobile: { viewport: { width: 390, height: 844 } },
  print: { media: 'print' },
};

for (const [mode, { media, ...options }] of Object.entries(MODES)) {
  test.describe(mode, () => {
    test.use(options);
    test('every page passes axe', async ({ page, request }) => {
      test.setTimeout(120_000);
      const addresses = await pages(request);
      for (const address of addresses) {
        const answer = await page.goto(address);
        // The page for a wrong address passes axe too
        expect(answer.status(), address).toBe(200);
        if (media) await page.emulateMedia({ media });
        // Text inside closed boxes counts too
        await page.evaluate(() => document.querySelectorAll('details').forEach((box) => (box.open = true)));
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(' | ')}`);
        expect.soft(found, `${address} (${mode})`).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (!media) expect.soft(overflow, `${address} (${mode}) scrolls sideways`).toBeLessThanOrEqual(0);
      }
      console.log(`Tested in ${mode}: ${addresses.join(' ')}`);
    });
  });
}
