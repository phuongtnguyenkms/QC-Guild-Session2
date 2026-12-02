import { test, expect } from '@playwright/test';

// Session 2 homework — see /session-2/manual-test-cases.md for the three test cases.
// Write one test per test case below. Submit on branch hw/s2.

test.describe('Session 2 homework', () => {
  test('TC-01 sorting by Price (High - Low) lists products from most to least expensive', async ({ page }) => {
    // Step 1: Open the home page and confirm its nine products have loaded.
    await page.goto('/');
    const products = page.getByRole('heading', { level: 5 });
    await expect(products).toHaveCount(9);

    // Step 2: Sort by price, then verify all nine results are in descending price order.
    await page.getByRole('combobox', { name: 'sort' }).selectOption({ label: 'Price (High - Low)' });
    const prices = page.getByTestId('product-price');
    await expect(prices).toHaveCount(9);
    await expect
      .poll(async () => {
        const values = (await prices.allTextContents()).map((price) => Number(price.replace('$', '')));
        return (
          values.every(Number.isFinite) &&
          values.every((price, index) => index === 0 || values[index - 1] >= price)
        );
      })
      .toBe(true);
  });

  test('TC-02 Categories > Power Tools shows only power tools', async ({ page }) => {
    // Step 1: Open the home page and wait for the product list to load.
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 5 })).toHaveCount(9);

    // Step 2: Open Categories in the header.
    await page.getByRole('button', { name: 'Categories' }).click();

    // Step 3: Choose Power Tools and verify the destination and its products.
    await page.getByRole('link', { name: 'Power Tools', exact: true }).click();
    await expect(page).toHaveURL(/\/category\/power-tools$/);
    await expect(page.getByRole('heading', { name: 'Category: Power Tools' })).toBeVisible();

    const products = page.getByRole('heading', { level: 5 });
    await expect(products).not.toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Cordless Drill 12V', exact: true })).toBeVisible();
    await expect(products.filter({ hasText: /Pliers/i })).toHaveCount(0);
  });

  test('TC-03 eco-friendly filter shows only products with an ECO badge', async ({ page }) => {
    // Step 1: Open the home page and verify the filter starts unchecked.
    await page.goto('/');
    const products = page.getByRole('heading', { level: 5 });
    await expect(products).toHaveCount(9);
    const ecoFilter = page.getByRole('checkbox', { name: 'Show only eco-friendly products' });
    await expect(ecoFilter).not.toBeChecked();

    // Step 2: Apply the filter and check its state and the expected product changes.
    await ecoFilter.check();
    await expect(ecoFilter).toBeChecked();
    await expect(page.getByRole('heading', { name: 'Combination Pliers', exact: true })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Wood Saw', exact: true })).toBeVisible();
    await expect(products).not.toHaveCount(0);

    // Every visible product card must carry its own ECO badge.
    const productCards = page.getByRole('link').filter({ has: products });
    const ecoBadges = page.getByText('ECO', { exact: true });
    await expect
      .poll(async () => {
        const [productCount, ecoBadgeCount] = await Promise.all([
          productCards.count(),
          ecoBadges.count(),
        ]);
        return productCount > 0 && ecoBadgeCount === productCount;
      })
      .toBe(true);
    for (const card of await productCards.all()) {
      await expect(card.getByText('ECO', { exact: true })).toBeVisible();
    }
  });
});
