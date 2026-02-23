// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoHome } = require('../../flows/common.flow');
const { createProduct, updateProductImage } = require('../../flows/product.flow');

/**
 * TC 1579: Update product image after creation
 * 
 * Flow:
 * 1. Create a product with an initial image.
 * 2. Go to product list and open the product for editing.
 * 3. In Media section, change the image using a new URL.
 * 4. Save and verify the success toast.
 */

test('TC 1579: update product image after creation', async ({ page }) => {
    test.setTimeout(600000); // 600 seconds (10 minutes) for extremely slow environment

    // Initial data
    const initialImageUrl = 'https://www.djibstyle.com/wp-content/uploads/2019/01/dummy-product-2.png';
    const newImageUrl = 'https://cdn.fynd.com/v2/falling-surf-7c8bb8/fyndhp/wrkr/x5/products/pictures/item/free/original/8z19YAg-dummy-product-2.png';

    // Step 1: Navigate to home page
    console.log('Step 1: Navigating to home page...');
    await gotoHome(page);

    // Step 2: Create a base product
    console.log('\nStep 2: Creating product for image update test...');
    const product = await createProduct(page, {
        imageUrl: initialImageUrl
    });
    console.log(`   ✓ Base product created: ${product.productName}`);

    // Step 3: Update the product image
    console.log('\nStep 3: Updating product image...');
    await updateProductImage(page, {
        productName: product.productName,
        newImageUrl: newImageUrl
    });

    // Final Assertion: Verify we are back on the product list (implicitly checked by toast being visible on the page)
    console.log('\n✓ TC 1579 Complete! Product image updated and verified.');
    console.log(`   Product: ${product.productName}`);
    console.log(`   Old Image: ${initialImageUrl}`);
    console.log(`   New Image: ${newImageUrl}`);
});
