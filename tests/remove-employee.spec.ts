import { expect, test } from '@playwright/test';

test('an employee can be removed after confirming, and stays removed', async ({ page }) => {
  await page.goto('/#/employees');
  await page.getByRole('button', { name: 'Add employee', exact: true }).click();
  await page.getByRole('textbox', { name: 'Full name', exact: true }).fill('Temp Person');
  await page.getByRole('textbox', { name: 'Work email', exact: true }).fill('temp.person@example.com');
  await page.getByRole('button', { name: 'Add employee', exact: true }).click();
  await page.getByRole('button', { name: 'Back to employees' }).click();
  await page.getByRole('link', { name: /Temp Person/ }).click();

  await page.getByRole('button', { name: 'Remove employee' }).click();
  await expect(page.getByRole('heading', { name: 'Remove Temp Person?' })).toBeVisible();
  // Going back keeps them.
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Temp Person' })).toBeVisible();

  await page.getByRole('button', { name: 'Remove employee' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove employee' }).click();
  await expect(page).toHaveURL(/#\/employees$/);
  await expect(page.getByRole('link', { name: /Temp Person/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('link', { name: /Temp Person/ })).toHaveCount(0);
});

test('someone with an open request cannot be removed', async ({ page }) => {
  await page.goto('/#/employees');
  await page.getByRole('link', { name: /Drew Cooper/ }).click();
  await expect(page.getByRole('button', { name: 'Remove employee' })).toBeDisabled();
  await expect(page.getByText(/open request/)).toBeVisible();
});
