import { test, expect } from '@playwright/test';

// Session 2 homework — broken suite. Read homework/session-2/README.md first.
// Change test.describe.fixme to test.describe, then make every test pass reliably.
// A test can have MORE THAN ONE problem. Fix them all, with one CAUSE comment per problem.

test.describe('homework · sort', () => {
  // CAUSE: timing — the product count was read before the Wrench filter had been applied.
  // CAUSE: timing — the first product was read once before the Z-to-A sort had rendered.
  test('filtering by Wrench and sorting Z to A lists the spanners first', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('checkbox', { name: 'Wrench', exact: true }).check();

    const products = page.getByTestId('product-name');
    await expect(products).toHaveCount(3);

    await page.getByTestId('sort').selectOption('Name (Z - A)');

    await expect(products.first()).toHaveText('Open-end Spanners (Set)');
  });
});
