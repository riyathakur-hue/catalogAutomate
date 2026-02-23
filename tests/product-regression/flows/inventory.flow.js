// @ts-check

/**
 * Inventory Management Flows
 * 
 * Reusable functions for:
 * - Opening inventory from product list
 * - Adding/updating inventory at selling locations
 * - Asserting inventory quantities
 */

/**
 * Add inventory to a single selling location
 * Assumes we are on product list page after product creation
 * @param {import('@playwright/test').Page} page
 * @param {Object} options
 * @param {string} [options.locationName='Test temporal (HS-48813)'] - Location name
 * @param {number} [options.qty=100] - Quantity to add
 * @param {Object} [options.expectedPrices] - Optional object containing expected prices to assert
 */
async function addInventorySingleLocation(page, options = {}) {
    const locationName = options.locationName || 'Test temporal (HS-48813)';
    const qty = options.qty || 100;
    const expectedPrices = options.expectedPrices;
    const { expect } = require('@playwright/test');

    // Step 1: Click inventory button for the newly created product
    console.log('Step 1: Opening inventory for the newly created product...');
    // Click the first clipboard icon (for the newly created product at the top)
    const clipboardButton = page.locator('span.inline-svg.cursor-point').first();
    await clipboardButton.click();
    await page.waitForTimeout(2000);
    console.log('   Inventory page opened for product');

    // Step 2: Click "Add Selling Location" button
    console.log('Step 2: Clicking Add Selling Location button...');
    // Wait for the Edit Inventory page to load
    await page.waitForSelector('text=Edit Inventory', { state: 'visible', timeout: 5000 });
    await page.waitForTimeout(1000);
    // Click the "Add Selling Location" button (there are 2, we want the second one in the main content)
    await page.getByRole('button', { name: 'Add Selling Location' }).nth(1).click();
    await page.waitForTimeout(1500);
    // Wait for the modal to appear
    await page.waitForSelector('text=Add Selling Location', { state: 'visible', timeout: 5000 });
    console.log('   Add Selling Location modal opened successfully!');

    // NEW: Assert pre-filled prices if expectedPrices is provided
    if (expectedPrices) {
        console.log('   Step 2a: Verifying pre-filled prices...');

        // Assert Selling Price
        if (expectedPrices.sellingPrice) {
            const sellingPriceInput = page.locator('#productSellingPrice');
            const actualSellingPrice = await sellingPriceInput.inputValue();
            console.log(`      Found Selling Price: ${actualSellingPrice} (Expected: ${expectedPrices.sellingPrice})`);
            expect(actualSellingPrice).toBe(expectedPrices.sellingPrice.toString());
        }

        // Assert Actual Price (MRP)
        if (expectedPrices.actualPrice) {
            const actualPriceInput = page.locator('#product-mrp');
            const actualMRP = await actualPriceInput.inputValue();
            console.log(`      Found Actual Price: ${actualMRP} (Expected: ${expectedPrices.actualPrice})`);
            expect(actualMRP).toBe(expectedPrices.actualPrice.toString());
        }
        console.log('   ✓ Pre-filled prices verified successfully!');
    }

    // Step 3: Fill the Add Selling Location modal
    console.log('Step 3: Filling Add Selling Location modal...');
    // Select location from Selling Location dropdown
    await page.click('input[placeholder="Select Location"]');
    await page.waitForTimeout(500);
    await page.getByText(locationName, { exact: true }).click();
    await page.waitForTimeout(500);
    console.log(`   Selected selling location: ${locationName}`);

    // Enter quantity in Total Quantity field
    // Total Quantity is the second numeric input in the Inventory section
    const inventoryInputs = await page.locator('input[type="number"]').all();
    if (inventoryInputs.length >= 2) {
        await inventoryInputs[1].fill(qty.toString());
    }
    await page.waitForTimeout(500);
    console.log(`   Entered total quantity: ${qty}`);

    // Click on the date picker to select expiration date
    await page.click('input[placeholder="Select Date & Time"]');
    await page.waitForTimeout(1000);

    // Click the "jump a year ahead" button (>>) to navigate one year forward
    await page.locator('.mx-icon-next-year').click();
    await page.waitForTimeout(500);

    // Now click on day 15 in the calendar (one year ahead)
    await page.locator('td.cur-month').filter({ hasText: /^15$/ }).first().click();
    await page.waitForTimeout(500);

    // Click the "Select" button in the date picker
    await page.getByRole('button', { name: 'Select' }).click();
    await page.waitForTimeout(500);
    console.log('   Selected expiration date: one year ahead');

    // Click Save button
    console.log('Step 4: Saving selling location...');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(2000);
    console.log('   Selling location saved successfully!');

    // Assert toast message
    console.log('Step 5: Verifying toast message...');
    // Use a more flexible regex to match the toast message
    const toast = page.locator('text=/inventory.*successfully/i');
    await expect(toast).toBeVisible({ timeout: 7000 });
    console.log(`✓ Toast message verified: "${await toast.innerText()}"`);
}

module.exports = {
    addInventorySingleLocation
};
