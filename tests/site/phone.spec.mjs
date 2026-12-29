/** A guide's page for a phone. Uses the sample guide in tests/fixtures. */
import { expect, test } from '@playwright/test';

test.skip(Boolean(process.env.SITE_DIR), 'needs the sample guide');
const PAGE = 'guides/sample-guide/phone/';

test('only a guide that has a page for a phone leads to it', async ({ page }) => {
  await page.goto('guides/sample-guide/');
  await page.getByRole('link', { name: 'Follow this guide on a phone' }).click();
  await expect(page).toHaveURL(new RegExp(PAGE));
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByText("This is a draft, and you can't follow it yet.")).toBeVisible();

  await page.goto('guides/draft-guide/');
  await expect(page.getByRole('link', { name: /on a phone/ })).toHaveCount(0);
});

test('the page has the words, the picture and the file for a phone', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#s1\\.1')).toContainText('In the bar at the bottom, tap Upload.');
  await expect(page.locator('#s1\\.2')).toContainText('Tap the box and choose fruit.tsv, then tap Start.');
  await expect(page.locator('article')).not.toContainText(/\bclick/i);
  const picture = page.getByRole('img', { name: /The history panel/ });
  await picture.scrollIntoViewIfNeeded();
  await expect(picture).toHaveAttribute('src', /\/guides\/sample-guide\/phone\/images\/s1\.2-history\.png$/);
  await expect.poll(() => picture.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  const file = await page.getByRole('link', { name: 'fruit.tsv' }).evaluate((link) => link.href);
  expect((await page.request.get(file)).ok()).toBe(true);
});

test('the page says what is harder, what is missing and what a run showed', async ({ page }) => {
  await page.goto(PAGE);
  const before = page.getByRole('region', { name: 'Before you start' });
  await expect(before).toContainText("Step 1.2: You can't drop a file with a finger");
  await expect(before).toContainText('Sort a table by a number. The table is too wide');
  await before.getByText('How this page was checked').click();
  await expect(before).toContainText(
    'On 3 December 2026, a script followed an earlier version of these steps on an emulated phone with a screen of 412 by 839 pixels, on our own server with Galaxy 27.0.dev0 and the proposed change example/galaxy#1.'
  );
  await expect(before).toContainText('in 1 of 1 checks');
});

test('nothing is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(PAGE);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
