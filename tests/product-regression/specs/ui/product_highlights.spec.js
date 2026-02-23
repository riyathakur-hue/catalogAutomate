// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoHome, openProductFromList } = require('../../flows/common.flow');
const {
  createProduct,
  editProductHighlights,
  deleteProductHighlights,
} = require('../../flows/product.flow');

/**
 * TC: Product Highlights CRUD
 *
 * Flow:
 * 1. Create a product with 4 highlights 'highlight-<random>' filled during creation → save
 * 2. [READ]         Re-open product                           → verify all 4 inputs persist
 * 3. [EDIT]         Append '-edit' to every highlight         → save
 * 4. [READ]         Re-open product                           → verify edited values persist
 * 5. [DELETE]       Delete all highlights (rows 1-3 via remove button,
 *                   row 0 cleared since its delete is disabled) → save
 * 6. [VERIFY DELETE] Re-open product                          → verify only 1 empty row remains
 */

test('TC: product highlights CRUD', async ({ page }) => {
  test.setTimeout(600000);

  const highlights = Array.from(
    { length: 4 },
    () => `highlight-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const editedHighlights = highlights.map((h) => `${h}-edit`);

  // ── Step 1: Create product with highlights filled during creation ─────────
  console.log('Step 1: Navigating to home page...');
  await gotoHome(page);

  console.log('\nStep 2: Creating product with 4 highlights...');
  highlights.forEach((h, i) => console.log(`   Highlight ${i + 1}: "${h}"`));
  const product = await createProduct(page, { highlights });
  console.log(`   ✓ Product created: ${product.productName}`);

  // ── Step 2 [READ]: Verify highlights persisted after creation ─────────────
  console.log('\nStep 3 [READ]: Re-opening product to verify highlights persist...');
  await openProductFromList(page, product.productName);

  const highlightsSection = page.locator('.highlights-container').first();
  await highlightsSection.waitFor({ state: 'visible', timeout: 10000 });
  await highlightsSection.scrollIntoViewIfNeeded();

  for (let i = 0; i < highlights.length; i++) {
    const input = page.locator(`input#productHighlights_${i}`).first();
    await expect(input).toHaveValue(highlights[i], { timeout: 10000 });
    console.log(`   ✓ Highlight ${i}: "${highlights[i]}" verified`);
  }

  // ── Step 3 [EDIT]: Append '-edit' to every highlight ─────────────────────
  console.log('\nStep 4 [EDIT]: Appending "-edit" to all highlights...');
  const edits = highlights.map((_, i) => ({ index: i, appendText: '-edit' }));
  await editProductHighlights(page, { productName: product.productName, edits });

  // ── Step 4 [READ]: Verify edits persisted ────────────────────────────────
  console.log('\nStep 5 [READ]: Re-opening product to verify edited highlights persist...');
  await openProductFromList(page, product.productName);

  const highlightsSectionAfterEdit = page.locator('.highlights-container').first();
  await highlightsSectionAfterEdit.waitFor({ state: 'visible', timeout: 10000 });
  await highlightsSectionAfterEdit.scrollIntoViewIfNeeded();

  for (let i = 0; i < editedHighlights.length; i++) {
    const input = page.locator(`input#productHighlights_${i}`).first();
    await expect(input).toHaveValue(editedHighlights[i], { timeout: 10000 });
    console.log(`   ✓ Highlight ${i}: "${editedHighlights[i]}" verified`);
  }

  // ── Step 5 [DELETE]: Delete all highlights ───────────────────────────────
  console.log('\nStep 6 [DELETE]: Deleting all highlights...');
  await deleteProductHighlights(page, { productName: product.productName });

  // ── Step 6 [VERIFY DELETE]: Only static empty row should remain ───────────
  console.log('\nStep 7 [VERIFY DELETE]: Confirming highlights are deleted...');
  await openProductFromList(page, product.productName);

  const highlightsSectionAfterDelete = page.locator('.highlights-container').first();
  await highlightsSectionAfterDelete.waitFor({ state: 'visible', timeout: 10000 });
  await highlightsSectionAfterDelete.scrollIntoViewIfNeeded();

  // After deletion only the static first row remains — it must be empty
  const firstInput = page.locator('input#productHighlights_0').first();
  await expect(firstInput).toHaveValue('', { timeout: 10000 });
  console.log('   ✓ First (static) highlight input is empty');

  // No additional rows should exist
  const allInputs = page.locator('input[id^="productHighlights_"]');
  await expect(allInputs).toHaveCount(1, { timeout: 10000 });
  console.log('   ✓ Only 1 highlight row remains (the static first row)');

  console.log('\n✓ TC: product highlights CRUD complete!');
  console.log(`   Product: ${product.productName}`);
  highlights.forEach((h, i) =>
    console.log(`   Highlight ${i + 1}: "${h}" → "${h}-edit" → deleted`)
  );
});
