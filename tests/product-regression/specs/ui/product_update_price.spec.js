// @ts-check
const { test } = require('@playwright/test');
const { gotoHome } = require('../../flows/common.flow');
const { createProduct, updateSizePricing } = require('../../flows/product.flow');

/**
 * TC 1573: Update Product Selling & Actual Price – Regression Test
 *
 * Creates a new product, opens the first size's Edit modal,
 * randomizes selling/actual prices (sellingPrice < actualPrice),
 * saves the modal, then saves the product and asserts redirect to listing.
 */

test('TC 1573: update product size selling and actual price', async ({ page }) => {
    test.setTimeout(120000);

    console.log('Step 1: Navigating to home page...');
    await gotoHome(page);

    console.log('\nStep 2: Creating new product...');
    const product = await createProduct(page, {
        department: 'Electronics',
        category: 'Air Coolers'
    });
    console.log(`   ✓ Product created: ${product.productName}`);

    console.log('\nStep 3: Updating size pricing...');
    await updateSizePricing(page, { productName: product.productName });

    console.log('\n✓ TC 1573 Complete! Size pricing updated successfully.');
    console.log(`   Product: ${product.productName}`);
});
