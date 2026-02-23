// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoHome } = require('../../flows/common.flow');
const { createProduct } = require('../../flows/product.flow');
const { addInventorySingleLocation } = require('../../flows/inventory.flow');

/**
 * TC 1569: Set Product + Inventory - Regression Test
 * 
 * This test creates a new Set product and adds inventory to a selling location.
 * Set products have a different size modal flow with Set name, Quantity, and Auto button.
 */

test('TC 1569: create set product and add inventory', async ({ page }) => {
    test.setTimeout(120000); // Set timeout to 120 seconds

    // Step 1: Navigate to home page
    console.log('Step 1: Navigating to home page...');
    await gotoHome(page);

    // Step 2: Create a Set product
    console.log('\nStep 2: Creating Set product...');
    const product = await createProduct(page, {
        productType: 'set',
        department: 'Electronics',
        category: 'Air Coolers',
        setName: 'S',
        setQuantity: 3
    });
    console.log(`   ✓ Set product created: ${product.productName}`);

    // Step 3: Verify product appears in list
    console.log('\nStep 3: Verifying product in list...');
    const productInList = await page.getByText(product.productName).first();
    await expect(productInList).toBeVisible();
    console.log(`   ✓ Product "${product.productName}" found in product list!`);

    // Step 4: Add inventory to selling location
    console.log('\nStep 4: Adding inventory...');
    await addInventorySingleLocation(page, {
        locationName: 'Test temporal (HS-48813)',
        qty: 100
    });

    console.log('\n✓ TC 1569 Complete! Set product created and inventory added.');
    console.log(`   Product Name: ${product.productName}`);
    console.log(`   Item Code: ${product.itemCode}`);
    console.log(`   SKU: ${product.sku}`);
    console.log(`   Set Configuration: ${product.setName || 'S'} x ${product.setQuantity || 3}`);
});
