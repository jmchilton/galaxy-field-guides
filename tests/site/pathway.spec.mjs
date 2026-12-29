/** Pathways in the fixture build. Run this file with SHOW_DRAFTS=0 to check the release build. */
import { expect, test } from '@playwright/test';
import { SITE, sitePath } from '../../src/site.config.mjs';

test.skip(Boolean(process.env.SITE_DIR), 'needs fixture pathways');

const preview = (process.env.SHOW_DRAFTS ?? '1') === '1';
const pathway = 'pathways/an-idea/';
const orbit = 'orbit/gtn/introduction/galaxy-intro-short/';
const gtn =
  'https://training.galaxyproject.org/training-material/topics/introduction/tutorials/galaxy-intro-short/tutorial.html';

test('a pathway keeps the authored order of GTN, field guide and external stops', async ({ page }) => {
  await page.goto(pathway);
  const stops = page.getByRole('listitem');
  const stopLinks = page.locator('main ol > li > a:first-child');
  const titles = ['A short introduction to Galaxy', 'Sample guide: sort a table of fruit', 'Galaxy Help'];
  await expect(stopLinks).toHaveText(titles);
  await expect(stops.filter({ hasText: titles[0] })).toContainText('Galaxy Training Network');
  await expect(stops.filter({ hasText: titles[1] })).toContainText('on this site');
  await expect(stops.filter({ hasText: titles[2] })).toContainText('Another site');
  await expect(stopLinks.nth(0)).toHaveAttribute('href', gtn);
  await expect(stopLinks.nth(1)).toHaveAttribute('href', sitePath('/guides/sample-guide/'));
  await expect(stopLinks.nth(2)).toHaveAttribute('href', 'https://help.galaxyproject.org/');
  await expect(page.locator('main ol')).toHaveCSS('list-style-type', 'decimal');

  await page.goto('pathways/fruit-basics/');
  await expect(page.getByRole('link', { name: 'A short introduction to Galaxy' })).toHaveAttribute('href', gtn);
  await expect(page.getByRole('link', { name: /Try with Orbit/ })).toHaveCount(0);
});

test('draft discovery follows the build setting and direct routes stay out of search', async ({ page, request }) => {
  for (const address of ['./', 'pathways/']) {
    await page.goto(address);
    const draft = page.locator('main li').filter({ hasText: 'An idea for a pathway' });
    if (preview) await expect(draft.getByText('Draft', { exact: true })).toBeVisible();
    else await expect(draft).toHaveCount(0);
  }
  await expect(page.getByRole('link', { name: 'From one fruit to many' })).toBeVisible();

  expect((await page.goto(pathway)).status()).toBe(200);
  await expect(page.getByText('Pathway · Draft')).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('link', { name: /Try with Orbit/ })).toHaveCount(preview ? 1 : 0);

  expect((await page.goto(orbit)).status()).toBe(200);
  await expect(page.getByText('With an AI agent · Draft')).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('link', { name: 'Return to An idea for a pathway' })).toHaveCount(preview ? 1 : 0);

  for (const address of ['sitemap-0.xml', 'catalog.json', 'feed.atom', 'feed.rss', 'feed.json', 'llms.txt']) {
    const response = await request.get(address);
    expect(response.ok(), address).toBe(true);
    const body = await response.text();
    expect(body, address).not.toContain(`${SITE.url}/${pathway}`);
    expect(body, address).not.toContain(`${SITE.url}/${orbit}`);
  }
});

test('keyboard navigation reaches the stops in order and opens the local route', async ({ page }) => {
  test.skip(!preview, 'the Orbit link is available in the draft preview');
  await page.goto(pathway);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  for (const name of [
    'A short introduction to Galaxy',
    /Try with Orbit/,
    'Sample guide: sort a table of fruit',
    'Galaxy Help',
  ]) {
    await page.keyboard.press('Tab');
    const link = page.getByRole('main').getByRole('link', { name, exact: typeof name === 'string' });
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS('outline-style', 'solid');
  }

  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(sitePath('/guides/sample-guide/'));
  await page.goto(pathway);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const orbitLink = page.getByRole('link', { name: /Try with Orbit/ });
  await expect(orbitLink).toBeFocused();
  await expect(orbitLink).toHaveAttribute('href', sitePath(`/${orbit}`));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(sitePath(`/${orbit}`));
  await expect(page.getByRole('heading', { name: 'Explore a Galaxy history with Orbit' })).toBeVisible();
  await expect(page.getByText('Tell me what is in the history.', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Original GTN tutorial/ })).toHaveAttribute('href', gtn);
  await expect(page.getByRole('link', { name: 'Set up Orbit' })).toHaveAttribute('href', sitePath('/orbit/'));
  await page.getByRole('link', { name: 'Return to An idea for a pathway' }).click();
  await expect(page).toHaveURL(sitePath(`/${pathway}`));
});
