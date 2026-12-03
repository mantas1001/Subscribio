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

/** Declines Drew's pending ChatGPT request, then opens Drew's page (he owns Ahrefs, €99/month). */
async function openDrewWithoutOpenRequests(page: import('@playwright/test').Page) {
  await page.goto('/#/requests/req-chatgpt');
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  await page.getByRole('dialog', { name: 'Decline this request?' })
    .getByRole('button', { name: 'Decline request' }).click();
  await expect(page.getByRole('heading', { name: 'Request declined' })).toBeVisible();
  await page.goto('/#/employees');
  await page.getByRole('link', { name: /Drew Cooper/ }).click();
  await page.getByRole('button', { name: 'Remove employee' }).click();
}

test('removing someone cancels their subscriptions by default', async ({ page }) => {
  await openDrewWithoutOpenRequests(page);
  const dialog = page.getByRole('dialog', { name: 'Remove Drew Cooper?' });
  const cancelBox = dialog.getByRole('checkbox', { name: /Also cancel their subscription/ });
  await expect(cancelBox).toBeChecked();
  await expect(dialog).toContainText('will be cancelled, saving €99.00/month');
  await dialog.getByRole('button', { name: 'Remove employee' }).click();
  await expect(page).toHaveURL(/#\/employees$/);

  await page.goto('/#/subscriptions/sub-ahrefs');
  await expect(page.getByRole('heading', { name: 'Ahrefs cancelled' })).toBeVisible();
});

test('unticking the box keeps their subscriptions, without an owner', async ({ page }) => {
  await openDrewWithoutOpenRequests(page);
  const dialog = page.getByRole('dialog', { name: 'Remove Drew Cooper?' });
  await dialog.getByRole('checkbox', { name: /Also cancel their subscription/ }).uncheck();
  await expect(dialog).toContainText('stays active, without an owner');
  await dialog.getByRole('button', { name: 'Remove employee' }).click();
  await expect(page).toHaveURL(/#\/employees$/);

  await page.goto('/#/subscriptions/sub-ahrefs');
  await expect(page.getByText('No employee assigned')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ahrefs cancelled' })).toHaveCount(0);
});

test('someone with an open request cannot be removed', async ({ page }) => {
  await page.goto('/#/employees');
  await page.getByRole('link', { name: /Drew Cooper/ }).click();
  await expect(page.getByRole('button', { name: 'Remove employee' })).toBeDisabled();
  await expect(page.getByText(/open request/)).toBeVisible();
});
