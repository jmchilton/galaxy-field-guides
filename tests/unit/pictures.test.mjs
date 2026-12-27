import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { expect, test } from 'vitest';

// Astro brings sharp along
const sharp = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))('sharp');

const BAR = [44, 49, 67];
const near = (color) => BAR.every((value, i) => Math.abs(value - color[i]) <= 12);

/** Does the picture show the right end of Galaxy's dark top bar? The name of the account is there. */
async function showsAccount(file) {
  const { data, info } = await sharp(file)
    .removeAlpha()
    .toColorspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const color = (x, y) => [...data.subarray((y * info.width + x) * info.channels).subarray(0, 3)];
  return info.height > 14 && [3, 8, 14].every((y) => near(color(Math.max(0, info.width - 3), y)));
}

const window = (bar) =>
  sharp({ create: { width: 640, height: 200, channels: 3, background: '#fff' } })
    .composite(
      bar
        ? [{ input: { create: { width: 640, height: 20, channels: 3, background: '#2c3143' } }, top: 0, left: 0 }]
        : []
    )
    .png()
    .toBuffer();

test('a picture with the top bar is noticed', async () => {
  expect(await showsAccount(await window(true))).toBe(true);
  expect(await showsAccount(await window(false))).toBe(false);
});

test("no picture shows Galaxy's top bar, which has the name of the account in it", async () => {
  const files = ['runs', 'content/guides']
    .filter((folder) => existsSync(folder))
    .flatMap((folder) => readdirSync(folder, { recursive: true }).map((file) => path.join(folder, file)))
    .filter((file) => /\.(png|webp|jpe?g)$/i.test(file));
  expect(files.length).toBeGreaterThan(0);
  const found = [];
  for (const file of files) if (await showsAccount(file)) found.push(file);
  expect(found, 'cut off the top bar').toEqual([]);
}, 60_000);
