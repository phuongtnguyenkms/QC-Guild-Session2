import { test, expect } from '@playwright/test';

// Session 2 homework — part 2: three longer scenarios. Test cases are in homework/session-2/README.md.

test.describe('Session 2 homework · scenarios', () => {
  test('TC-05 cart quantities, a per-product limit and totals', async ({ page }) => {
    // Step 1: Open Slip Joint Pliers, set the requested quantity, and add it to the cart.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Slip Joint Pliers', exact: true, level: 5 }).click();
    await page.getByRole('spinbutton', { name: 'Quantity' }).fill('2');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('alert', { name: 'Product added to shopping cart.' }))
      .toHaveText('Product added to shopping cart.');
    await expect(page.getByTestId('cart-quantity')).toHaveText('2');

    // Step 2: Open Thor Hammer from the product list and add one.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Thor Hammer', exact: true, level: 5 }).click();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByTestId('cart-quantity')).toHaveText('3');

    // Step 3: Open the cart and check both line totals and the combined total.
    await page.getByTestId('nav-cart').click();
    const cartRow = (productName: string) => page.getByRole('row').filter({ hasText: productName });
    const lineTotal = (productName: string) => cartRow(productName).getByRole('cell').nth(3);
    const cartTotal = page.getByTestId('cart-total');
    await expect(lineTotal('Slip Joint Pliers')).toHaveText('$18.34');
    await expect(lineTotal('Thor Hammer')).toHaveText('$11.14');
    await expect(cartTotal).toHaveText('$29.48');

    // Step 4: Increase Slip Joint Pliers to four and verify the updated values.
    const slipJointPliersRow = cartRow('Slip Joint Pliers');
    const slipJointPliersQuantity = slipJointPliersRow.getByRole('spinbutton');
    await slipJointPliersQuantity.fill('4');
    await slipJointPliersQuantity.press('Tab');
    await expect(page.getByRole('alert', { name: 'Product quantity updated.' }))
      .toHaveText('Product quantity updated.');
    await expect(lineTotal('Slip Joint Pliers')).toHaveText('$36.68');
    await expect(cartTotal).toHaveText('$47.82');
    await expect(page.getByTestId('cart-quantity')).toHaveText('5');

    // Step 5: Try to increase Thor Hammer past its one-item limit.
    const thorHammerRow = cartRow('Thor Hammer');
    const thorHammerQuantity = thorHammerRow.getByRole('spinbutton');
    await thorHammerQuantity.fill('2');
    await thorHammerQuantity.press('Tab');
    await expect(page.getByRole('alert', { name: 'You can only have one Thor Hammer in the cart.' }))
      .toHaveText('You can only have one Thor Hammer in the cart.');

    // The form optimistically shows quantity 2 and $22.28, but the cart total stays $47.82.
    // Step 6: Reload to verify the server kept the allowed quantity and total.
    await expect(thorHammerQuantity).toHaveValue('2');
    await expect(lineTotal('Thor Hammer')).toHaveText('$22.28');
    await expect(cartTotal).toHaveText('$47.82');
    await page.reload();
    await expect(cartRow('Thor Hammer').getByRole('spinbutton')).toHaveValue('1');
    await expect(lineTotal('Thor Hammer')).toHaveText('$11.14');
    await expect(cartTotal).toHaveText('$47.82');
  });

  test('TC-06 a guest can check out up to the payment step with the address they typed', async ({ page }) => {
    // Fake timers (still running at normal speed) let step 4 fast-forward the address-lookup delay.
    await page.clock.install();

    // Step 1: Add Combination Pliers, then proceed from the cart to checkout.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Combination Pliers', exact: true, level: 5 }).click();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByTestId('cart-quantity')).toHaveText('1');
    await page.getByTestId('nav-cart').click();
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();

    // Step 2: Continue as a guest and verify the displayed guest identity.
    await page.getByRole('tab', { name: 'Continue as Guest' }).click();
    const email = 'casey.tester@example.com';
    const firstName = 'Casey';
    const lastName = 'Tester';
    await page.getByRole('textbox', { name: 'Email address *' }).fill(email);
    await page.getByRole('textbox', { name: 'First name *' }).fill(firstName);
    await page.getByRole('textbox', { name: 'Last name *' }).fill(lastName);
    await page.getByRole('button', { name: 'Continue as Guest' }).click();
    await expect(page.getByText(`Continuing as guest: ${firstName} ${lastName} (${email})`, { exact: true }))
      .toBeVisible();

    // Step 3: Continue to the billing-address form.
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();

    // Step 4: Fill in the billing address.
    // SURPRISE: the shop looks the address up as soon as Country, Postal code and House number are all set,
    // and every lookup answer overwrites Street, City and State. Postal code and House number each start
    // their own lookup 300 ms after they change; Country starts one immediately. Depending on machine speed
    // that is one, two or three lookups, and a late answer wipes out the street we typed.
    // To get exactly one lookup: enter Postal code and House number while Country is still empty,
    // fast-forward the page clock past the 300 ms delay (those lookups are skipped because Country is empty),
    // then pick the Country and wait for its single answer before typing our own street, city and state.
    await page.getByLabel('Postal code').fill('700000');
    await page.getByLabel('House number').fill('12');
    await page.clock.runFor(300);
    const addressLookup = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.pathname === '/api/postcode-lookup' &&
        url.searchParams.get('country') === 'VN' &&
        url.searchParams.get('postcode') === '700000' &&
        url.searchParams.get('house_number') === '12'
      );
    });
    await page.getByLabel('Country').selectOption({ label: 'Viet Nam' });
    expect((await addressLookup).ok()).toBe(true);

    // Wait for the lookup's address values before replacing them with the requested ones.
    const street = page.getByLabel('Street');
    const city = page.getByLabel('City');
    const state = page.getByLabel('State');
    await expect(street).toHaveValue('Dicki Forks');
    await expect(city).toHaveValue('Kassulkehaven');
    await expect(state).toHaveValue('Hawaii');
    await street.fill('Nguyen Hue');
    await city.fill('Ho Chi Minh City');
    await state.fill('Ho Chi Minh');
    await expect(street).toHaveValue('Nguyen Hue');
    await expect(city).toHaveValue('Ho Chi Minh City');
    await expect(state).toHaveValue('Ho Chi Minh');
    await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toBeEnabled();

    // Step 5: Proceed to Payment and verify that Confirm is not yet available.
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();
    await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirm' })).toBeDisabled();

    // Step 6: Choose Bank Transfer and complete the required payment fields without confirming the order.
    await page.getByRole('combobox', { name: 'Payment Method' }).selectOption({ label: 'Bank Transfer' });
    const bankName = page.getByLabel('Bank Name');
    const accountName = page.getByLabel('Account Name');
    const accountNumber = page.getByLabel('Account Number');
    await expect(bankName).toBeVisible();
    await expect(accountName).toBeVisible();
    await expect(accountNumber).toBeVisible();
    await bankName.fill('Demo Bank');
    await accountName.fill('Casey Tester');
    await accountNumber.fill('1234567890');
    await expect(page.getByRole('button', { name: 'Confirm' })).toBeEnabled();
  });

  test('TC-07 widening and narrowing the price range changes which products are listed', async ({ page }) => {
    // Step 1: Filter to Sander and Workbench products.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const products = page.getByRole('heading', { level: 5 });
    const waitForProductsQuery = async (...bodyFragments: string[]) => {
      const response = await page.waitForResponse((response) => {
        const requestBody = response.request().postData();
        return (
          new URL(response.url()).pathname === '/api/products' &&
          requestBody !== null &&
          bodyFragments.every((fragment) => requestBody.includes(fragment))
        );
      });
      expect(response.ok()).toBe(true);
      expect(await response.finished()).toBeNull();
    };

    const sanderFilter = waitForProductsQuery('"by_category":');
    await page.getByRole('checkbox', { name: 'Sander', exact: true }).check();
    await sanderFilter;
    const workbenchFilter = waitForProductsQuery('"by_category":');
    await page.getByRole('checkbox', { name: 'Workbench', exact: true }).check();
    await workbenchFilter;
    await expect(products).toHaveText(['Sheet Sander', 'Belt Sander']);

    // Step 2: Move the maximum price handle to its upper limit, then leave the slider to apply the range.
    const maximumPrice = page.getByRole('slider', { name: 'ngx-slider-max' });
    const expandedRange = waitForProductsQuery('"between":"price,1,200"');
    await maximumPrice.press('End');
    await expect(maximumPrice).toHaveAttribute('aria-valuenow', '200');
    await expandedRange;
    await maximumPrice.press('Tab');
    await expect(products).toHaveCount(5);

    // Step 3: Sort the five products from highest to lowest price.
    const sortedProducts = waitForProductsQuery(
      '"sort":"price,desc"',
      '"between":"price,1,200"',
    );
    await page.getByRole('combobox', { name: 'sort' }).selectOption({ label: 'Price (High - Low)' });
    await sortedProducts;
    const prices = page.getByTestId('product-price');
    await expect(products).toHaveText([
      'Workbench with Drawers',
      'Wooden Workbench',
      'Random Orbit Sander',
      'Belt Sander',
      'Sheet Sander',
    ]);
    await expect(prices).toHaveText([
      '$178.20',
      '$172.52',
      '$100.79',
      '$73.59',
      '$58.48',
    ]);

    // Step 4: Five PageUps move the minimum from 1 to 101; leave both slider handles to apply the range.
    const minimumPrice = page.getByRole('slider', { name: 'ngx-slider', exact: true });
    await expect(minimumPrice).toHaveAttribute('aria-valuenow', '1');
    const initialRange = waitForProductsQuery(
      '"sort":"price,desc"',
      '"between":"price,1,200"',
    );
    await minimumPrice.click();
    await initialRange;
    for (let value = 21; value <= 101; value += 20) {
      const updatedRange = waitForProductsQuery(
        '"sort":"price,desc"',
        `"between":"price,${value},200"`,
      );
      await minimumPrice.press('PageUp');
      await expect(minimumPrice).toHaveAttribute('aria-valuenow', String(value));
      await updatedRange;
    }
    await page.keyboard.press('Tab');
    await expect(maximumPrice).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(minimumPrice).toHaveAttribute('aria-valuenow', '101');
    await expect(products).toHaveCount(2);
    await expect(products).toHaveText(['Workbench with Drawers', 'Wooden Workbench']);
    await expect(prices).toHaveCount(2);
    await expect(prices).toHaveText(['$178.20', '$172.52']);
  });
});
