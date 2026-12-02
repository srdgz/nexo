import { expect, test } from '@playwright/test';
import { enterDemo, settled } from './support';

test.beforeEach(async ({ page }) => {
  await enterDemo(page);
});

test('records an expense and shows it in the list', async ({ page }) => {
  await page.goto('/app/finances/transactions/new');
  await settled(page);

  await page.getByLabel('Importe').fill('42,50');
  await page.getByLabel('Categoría').selectOption({ label: 'Ocio' });
  await page.getByLabel('Descripción').fill('Entradas del concierto');
  await page.getByRole('button', { name: 'Guardar gasto' }).click();

  await expect(page.getByText('Gasto registrado')).toBeVisible();
  await page.goto('/app/finances/transactions');
  await expect(page.getByText('Entradas del concierto')).toBeVisible();
});

test('creates a task and completes it', async ({ page }) => {
  await page.goto('/app/organization/tasks/new');
  await settled(page);

  await page.getByLabel('Título').fill('Renovar el pasaporte');
  await page.getByRole('button', { name: 'Crear tarea' }).click();

  await expect(page.getByText('Tarea creada')).toBeVisible();
  await page.goto('/app/organization/tasks');
  await page.getByRole('checkbox', { name: 'Completar «Renovar el pasaporte»' }).click();
  await expect(page.getByText('Tarea completada')).toBeVisible();
});

test('saves an expense written in natural language after confirming', async ({ page }) => {
  await page.goto('/app/assistant?mode=capture');
  await settled(page);

  await page.getByRole('textbox').fill('Gasté 23,40 € en el súper');
  await page.getByRole('textbox').press('Enter');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();

  await expect(page.locator('.action')).toContainText('Guardado');
  await page.goto('/app/finances/transactions');
  await expect(page.getByText('23,40').first()).toBeVisible();
});

test('switches the interface to English', async ({ page }) => {
  await page.goto('/app/settings/preferences');
  await settled(page);

  await page.getByRole('radiogroup', { name: 'Idioma' }).getByText('English').click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Preferences');
});

test('keeps the demo data across tabs', async ({ page, context }) => {
  await page.goto('/app/organization/tasks/new');
  await settled(page);
  await page.getByLabel('Título').fill('Tarea compartida');
  await page.getByRole('button', { name: 'Crear tarea' }).click();
  await expect(page.getByText('Tarea creada')).toBeVisible();

  const other = await context.newPage();
  await enterDemo(other);
  await other.goto('/app/organization/tasks');
  await expect(other.getByText('Tarea compartida')).toBeVisible();
});
