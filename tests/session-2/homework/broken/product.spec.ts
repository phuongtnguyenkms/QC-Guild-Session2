import { test, expect } from '@playwright/test';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · product', () => {
  // CAUSE: data — a hard-coded product ID changes when the Toolshop data is reset.
  // CAUSE: timing — counting the confirmation alert once may run before the add-to-cart response.
  test('Thor Hammer can be added to the cart from its product page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('heading', { name: 'Thor Hammer', exact: true, level: 5 }).click();
    await expect(page.getByRole('heading', { name: 'Thor Hammer', exact: true, level: 1 })).toBeVisible();
    await expect(page.getByTestId('unit-price')).toHaveText('11.14');

    await page.getByTestId('add-to-cart').click();

    await expect(page.getByRole('alert')).toHaveText('Product added to shopping cart.');
    await expect(page.getByTestId('cart-quantity')).toHaveText('1');
  });

  // CAUSE: order — this test used a suite-level page shared with other tests instead of its own fixture.
  test('opening Claw Hammer shows its product page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('heading', { name: 'Claw Hammer', exact: true, level: 5 }).click();

    await expect(page.getByRole('heading', { name: 'Claw Hammer', exact: true, level: 1 })).toBeVisible();
  });

  // CAUSE: order — this test relied on the previous test leaving Claw Hammer open in a shared page.
  test('the open product can be added to the cart', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('heading', { name: 'Claw Hammer', exact: true, level: 5 }).click();
    await expect(page.getByRole('heading', { name: 'Claw Hammer', exact: true, level: 1 })).toBeVisible();
    await page.getByTestId('add-to-cart').click();

    await expect(page.getByTestId('cart-quantity')).toHaveText('1');
  });
});
