import { test, expect } from '@playwright/test';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · account', () => {
  // CAUSE: environment — CUSTOMER_PASSWORD was required but is not set on a fresh clone.
  // CAUSE: timing — page.url() reads the location once instead of waiting for the redirect.
  test('a logged-in customer can open their favourites from the account menu', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByLabel('Email address').fill('customer2@practicesoftwaretesting.com');
    await page.getByRole('textbox', { name: 'Password *' }).fill(process.env.CUSTOMER_PASSWORD ?? 'welcome01');
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByTestId('nav-menu')).toHaveText('Jack Howe');

    await page.getByTestId('nav-menu').click();
    await page.getByTestId('nav-my-favorites').click();
    await expect(page.getByRole('heading', { name: 'Favorites' })).toBeVisible();
  });
});
