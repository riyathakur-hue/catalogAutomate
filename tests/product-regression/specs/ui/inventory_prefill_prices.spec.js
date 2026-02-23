// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoHome } = require('../../flows/common.flow');
const { createProduct } = require('../../flows/product.flow');
const { addInventorySingleLocation } = require('../../flows/inventory.flow');

/**
 * Regression Test: Inventory modal pre-fills selling + actual price from product creation
 * 
 * Flow:
 * 1. Navigate to home
 * 2. Create a standard product with specific selling and actual prices
 * 3. Open inventory for the newly created product
 * 4. Verify that "Add Selling Location" modal pre-fills the correct prices
 * 5. Complete inventory addition and verify success toast
 */

test('Inventory modal pre-fills selling + actual price from product creation', async ({ page }) => {
    test.setTimeout(150000); // 150 seconds

    // Step 1: Navigate to home page
    console.log('Step 1: Navigating to home page...');
    await gotoHome(page);

    // Step 2: Create a product with specific prices
    const testSellingPrice = '499';
    const testActualPrice = '999';

    console.log('\nStep 2: Creating product with specific prices...');
    const product = await createProduct(page, {
        productType: 'standard',
        sellingPrice: testSellingPrice,
        actualPrice: testActualPrice
    });
    console.log(`   ✓ Product created: ${product.productName}`);
    console.log(`   ✓ Selling Price set: ${product.sellingPrice}`);
    console.log(`   ✓ Actual Price set: ${product.actualPrice}`);

    // Step 3: Add inventory and verify pre-filled prices
    console.log('\nStep 3: Verifying pre-filled prices in inventory modal...');
    await addInventorySingleLocation(page, {
        locationName: 'Test temporal (HS-48813)',
        qty: 10,
        expectedPrices: {
            sellingPrice: product.sellingPrice,
            actualPrice: product.actualPrice
        }
    });

    console.log('\n✓ Regression Test PASSED: Inventory modal correctly pre-filled prices.');
});
