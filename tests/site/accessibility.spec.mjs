/**
 * axe on every page in light, dark, mobile and print, plus checks that axe can't do. Runs on SITE_DIR too.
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
  // As wide as the text on A4 paper
  print: { media: 'print', viewport: { width: 688, height: 1000 } },
};

/**
 * Text that a reader can't see in full. axe doesn't notice either of these: text that ends outside its box, and on paper
 * light text on a dark box, because browsers don't print the box.
 */
function hiddenText(onPaper) {
  const brush = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
  const contrastWithPaper = (color) => {
    brush.fillStyle = '#fff';
    brush.fillRect(0, 0, 1, 1);
    brush.fillStyle = color;
    brush.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...brush.getImageData(0, 0, 1, 1).data].map((value) => {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
  };
  const found = [];
  const main = document.querySelector('main');
  const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const { data, parentElement: parent } = texts.currentNode;
    // On the screen, a wide table scrolls and says so
    if (!data.trim() || !parent.checkVisibility() || parent.closest('.sr-only')) continue;
    if (!onPaper && !parent.closest('pre')) continue;
    // Word by word, because a space at the end of a row may hang over the edge
    let right = 0;
    for (const { 0: word, index } of data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(texts.currentNode, index);
      range.setEnd(texts.currentNode, index + word.length);
      for (const box of range.getClientRects()) right = Math.max(right, box.right);
    }
    const name = `"${data.trim().slice(0, 50)}"`;
    for (let box = parent; box !== main.parentElement; box = box.parentElement) {
      if (
        ['inline', 'contents'].includes(getComputedStyle(box).display) ||
        right <= box.getBoundingClientRect().right + 1
      )
        continue;
      found.push(`${name} is wider than its ${box.tagName.toLowerCase()}`);
      break;
    }
    const contrast = contrastWithPaper(getComputedStyle(parent).color);
    if (onPaper && contrast < 4.5) found.push(`${name} is too pale on paper (${contrast.toFixed(1)}:1)`);
  }
  return found;
}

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
        expect.soft(await page.evaluate(hiddenText, media === 'print'), `${address} (${mode})`).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect.soft(overflow, `${address} (${mode}) scrolls sideways`).toBeLessThanOrEqual(0);
      }
      console.log(`Tested in ${mode}: ${addresses.join(' ')}`);
    });
  });
}
