// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoHome } = require('../../flows/common.flow');
const { createProduct } = require('../../flows/product.flow');
const { addInventorySingleLocation } = require('../../flows/inventory.flow');

/**
 * TC 1570: Composite Product + Inventory - Regression Test
 * 
 * This test creates a new Composite product and adds inventory to a selling location.
 * Composite products follow a similar flow to Standard products but require selecting 
 * "Composite" from the Product Type dropdown.
 */

test('TC 1570: create composite product and add inventory', async ({ page }) => {
    test.setTimeout(120000); // Set timeout to 120 seconds

    // Step 1: Navigate to home page
    console.log('Step 1: Navigating to home page...');
    await gotoHome(page);

    // Step 2: Create a Composite product
    console.log('\nStep 2: Creating Composite product...');
    const product = await createProduct(page, {
        productType: 'composite',
        department: 'Electronics',
        category: 'Air Coolers'
    });
    console.log(`   ✓ Composite product created: ${product.productName}`);

    // Step 3: Verify product appears in list
    console.log('\nStep 3: Verifying product in list...');
    const productInList = await page.getByText(product.productName).first();
    await expect(productInList).toBeVisible();
    console.log(`   ✓ Product "${product.productName}" found in product list!`);

    // Step 4: Add inventory to selling location
    console.log('\nStep 4: Adding inventory...');
    await addInventorySingleLocation(page, {
        locationName: 'Test temporal (HS-48813)',
        qty: 150
    });

    console.log('\n✓ TC 1570 Complete! Composite product created and inventory added successfully.');
    console.log(`   Product Name: ${product.productName}`);
    console.log(`   Item Code: ${product.itemCode}`);
    console.log(`   SKU: ${product.sku}`);
});
