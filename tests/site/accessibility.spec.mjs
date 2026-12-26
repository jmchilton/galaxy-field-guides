/** axe on every kind of page in light, dark, mobile and print, plus the checks axe can't do. Runs on SITE_DIR too. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = async (request) => {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  const published = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((match) => match[1]);
  const guides = await (await request.get('/guides/')).text();
  const listed = [...guides.matchAll(/href="(\/guides\/[^"/]+\/)"/g)].map((match) => match[1]);
  return [...new Set([...published, ...listed])];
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
      expect(addresses.length).toBeGreaterThan(3);
      for (const address of addresses) {
        await page.goto(address);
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
    });
  });
}
