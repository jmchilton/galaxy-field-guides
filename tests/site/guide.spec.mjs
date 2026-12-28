/** What a reader does on a guide page. Uses the sample guide in tests/fixtures. */
import fs from 'node:fs';
import { expect, test } from '@playwright/test';

test.skip(Boolean(process.env.SITE_DIR), 'needs the sample guide');
const GUIDE = 'guides/sample-guide/';
const tick = (page, id) => page.locator(`input[data-step="${id}"]`);

test('the page says who approved it, and shows what the evidence supports', async ({ page }) => {
  await page.goto(GUIDE);
  const about = page.getByRole('region', { name: 'About this guide' });
  await about.getByText('How it was checked').click();
  await expect(about).toContainText('Fixture Person approved this version and is responsible for it.');
  await expect(about).toContainText('literal run on Galaxy 26.2.0: passed');
  await expect(about.getByRole('link', { name: 'science review' })).toHaveAttribute(
    'href',
    /\/blob\/main\/runs\/sample-guide\/reviews\/\S+-science\S*\.md$/
  );
  await expect(about).toContainText('Version 1.0. Written by AI agents, approved by Fixture Person.');
  const before = page.getByRole('region', { name: 'Before you start' });
  await expect(before).toContainText('An agent finished this guide here');
  const fold = (title) => before.locator('details').filter({ has: page.getByText(title, { exact: true }) });
  await expect(fold('If you use a screen reader').locator('p')).toHaveText(/begins with a message until it is done/);
  const notes = fold('If something goes wrong in Galaxy').locator('p');
  await expect(notes).toHaveText([
    /click its name to see why\. "Failed to fetch" with the number 504 .* do the step again, unless the step says otherwise\.\s*$/,
    /click Tools on the left and History at the top right to close these panels\.\s*$/,
  ]);

  await page.goto('guides/draft-guide/');
  await expect(page.getByRole('region', { name: 'About this guide' })).not.toContainText('approved by');
});

test('how the page was made stays closed until somebody asks, but warnings show', async ({ page }) => {
  await page.goto(GUIDE);
  const before = page.getByRole('region', { name: 'Before you start' });
  const about = page.getByRole('region', { name: 'About this guide' });
  const status = 'Followed by an agent on Galaxy 26.2.0';
  await expect(page.getByText(status).filter({ visible: true })).toHaveCount(0);
  for (const region of [before, about]) {
    for (const fold of await region.locator('details').all()) await expect(fold).not.toHaveAttribute('open');
  }
  const summary = before.locator('summary', { hasText: 'How this guide was made and checked' });
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(before.getByText(status)).toBeVisible();
  await expect(before.getByText('Written by AI agents, approved by Fixture Person.')).toBeVisible();
  await expect(page.getByRole('contentinfo')).not.toContainText('AI agents');

  await page.goto('guides/draft-guide/');
  await expect(page.getByText('This is a draft.')).toBeVisible();
  await expect(page.locator('.page-header')).not.toContainText('Draft started');
});

for (const javaScriptEnabled of [true, false]) {
  test(`earlier runs are folded away with a count${javaScriptEnabled ? '' : ', also without JavaScript'}`, async ({
    browser,
  }) => {
    const page = await (await browser.newContext({ javaScriptEnabled })).newPage();
    await page.goto(GUIDE);
    const about = page.getByRole('region', { name: 'About this guide' });
    const earlier = about.getByText('passed with departures. The steps have changed since');
    await about.getByText('Runs in Galaxy', { exact: true }).click();
    await expect(earlier).toBeHidden();
    await about.getByText('2 other runs: 1 passed with departures, 1 passed').click();
    await expect(earlier).toBeVisible();
    // On paper only the count, and where the list is
    await page.emulateMedia({ media: 'print' });
    await expect(earlier).toBeHidden();
    await expect(about.getByText('2 other runs: 1 passed')).toBeVisible();
    await expect(about.getByText(/full record: https:.*\/guides\/sample-guide\/record\.json/)).toBeVisible();
    await expect(page.getByText('It compares the first character')).toBeVisible();
  });
}

test('ticks are kept on the device and can be cleared', async ({ page }) => {
  await page.goto(GUIDE);
  const progress = page.getByRole('region', { name: 'Your progress' });
  await expect(progress).toContainText('0 of 4 steps done');
  await tick(page, 's1.1').check();
  await expect(progress).toContainText('1 of 4 steps done');
  await expect(progress.getByRole('link')).toHaveText('Next: step 1.2');
  await page.reload();
  await expect(tick(page, 's1.1')).toBeChecked();
  const clear = progress.getByRole('button', { name: 'Clear all ticks' });
  await clear.focus();
  await page.keyboard.press('Enter');
  await expect(tick(page, 's1.1')).not.toBeChecked();
  // The same button takes it back, and never loses the focus
  const undo = progress.getByRole('button', { name: 'Undo clearing all ticks' });
  await expect(undo).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tick(page, 's1.1')).toBeChecked();
  await clear.click();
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
  await page.goto('guides/draft-guide/');
  await expect(page.getByText('This is a draft.')).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByText('Picture to come: The disk icon')).toBeVisible();
});

test('every list marks drafts, and the front pages say what a preview is', async ({ page }) => {
  const draft = { hasText: 'Draft fixture' };
  for (const address of ['./', 'guides/', 'topics/transcriptomics/', 'tags/tables/']) {
    await page.goto(address);
    await expect(page.locator('main li', draft).getByText('Draft', { exact: true })).toBeVisible();
    await expect(page.locator('main li', { hasText: 'Sample guide' }).getByText('Draft', { exact: true })).toHaveCount(
      0
    );
  }
  for (const address of ['./', 'pathways/']) {
    await page.goto(address);
    await expect(page.locator('main li', { hasText: 'An idea' }).getByText('Draft', { exact: true })).toBeVisible();
  }
  for (const address of ['./', 'guides/']) {
    await page.goto(address);
    const notice = page.getByRole('note');
    await expect(notice).toContainText('No person has approved the guides marked "Draft" yet');
    await expect(notice.getByRole('link')).toHaveAttribute('href', /^https:\/\/github\.com\/.*\/issues$/);
  }
});

test('a link in a guide to another guide works under the path of the site', async ({ page }) => {
  await page.goto('guides/draft-guide/');
  await page.getByRole('link', { name: 'sorting the table' }).click();
  await expect(page.locator('#s2\\.1')).toBeVisible();
  expect(page.url()).toMatch(/\/guides\/sample-guide\/#s2\.1$/);
});

test('a wrong address shows our page, with links that work', async ({ page }) => {
  expect((await page.goto('guides/nothing/here')).status()).toBe(404);
  await page.getByRole('link', { name: 'list of guides' }).click();
  await expect(page.getByRole('heading', { name: 'Guides', level: 1 })).toBeVisible();
});

test('progress is announced, in words', async ({ page }) => {
  await page.goto(GUIDE);
  const count = page.getByRole('status').filter({ hasText: 'steps done' });
  await expect(count).toHaveText('0 of 4 steps done');
  await expect(page.getByRole('progressbar', { name: 'Steps done' })).toBeVisible();
  await tick(page, 's1.1').check();
  await expect(count).toHaveText('1 of 4 steps done');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '1 of 4 steps');
});

test('high contrast keeps the progress bar and the current page in the menu', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(GUIDE);
  const style = (locator, property) => locator.evaluate((node, name) => getComputedStyle(node)[name], property);
  const bar = page.getByRole('progressbar');
  await tick(page, 's1.1').check();
  expect(await style(bar, 'borderTopWidth')).toBe('1px');
  const colors = [await style(bar, 'backgroundColor'), await style(bar.locator('div'), 'backgroundColor')];
  expect(colors[0]).not.toBe(colors[1]);
  const menu = page.getByRole('navigation', { name: 'Main' });
  expect(await style(menu.getByRole('link', { name: 'Guides' }), 'textDecorationLine')).toBe('underline');
  expect(await style(menu.getByRole('link', { name: 'About' }), 'textDecorationLine')).toBe('none');
});

test('headings, pictures, boxes, solutions and tables have names that say what they are', async ({ page }) => {
  await page.goto(GUIDE);
  await expect(page.getByRole('heading', { name: '2. Sort it', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Link to 2. Sort it' })).toHaveAttribute('href', '#2-sort-it');
  const picture = page.getByRole('link', { name: 'Full size picture for step 1.2' });
  await expect(picture).toHaveAttribute('href', /s1\.2-history\.png$/);
  // A click on the picture opens it too
  const hit = await page.getByRole('img', { name: /^The history panel/ }).evaluate((image) => {
    image.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { x, y, width, height } = image.getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2).className;
  });
  expect(hit).toBe('fg-figure__full');
  await expect(page.locator('#s1\\.2').getByRole('note', { name: 'Expected result' })).toBeVisible();
  await expect(page.locator('summary', { hasText: 'Why does' })).toHaveText(
    'Solution: Why does an alphabetical sort put 90 first?'
  );
  const table = page.getByRole('region', { name: 'Table: Fruit, Grams' });
  await expect(table).toBeVisible();
  await expect(table).not.toHaveAttribute('tabindex');
});

test('a table that is too wide can be reached with the keyboard', async ({ page }) => {
  await page.goto(GUIDE);
  const table = page.getByRole('region', { name: 'Table: Fruit, Grams' });
  await table.evaluate((node) => (node.style.width = '40px'));
  await expect(table).toHaveAttribute('tabindex', '0');
});

test('the story comes before the details', async ({ page }) => {
  await page.goto(GUIDE);
  const top = async (locator) => (await locator.boundingBox()).y;
  const story = await top(page.getByText('It has five rows and two columns.'));
  const opening = await top(page.locator('.prose > p').first());
  const details = await top(page.getByRole('region', { name: 'Before you start' }));
  expect(opening).toBeLessThan(details);
  expect(details).toBeLessThan(story);
});

test('paper shows every address', async ({ page }) => {
  await page.goto(GUIDE);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByText('/guides/sample-guide/', { exact: false }).first()).toBeVisible();
  const printed = await page
    .locator('article a')
    .evaluateAll((links) =>
      links
        .filter((link) => link.checkVisibility() && !link.getAttribute('href').startsWith('#'))
        .map((link) => [link.textContent.trim(), getComputedStyle(link, '::after').content])
    );
  expect(printed.length).toBeGreaterThan(4);
  // Files named in a step have their address in the list of files
  const silent = printed.filter(([name, after]) => !after.includes('http') && name !== 'fruit.tsv');
  expect(silent).toEqual([]);
  expect(printed.find(([name]) => name === 'fruit.tsv')[1]).toContain('/guides/sample-guide/files/fruit.tsv');
});

/** The text in the last box of the draft guide, as its author wrote it. */
const LONG_CODE = fs
  .readFileSync('tests/fixtures/content/guides/draft-guide/index.md', 'utf8')
  .match(/^> ```text\n(.*?)\n> ```$/ms)[1]
  .replace(/^> ?/gm, '');

test('long lines of code wrap with a sign, and are copied as they were written', async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('guides/draft-guide/');
  await page.locator('summary', { hasText: 'Is 3 less than 5' }).click();
  const code = page.locator('.prose pre', { hasText: '3 < 5' });
  expect(LONG_CODE.split('\n')).toHaveLength(5);
  await code.evaluate((node) => getSelection().selectAllChildren(node));
  expect(await page.evaluate(() => getSelection().toString())).toBe(LONG_CODE);
  if (browserName === 'chromium') {
    await page.keyboard.press('Control+c');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(LONG_CODE);
  }
  // The sign stands beside the second row and later ones, so a short or empty line has none
  const signs = await code
    .locator('.line')
    .evaluateAll((lines) => lines.map((line) => parseFloat(getComputedStyle(line, '::before').height) > 0));
  expect(signs).toEqual([false, false, true, false, true]);
  await expect(code).not.toHaveAttribute('tabindex');
});

test.describe('the copy button', () => {
  const DRAFT = 'guides/draft-guide/';
  const openSolution = (page) => page.locator('summary', { hasText: 'Is 3 less than 5' }).click();
  const lastButton = (page) => page.getByRole('button', { name: 'Copy the text below' });
  const clipboard = (page) => page.evaluate(() => navigator.clipboard.readText());

  test('copies the text as written, with tabs and without signs', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(DRAFT);
    await openSolution(page);
    expect(LONG_CODE).toContain('name\tgroup\t\t1\n');
    const first = page.getByRole('button', { name: /^Copy the text in step 2\.\d$/ });
    await first.click();
    expect(await clipboard(page)).toContain('add_column_metadata');
    await expect(page.locator('.fg-copy', { hasText: 'Copied' })).toHaveCount(1);

    await lastButton(page).click();
    await expect(page.locator('.fg-copy', { has: lastButton(page) }).getByRole('status')).toHaveText('Copied');
    expect(await clipboard(page)).toBe(LONG_CODE);
    // Only the box that is in the clipboard says so
    await expect(page.locator('.fg-copy', { hasText: 'Copied' })).toHaveCount(1);
  });

  test('works with the keyboard and keeps its place', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(DRAFT);
    await openSolution(page);
    const button = lastButton(page);
    for (const key of ['Enter', 'Space']) {
      await page.evaluate(() => navigator.clipboard.writeText(''));
      await page.locator('summary', { hasText: 'Is 3 less than 5' }).focus();
      // The link in the solution, then the button
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await expect(button).toBeFocused();
      await page.keyboard.press(key);
      await expect.poll(() => clipboard(page)).toBe(LONG_CODE);
      await expect(button).toBeFocused();
    }
  });

  test('stands above each box and nowhere else, covers nothing, and is not on paper', async ({ page }) => {
    await page.goto(DRAFT);
    await openSolution(page);
    await expect(page.locator('.fg-copy + pre')).toHaveCount(await page.locator('article pre').count());
    await expect(page.locator('.fg-copy')).toHaveCount(await page.locator('article pre').count());
    expect(await page.locator('.prose code:not(pre code)').count()).toBeGreaterThan(0);
    // A phone, and a window of 1280 pixels at 200%
    for (const width of [320, 390, 640]) {
      await page.setViewportSize({ width, height: 800 });
      const covered = await page.locator('.fg-copy').evaluateAll(
        (rows) =>
          rows.filter((row) => {
            const { top, bottom } = row.getBoundingClientRect();
            return (
              bottom > row.nextElementSibling.getBoundingClientRect().top ||
              top < (row.previousElementSibling?.getBoundingClientRect().bottom ?? 0)
            );
          }).length
      );
      expect(covered, `${width} pixels`).toBe(0);
    }
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.fg-copy:visible')).toHaveCount(0);
  });

  test('is not there without JavaScript or without a clipboard', async ({ browser }) => {
    const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
    // As on a page without HTTPS
    const old = await browser.newPage();
    await old.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    for (const page of [plain, old]) {
      await page.goto(DRAFT);
      await openSolution(page);
      await expect(page.locator('pre', { hasText: '3 < 5' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(0);
    }
  });

  test('goes away and selects the text when the browser refuses', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
    });
    await page.goto(DRAFT);
    await openSolution(page);
    await lastButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: 'The text is selected now' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(0);
    expect(await page.evaluate(() => getSelection().toString())).toBe(LONG_CODE);
  });
});
