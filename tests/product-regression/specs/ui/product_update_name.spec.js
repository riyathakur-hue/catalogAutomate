// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoHome } = require('../../flows/common.flow');
const { createProduct, updateProductName } = require('../../flows/product.flow');

/**
 * TC 1572: Update Product Name - Regression Test
 * 
 * This test creates a new product and updates its name by appending " edit".
 * Verifies that the product is saved successfully with a toast message.
 */

test('TC 1572: update product name', async ({ page }) => {
    test.setTimeout(120000); // Set timeout to 120 seconds

    // Step 1: Navigate to home page
    console.log('Step 1: Navigating to home page...');
    await gotoHome(page);

    // Step 2: Create a new product
    console.log('\nStep 2: Creating new product...');
    const product = await createProduct(page, {
        department: 'Electronics',
        category: 'Air Coolers'
    });
    console.log(`   ✓ Product created: ${product.productName}`);

    // Step 3: Update product name by appending " edit"
    console.log('\nStep 3: Updating product name...');
    const newProductName = product.productName + ' edit';
    await updateProductName(page, {
        productName: product.productName,
        newName: newProductName
    });

    console.log('\n✓ TC 1572 Complete! Product name updated successfully.');
    console.log(`   Original Name: ${product.productName}`);
    console.log(`   Updated Name: ${newProductName}`);
});
