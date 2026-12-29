/** A guide's page for Orbit. Uses the sample guide in tests/fixtures. */
import { expect, test } from '@playwright/test';

test.skip(Boolean(process.env.SITE_DIR), 'needs the sample guide');
const PAGE = 'guides/sample-guide/orbit/';

test('the front page, the card and the guide lead to the page for Orbit', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('article').filter({ hasText: 'Also with Orbit' })).toHaveCount(1);
  await page.getByRole('link', { name: 'Do a guide with Orbit' }).click();
  await expect(page).toHaveURL(/\/orbit\/$/);
  await expect(page.locator('main li').filter({ hasText: '1.5 million tokens' })).toHaveCount(1);

  await page.goto('guides/sample-guide/');
  await page.getByRole('link', { name: 'Do this analysis with Orbit' }).click();
  await expect(page).toHaveURL(new RegExp(PAGE));
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');

  await page.goto('guides/draft-guide/');
  await expect(page.getByRole('link', { name: /Orbit/ })).toHaveCount(0);
});

test('a reader copies the very message that was tested', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(PAGE);
  await expect(page.getByText('Say to Orbit')).toHaveCount(2);
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  const buttons = page.getByRole('button', { name: 'Copy' });
  await expect(buttons).toHaveCount(2);
  await buttons.first().click();
  await expect(page.getByText('Copied')).toBeVisible();
  expect(await copied()).toBe("Look at these fruits. Don't change anything.\n\n```\nfruit\tcolor\napple\tred\n```");
  await buttons.last().click();
  await expect.poll(copied).toBe('Count the fruits.');
});

test('the page says what a run showed, and that the messages have changed since', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.getByText('This is a draft and an experiment.')).toBeVisible();
  const before = page.getByRole('region', { name: 'Before you start' });
  await expect(before).toContainText('Upload a small table');
  await expect(before).not.toContainText('Sort a table by a number');
  await before.getByText('How this page was checked').click();
  await expect(before).toContainText(
    'On 3 December 2026, a script sent an earlier version of these messages to Orbit 0.9.1 with the model model-x, on our own server with Galaxy 26.2.0.'
  );
  await expect(before).toContainText("in 1 of 1 checks, and Orbit's answers passed 1 of 2.");
});

test('a message is as wide as the text around it, on a phone too', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(PAGE);
  const width = (locator) => locator.evaluate((element) => element.getBoundingClientRect().width);
  const label = page.locator('.fg-say').first();
  const text = await label.evaluate((element) => element.parentElement.getBoundingClientRect().width);
  expect(await width(label.locator('xpath=following-sibling::pre[1]'))).toBeCloseTo(text, 0);
});
