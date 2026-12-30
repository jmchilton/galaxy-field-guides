/** Run against the real draft model-tuning pathway and its Orbit pages. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { SITE, sitePath } from '../../src/site.config.mjs';

test.skip(!process.env.SITE_DIR || process.env.MODEL_TUNING_SITE !== '1', 'needs the real model-tuning preview build');

const pathway = 'pathways/model-tuning/';
const orbit = 'orbit/gtn/statistics/machinelearning/';
const evo2 = 'guides/evo2-finetuning/';
const biologicalLessons = [
  ['DNA · Evo2', 'guides/brca1-evo2-scoring/'],
  ['Protein · ESM-2', 'guides/esm2-avgfp-scoring/'],
  ['Single cell · Geneformer', 'guides/geneformer-cell-type-baseline/'],
];
const tutorial =
  'https://training.galaxyproject.org/training-material/topics/statistics/tutorials/machinelearning/tutorial.html';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function expectAccessible(page) {
  await page.evaluate(() => document.querySelectorAll('details').forEach((box) => (box.open = true)));
  const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) }))).toEqual([]);
}

test('the model-tuning preview follows the biological branches and keeps the tested Orbit links', async ({
  page,
  request,
}) => {
  await page.goto('pathways/');
  const draft = page.locator('main li').filter({ has: page.locator(`a[href="${sitePath(`/${pathway}`)}"]`) });
  await expect(draft.getByText('Draft', { exact: true })).toBeVisible();
  await draft.getByRole('link').click();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');

  const stops = page.locator('main ol > li > a:first-child');
  await expect(stops).toHaveCount(5);
  await expect(stops.nth(0)).toHaveAttribute('href', tutorial);
  await expect(stops.nth(0)).toHaveText('Basics of machine learning');
  await expect(stops.nth(1)).toHaveAttribute('href', sitePath('/' + evo2));
  for (const [index, [section, lesson]] of biologicalLessons.entries()) {
    await expect(stops.nth(index + 2)).toHaveAttribute('href', sitePath('/' + lesson));
    const branch = page.locator('main section').filter({ has: page.getByRole('heading', { name: section }) });
    await expect(branch.locator(`a[href="${sitePath('/' + lesson)}"]`)).toBeVisible();
  }
  await expectAccessible(page);

  const orbitLink = page.getByRole('link', { name: /Try with Orbit/ });
  await expect(orbitLink).toHaveAttribute('href', sitePath(`/${orbit}`));
  await orbitLink.click();
  await expect(page).toHaveURL(sitePath(`/${orbit}`));
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('link', { name: 'Original GTN tutorial: Basics of machine learning' })).toHaveAttribute(
    'href',
    tutorial
  );
  await expect(page.getByText('Say to Orbit', { exact: true }).first()).toBeVisible();
  await expectAccessible(page);
  const status = page.locator('details').filter({ hasText: 'How this page was checked' });
  await expect(status).toContainText(
    /No valid saved run is available|Complete run on (this|an earlier) version|Partial run|Interrupted run|Historical run/
  );
  if (process.env.MODEL_TUNING_RUN_COMPLETE === '1') {
    await expect(status.getByText('Complete run on this version.')).toBeVisible();
    await expect(status.getByText(/\d+ of \d+ Galaxy checks passed/)).toBeVisible();
    await expect(status.getByRole('link', { name: 'Read the conversation' })).toBeVisible();
  }
  console.log(`GTN Orbit status in build: ${await status.innerText()}`);
  await page.getByRole('link', { name: 'Return to Tune and evaluate biological models in Galaxy' }).click();
  await expect(page).toHaveURL(sitePath(`/${pathway}`));

  await stops.nth(1).click();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByText('Galaxy version', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Do this analysis with Orbit' }).click();
  await expect(page).toHaveURL(sitePath(`/${evo2}orbit/`));
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByText('Say to Orbit', { exact: true })).toHaveCount(7);
  const copyButtons = page.getByRole('button', { name: /^Copy Orbit message / });
  await expect(copyButtons).toHaveCount(7);
  await expect(copyButtons.first()).toHaveAccessibleName('Copy Orbit message 1, plan');
  await expect(copyButtons.last()).toHaveAccessibleName('Copy Orbit message 7, limits');
  await page.getByText('Show the example receipt', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Copy the saved reader receipt' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'companion workflow', exact: true })).toHaveAttribute(
    'data-address',
    /\/guides\/evo2-finetuning\/files\/evo2-finetuning\.gxwf\.yml$/
  );
  const evo2Status = page.locator('details').filter({ hasText: 'How this page was checked' });
  await evo2Status.locator('summary').click();
  await expect(evo2Status).toContainText(/against saved state/);
  await expect(evo2Status).toContainText(/34 of 34/);
  await expect(evo2Status).toContainText(/16 of 16/);
  await expect(evo2Status.getByRole('link', { name: 'The whole conversation' })).toHaveAttribute(
    'href',
    /2026-12-29-guided\/transcript\.md$/
  );
  await expectAccessible(page);
  await page.getByRole('link', { name: 'The guide without an agent' }).click();
  await expect(page).toHaveURL(sitePath(`/${evo2}`));

  const sitemap = await request.get('sitemap-0.xml');
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml).not.toContain(`${SITE.url}/${pathway}`);
  expect(xml).not.toContain(`${SITE.url}/${orbit}`);
  expect(xml).not.toContain(`${SITE.url}/${evo2}`);
});

for (const [, lesson] of biologicalLessons) {
  test(`draft reader and Orbit exercise for ${lesson}`, async ({ page, request }) => {
    await page.goto(pathway);
    const stop = page.locator(`main ol a[href="${sitePath('/' + lesson)}"]`);
    await stop.click();
    await expect(page).toHaveURL(sitePath(`/${lesson}`));
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await expect(page.getByText('Your turn', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('You can do the exercise without a Galaxy account.')).toBeVisible();
    await expect(page.getByText('Galaxy version', { exact: true })).toHaveCount(0);
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Work through the report with Orbit' }).click();
    await expect(page).toHaveURL(sitePath(`/${lesson}orbit/`));
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await expect(page.getByText('Say to Orbit', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Keep Galaxy disconnected for this exercise.', { exact: false })).toBeVisible();
    await expect(page.getByText(/An account on a server with Galaxy/)).toHaveCount(0);
    await expectAccessible(page);
    await page.getByRole('link', { name: 'The guide without an agent' }).click();
    await expect(page).toHaveURL(sitePath(`/${lesson}`));

    const sitemap = await request.get('sitemap-0.xml');
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).not.toContain(`${SITE.url}/${lesson}`);
  });
}
