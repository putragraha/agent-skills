import { test, expect } from '@playwright/test';

test('POST /notes then GET /notes returns the created note', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Title').fill('  first   note ');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('listitem')).toHaveText('first note');
});
