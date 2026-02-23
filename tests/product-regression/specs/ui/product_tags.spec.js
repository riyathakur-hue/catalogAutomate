// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoHome, openProductFromList } = require('../../flows/common.flow');
const {
  createProduct,
  addNewProductTag,
  addExistingProductTag,
  removeProductTag,
} = require('../../flows/product.flow');

/**
 * TC: Product Tags CRUD
 *
 * Flow:
 * 1. Create a product (no tags initially)
 * 2. [CREATE - new]      Add a brand-new tag 'tag<random1>'         → verify chip → save
 * 3. [READ]              Re-open product                            → verify chip 'tag<random1>' present
 * 4. [CREATE - existing] Select an existing tag 'DE' from dropdown  → verify chip → save
 * 5. [UPDATE]            Remove 'tag<random1>'                      → add 'tag<random2>' → save
 * 6. [DELETE]            Remove 'tag<random2>'                      → save
 * 7. [VERIFY DELETE]     Re-open product                           → verify 'tag<random2>' NOT present
 */

test('TC: product tag CRUD', async ({ page }) => {
  test.setTimeout(600000);

  const tagName1 = `tag${Math.floor(100000 + Math.random() * 900000)}`;
  const tagName2 = `tag${Math.floor(100000 + Math.random() * 900000)}`;
  const existingTag = 'DE';

  // Step 1: Navigate to home
  console.log('Step 1: Navigating to home page...');
  await gotoHome(page);

  // Step 2: Create product
  console.log('\nStep 2: Creating product for tag CRUD test...');
  const product = await createProduct(page, {});
  console.log(`   ✓ Product created: ${product.productName}`);

  // Step 3 [CREATE - new tag]
  console.log(`\nStep 3 [CREATE]: Adding new tag "${tagName1}"...`);
  await addNewProductTag(page, { productName: product.productName, tagName: tagName1 });

  // Step 4 [READ]
  console.log(`\nStep 4 [READ]: Re-opening product to verify tag "${tagName1}" persists...`);
  await openProductFromList(page, product.productName);
  const chip1 = page.locator('.chip-container').filter({ hasText: tagName1 }).first();
  await expect(chip1).toBeVisible({ timeout: 10000 });
  console.log(`   ✓ Tag "${tagName1}" is visible after re-open`);

  // Step 5 [CREATE - existing tag from dropdown]
  console.log(`\nStep 5 [CREATE existing]: Adding existing tag "${existingTag}" from dropdown...`);
  await addExistingProductTag(page, { productName: product.productName, tagName: existingTag });

  // Step 6 [UPDATE]: remove tagName1, add tagName2
  console.log(`\nStep 6 [UPDATE]: Replacing "${tagName1}" with "${tagName2}"...`);
  await removeProductTag(page, { productName: product.productName, tagName: tagName1 });
  await addNewProductTag(page, { productName: product.productName, tagName: tagName2 });

  // Step 7 [DELETE]: remove tagName2
  console.log(`\nStep 7 [DELETE]: Removing tag "${tagName2}"...`);
  await removeProductTag(page, { productName: product.productName, tagName: tagName2 });

  // Step 8 [VERIFY DELETE]
  console.log(`\nStep 8 [VERIFY DELETE]: Confirming "${tagName2}" is gone...`);
  await openProductFromList(page, product.productName);
  const chip2 = page.locator('.chip-container').filter({ hasText: tagName2 }).first();
  await expect(chip2).not.toBeVisible({ timeout: 5000 });
  console.log(`   ✓ Tag "${tagName2}" is no longer present`);

  console.log('\n✓ TC: product tag CRUD complete!');
  console.log(`   Product: ${product.productName}`);
  console.log(`   New tag 1: ${tagName1} (created → read → updated/removed)`);
  console.log(`   New tag 2: ${tagName2} (created → deleted → verified gone)`);
  console.log(`   Existing tag used: ${existingTag} (selected from dropdown)`);
});
