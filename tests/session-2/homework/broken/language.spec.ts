import { test, expect } from '@playwright/test';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · language', () => {
  // CAUSE: timing — a fixed sleep and one-time innerText read do not wait for translation to finish.
  // CAUSE: weak assertion — "Contact us" does not exist in the English menu, so hidden passes immediately.
  test('switching to German translates the menu', async ({ page }) => {
    await page.goto('/');
    const contactLink = page.getByTestId('nav-contact');
    await expect(contactLink).toHaveText('Contact');

    await page.getByRole('button', { name: 'Select language' }).click();
    await page.getByRole('menuitem', { name: 'DE' }).click();

    await expect(contactLink).toHaveText('Kontakt');
    await expect(page.getByRole('link', { name: 'Contact', exact: true })).toHaveCount(0);
  });
});
