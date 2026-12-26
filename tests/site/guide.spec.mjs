/** What a reader does on a guide page. Uses the sample guide in tests/fixtures. */
import { expect, test } from '@playwright/test';

test.skip(Boolean(process.env.SITE_DIR), 'needs the sample guide');
const GUIDE = '/guides/sample-guide/';
const tick = (page, id) => page.locator(`input[data-step="${id}"]`);

test('the page says who approved it, and shows what the evidence supports', async ({ page }) => {
  await page.goto(GUIDE);
  const about = page.getByRole('region', { name: 'About this guide' });
  await expect(about).toContainText('Fixture Person approved this version and is responsible for it.');
  await expect(about).toContainText('pass with departures. The steps have changed since');
  await expect(about).toContainText('Version 1.0. Written by AI agents, approved by Fixture Person.');
  await expect(page.getByRole('region', { name: 'Before you start' })).toContainText(
    'An agent finished this guide here'
  );

  await page.goto('/guides/draft-guide/');
  await expect(page.getByRole('region', { name: 'About this guide' })).not.toContainText('approved by');
});

test('ticks are kept on the device and can be cleared', async ({ page }) => {
  await page.goto(GUIDE);
  const progress = page.getByRole('region', { name: 'Your progress' });
  await expect(progress).toContainText('0 of 4 steps done');
  await tick(page, 's1.1').check();
  await expect(progress).toContainText('1 of 4 steps done');
  await expect(progress.getByRole('link')).toHaveText('Next: step 1.2');
  await page.reload();
  await expect(tick(page, 's1.1')).toBeChecked();
  await progress.getByRole('button', { name: 'Clear all ticks' }).click();
  await page.reload();
  await expect(tick(page, 's1.1')).not.toBeChecked();
});

test('the page keeps space for pictures, so nothing moves while they load', async ({ page }) => {
  // Never answered. A picture that failed would show its alt text, which has a height of its own
  await page.route(/_astro\/.*\.(webp|png|svg)$/, () => {});
  await page.goto(GUIDE, { waitUntil: 'domcontentloaded' });
  const picture = await page.locator('.fg-figure img').boundingBox();
  expect(picture.height).toBeGreaterThan(100);
});

test('the page works with the keyboard alone', async ({ page }) => {
  await page.goto(GUIDE);
  await expect(page.getByRole('progressbar')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();

  // Everything that takes focus must show it
  const seen = new Set();
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(element);
      const visible = (outlineStyle !== 'none' && outlineWidth !== '0px') || boxShadow !== 'none';
      return { name: element.dataset.step ?? element.textContent.trim().slice(0, 40), visible };
    });
    if (!focused) break;
    expect(focused.visible, `focus is visible on "${focused.name}"`).toBe(true);
    seen.add(focused.name);
  }
  for (const step of ['s1.1', 's1.2', 's2.1', 's2.2']) expect(seen).toContain(step);

  await tick(page, 's2.1').focus();
  await page.keyboard.press('Space');
  await expect(tick(page, 's2.1')).toBeChecked();
  const solution = page.locator('summary', { hasText: 'Solution' });
  await solution.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('It compares the first character')).toBeVisible();
});

test('the theme switch works and is remembered', async ({ page }) => {
  await page.goto(GUIDE);
  const button = page.getByRole('button', { name: 'Dark theme' });
  await button.click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
});

test('steps, boxes, pictures and the embedded FAQ render', async ({ page }) => {
  await page.goto(GUIDE);
  await expect(page.locator('#s2\\.1 .fg-step__body')).toContainText('Open the tool Sort');
  await expect(page.locator('#s1\\.2 .fg-box--expected')).toContainText('One green dataset');
  await expect(page.locator('#s1\\.2 figure figcaption')).toHaveText('The history after the upload');
  await expect(page.locator('details', { hasText: 'Finding the upload button' })).toContainText('Fixture Person');
  await page.locator('#s1\\.2').hover();
  const report = page.locator('#s1\\.2').getByRole('link', { name: "Didn't work? Report step 1.2" });
  expect(decodeURIComponent((await report.getAttribute('href')).replaceAll('+', ' '))).toContain('#s1.2');
});

test('without JavaScript the guide still reads and ticks', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto(GUIDE);
  await tick(page, 's1.1').check();
  await expect(page.locator('#s2\\.2')).toContainText('Mango is on the first line');
});

test('printing opens the solutions and hides the controls', async ({ page }) => {
  await page.goto(GUIDE);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByText('It compares the first character')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  await expect(page.locator('.fg-report').first()).toBeHidden();
});

test('a draft says so, is kept out of search engines and shows missing pictures', async ({ page }) => {
  await page.goto('/guides/draft-guide/');
  await expect(page.getByText('This is a draft.')).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByText('Picture to come: The disk icon')).toBeVisible();
});
