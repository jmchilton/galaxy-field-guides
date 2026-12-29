/** Uses the fixture copy prepared by tests/prepare-gtn-orbit-site.mjs. */
import { expect, test } from '@playwright/test';
import { sitePath } from '../../src/site.config.mjs';

test.skip(process.env.GTN_ORBIT_TEST_FIXTURES !== '1', 'needs a fixture copy with a broken companion and saved runs');

test('a bad draft companion leaves the original tutorial accessible and a valid one shows the current check', async ({
  page,
}) => {
  await page.goto('pathways/an-idea/');
  const missing = page.locator('main li').filter({ hasText: 'A short introduction to Galaxy' });
  await expect(missing.getByText('Orbit draft unavailable')).toBeVisible();
  await expect(missing.getByRole('link')).toHaveAttribute(
    'href',
    'https://training.galaxyproject.org/training-material/topics/introduction/tutorials/galaxy-intro-short/tutorial.html'
  );
  const route = '/orbit/gtn/introduction/fine_tuning_protTrans/';
  const valid = page.getByRole('link', { name: /Try with Orbit/ });
  await expect(valid).toHaveAttribute('href', sitePath(route));
  await valid.click();
  await expect(page).toHaveURL(sitePath(route));
  await expect(page.getByRole('link', { name: /Original GTN tutorial/ })).toHaveAttribute(
    'href',
    'https://training.galaxyproject.org/training-material/topics/introduction/tutorials/fine_tuning_protTrans/tutorial.html'
  );
  await page.getByText('How this page was checked').click();
  await expect(page.getByText('Complete run on this version.')).toBeVisible();
  await expect(page.getByText('1 of 1 Galaxy checks passed.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Read the conversation' })).toHaveAttribute(
    'href',
    /\/2026-12-02-complete\/transcript\.md$/
  );
  const absent = await page.goto('orbit/gtn/introduction/galaxy-intro-short/');
  expect(absent.status()).toBe(404);
});
