import { test } from '@playwright/test';
import {
  APP_PAGES,
  PUBLIC_PAGES,
  enterDemo,
  expectAccessible,
  expectNoHorizontalScroll,
  settled,
} from './support';

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme });

    for (const url of PUBLIC_PAGES) {
      test(`${url} is accessible and fits the screen`, async ({ page }) => {
        await page.goto(url);
        await settled(page);
        await expectAccessible(page);
        await expectNoHorizontalScroll(page);
      });
    }

    for (const url of APP_PAGES) {
      test(`${url} is accessible and fits the screen`, async ({ page }) => {
        await enterDemo(page);
        await page.goto(url);
        await settled(page);
        await expectAccessible(page);
        await expectNoHorizontalScroll(page);
      });
    }
  });
}
