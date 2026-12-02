import AxeBuilder from '@axe-core/playwright';
import { type Page, expect } from '@playwright/test';

export const APP_PAGES = [
  '/app/dashboard',
  '/app/assistant',
  '/app/assistant?mode=capture',
  '/app/finances/overview',
  '/app/finances/transactions',
  '/app/finances/transactions/new',
  '/app/finances/budgets',
  '/app/finances/categories',
  '/app/organization/tasks',
  '/app/organization/tasks/new',
  '/app/organization/calendar',
  '/app/organization/calendar/events/new',
  '/app/settings/profile',
  '/app/settings/preferences',
] as const;

export const PUBLIC_PAGES = ['/auth/login', '/auth/register', '/auth/forgot-password'] as const;

export async function enterDemo(page: Page): Promise<void> {
  await page.goto('/demo');
  await expect(page).toHaveURL(/\/app\/dashboard/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

export async function settled(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { level: 1 }).first()).not.toBeEmpty();
  await expect(page.locator('nx-skeleton')).toHaveCount(0, { timeout: 10_000 });
  await page.evaluate(() => document.fonts.ready);
}

export async function expectAccessible(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    targets: violation.nodes.slice(0, 3).map((node) => node.target.join(' ')),
  }));
  expect(summary).toEqual([]);
}

export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}
