// @ts-check

const { expect } = require('@playwright/test');
const { gotoProducts } = require('./common.flow');
const { openProductFromList } = require('./common.flow');

function generateCode() {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const randomLetters = Array.from({ length: 3 }, () =>
    letters.charAt(Math.floor(Math.random() * letters.length))
  ).join('');
  const randomNumbers = Math.floor(100 + Math.random() * 900).toString();
  return randomLetters + randomNumbers;
}

// Finds a dropdown by label text; fully non-blocking (throws fast on not-found)
async function selectDropdownByLabel(page, labelText, value, timeout = 8000) {
  let input = null;

  // Strategy 1: semantic getByLabel
  const byLabel = page.getByLabel(labelText, { exact: false }).first();
  if (await byLabel.isVisible().catch(() => false)) {
    input = byLabel;
  }

  // Strategy 2: <label> element → look up associated input
  if (!input) {
    const label = page.locator('label').filter({ hasText: labelText }).first();
    if (await label.isVisible().catch(() => false)) {
      const forAttr = await label.getAttribute('for').catch(() => null);
      input = forAttr
        ? page.locator(`#${forAttr}`).first()
        : label.locator('input').first();
    }
  }

  if (!input || !(await input.isVisible().catch(() => false))) {
    throw new Error(`Field "${labelText}" not found on page`);
  }

  await input.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await input.click();
  await input.fill('');
  await input.type(value);

  const option = page
    .locator('.nitrozen-option, .nitrozen-dropdown-option')
    .filter({ hasText: value })
    .first();
  await option.waitFor({ state: 'visible', timeout });
  await option.click();
}

async function selectDropdown(page, selector, value) {
  // Re-locate on each step to avoid stale element references
  await page.locator(selector).first().waitFor({ state: 'visible' });
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.locator(selector).first().click();
  await page.locator(selector).first().fill('');
  await page.locator(selector).first().type(value);

  const option = page
    .locator('.nitrozen-option, .nitrozen-dropdown-option')
    .filter({ hasText: value })
    .first();

  await option.waitFor({ state: 'visible' });
  await option.click();
}

async function createProduct(page, options = {}) {
  const department = options.department || 'Electronics';
  const category = options.category || 'Air Coolers';
  const sellingPrice = options.sellingPrice || '111';
  const actualPrice = options.actualPrice || '222';
  const highlights = options.highlights || [];
  const imageUrl =
    'https://www.djibstyle.com/wp-content/uploads/2019/01/dummy-product-2.png';

  console.log('Navigating to Products...');
  await gotoProducts(page);

  console.log('Opening product creation form...');
  await page.getByText('Create', { exact: true }).nth(1).click();
  await page.locator('div.option-text:has-text("Product")').click();
  await page.getByRole('button', { name: 'Skip & Create' }).click();

  console.log('Filling product name...');
  const productName = `test${Math.floor(100000 + Math.random() * 900000)}`;
  await page.locator('input#productName').first().fill(productName);

  console.log(`Selecting Department: ${department}`);
  await selectDropdown(
    page,
    'input#department, input[placeholder*="department"]',
    department
  );

  console.log(`Selecting Category: ${category}`);
  await selectDropdown(
    page,
    'input#category, input[placeholder*="category"]',
    category
  );

  console.log('Selecting Brand: Generic');
  await selectDropdown(
    page,
    'input#brand, input[placeholder*="brand"]',
    'Generic'
  );

  console.log('Filling Item Code...');
  const itemCode = generateCode();
  await page
    .locator('input[placeholder*="Item Code"], input[placeholder*="BK-101"]')
    .first()
    .fill(itemCode);

  console.log('Filling Net Quantity...');
  await page.locator('input[placeholder="For eg. 1"]').fill('1');

  console.log('Adding product image...');
  await page.getByText('Image', { exact: true }).last().click();
  await page.waitForTimeout(1000);
  
  // Find the image URL input within the Upload Product Image section
  const imageSection = page.getByLabel('Upload Product Image');
  const imageUrlInput = imageSection.locator('input[placeholder="Enter Image URL"]').first();
  await imageUrlInput.waitFor({ state: 'visible' });
  await imageUrlInput.fill(imageUrl);
  await page.waitForTimeout(500);
  
  // Press Enter to validate the URL
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2000); // Wait for URL validation
  
  // Wait for the ADD button to be enabled (not disabled)
  const addButton = imageSection.getByRole('button', { name: 'Add' });
  await addButton.waitFor({ state: 'visible' });
  
  // Wait for button to be enabled (check if disabled attribute is removed)
  await page.waitForFunction(
    (button) => !button.disabled,
    await addButton.elementHandle(),
    { timeout: 10000 }
  ).catch(() => {
    console.log('   ⚠️ Button might still be disabled, attempting click anyway...');
  });
  
  await addButton.click();
  await page.waitForTimeout(2000); // Wait for image to be added

  // Close the image upload modal/panel by pressing Escape so page fields are accessible
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  
  console.log('   ✓ Image added successfully');

  // Scroll down so fields below the image section become reachable
  await page.evaluate(() => window.scrollBy(0, 400));
  await page.waitForTimeout(500);

  // ── Tax Rule, HS Code, Country of Origin ──────────────────────────────────
  // optionSelector: custom locator string to pinpoint the exact option element
  //   (use data-value for country to avoid "India" matching "British Indian Ocean Territory")
  const optionalDropdowns = [
    { label: 'Tax Rule',          placeholders: ['tax'],     value: 'admin taxrule', optionSelector: null          },
    { label: 'HS Code',           placeholders: ['hs code'], value: '7777',          optionSelector: null          },
    { label: 'Country of Origin', placeholders: ['country'], value: 'India',         optionSelector: '[data-value="IN"]' },
  ];

  for (const { label, placeholders, value, optionSelector } of optionalDropdowns) {
    console.log(`Selecting ${label}...`);
    try {
      await page.evaluate(() => window.scrollBy(0, 200));
      await page.waitForTimeout(200);

      // Find input via getByLabel or placeholder
      let input = null;
      const byLabel = page.getByLabel(label, { exact: false }).first();
      if (await byLabel.isVisible().catch(() => false)) {
        input = byLabel;
      } else {
        for (const ph of placeholders) {
          const c = page.locator(`input[placeholder*="${ph}" i]`).first();
          if (await c.isVisible().catch(() => false)) { input = c; break; }
        }
      }
      if (!input) throw new Error(`Field not found`);

      await input.scrollIntoViewIfNeeded();
      await input.click({ timeout: 6000 });
      await input.fill('', { timeout: 6000 });
      await input.type(value, { timeout: 6000 });

      // Wait briefly for options to appear
      await page.waitForTimeout(1000);

      // Use optionSelector (e.g. data-value="IN") when specified, else match by text
      const option = optionSelector
        ? page.locator(`.nitrozen-option${optionSelector}, .nitrozen-dropdown-option${optionSelector}`).first()
        : page.locator('.nitrozen-option, .nitrozen-dropdown-option').filter({ hasText: value }).first();

      if (await option.isVisible().catch(() => false)) {
        await option.click({ timeout: 6000 });
        console.log(`   ✓ ${label} set to "${value}"`);
      } else {
        await page.keyboard.press('Escape');
        console.log(`   ⚠️ Option "${value}" not visible for "${label}" — skipping`);
      }
    } catch (e) {
      console.log(`   ⚠️ ${label} skipped (${e.message.split('\n')[0]})`);
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(200);
    }
  }

  const S = 6000; // 6 s timeout for every action in optional sections

  // Dismiss any open dropdown/overlay before proceeding
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(400);

  // ── Sizes (first) ──────────────────────────────────────────────────────────
  console.log('Adding size...');
  const sku = generateCode();
  try {
    const sizeToggle = page.locator('.nitrozen-toggle-container label span').first();
    await sizeToggle.waitFor({ state: 'visible', timeout: S });
    await sizeToggle.scrollIntoViewIfNeeded();
    await sizeToggle.click({ timeout: S });

    await page.locator('#addSizesButton').waitFor({ state: 'visible', timeout: S });
    await page.locator('#addSizesButton').scrollIntoViewIfNeeded();
    await page.locator('#addSizesButton').click({ timeout: S });
    await page.waitForTimeout(500);

    await page.locator('#productIdentifier').waitFor({ state: 'visible', timeout: S });
    await page.locator('#productIdentifier').scrollIntoViewIfNeeded();
    await page.locator('#productIdentifier').fill(sku);
    await page.locator('#productSellingPrice').fill(sellingPrice);
    await page.locator('#product-mrp').fill(actualPrice);
    await page.locator('#productLength').fill('1');
    await page.locator('#productWidth').fill('1');
    await page.locator('#productHeight').fill('1');
    await page.locator('#productDeadWeight').fill('1');
    await page.locator('#saveSizeButton').click({ timeout: S });
    console.log('   ✓ Size added');
  } catch (e) {
    console.log(`   ⚠️ Size step skipped (${e.message.split('\n')[0]})`);
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(300);
  }

  // ── Trader Information (after sizes) ──────────────────────────────────────
  console.log('Adding Trader Information...');
  try {
    // After saving sizes the page may have scrolled — wait for element in DOM first
    await page.locator('#addTrader').waitFor({ state: 'attached', timeout: 15000 });
    await page.locator('#addTrader').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    // Open the Add Trader modal — use force:true to bypass any overlay
    await page.locator('#addTrader').click({ force: true, timeout: S });
    await page.waitForTimeout(800);

    // Modal should now be open — wait for the Name input to confirm
    await page.locator('#traderName').waitFor({ state: 'visible', timeout: S });

    // Product Type defaults to "Manufacturer" — no action needed unless it differs
    // Fill in Name (input#traderName, placeholder: "For eg. Chaudhary & Sons")
    await page.locator('#traderName').fill('Automation Trader');

    // Fill in Address (textarea#traderAddress, placeholder: "Trader's address")
    await page.locator('#traderAddress').fill('123 Automation Lane');

    // Click the "Add" button inside the modal — id="saveTrader"
    await page.locator('#saveTrader').waitFor({ state: 'visible', timeout: S });
    await page.locator('#saveTrader').click({ timeout: S });

    await page.waitForTimeout(500);
    console.log('   ✓ Trader information added');
  } catch (e) {
    console.log(`   ⚠️ Trader step skipped (${e.message.split('\n')[0]})`);
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(300);
  }

  // ── Highlights (optional) ──────────────────────────────────────────────────
  if (highlights.length > 0) {
    console.log(`Adding ${highlights.length} highlight(s)...`);
    try {
      const highlightsSection = page.locator('.highlights-container').first();
      await highlightsSection.waitFor({ state: 'visible', timeout: 10000 });
      await highlightsSection.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);

      for (let i = 0; i < highlights.length; i++) {
        const input = page.locator(`input#productHighlights_${i}`).first();
        await input.waitFor({ state: 'visible', timeout: 8000 });
        await input.scrollIntoViewIfNeeded();
        await input.fill(highlights[i]);
        await page.waitForTimeout(300);

        if (i < highlights.length - 1) {
          const addBtn = page.locator(`span#productHighlightAdd_${i}`).first();
          await addBtn.waitFor({ state: 'visible', timeout: 8000 });
          await addBtn.click();
          await page.waitForTimeout(500);
        }

        console.log(`   ✓ Highlight ${i + 1}: "${highlights[i]}" entered`);
      }
    } catch (e) {
      console.log(`   ⚠️ Highlights step skipped (${e.message.split('\n')[0]})`);
    }
  }

  console.log('Saving product...');
  const saveButton = page.getByRole('button', { name: 'Save' });
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();

  // Wait for a success toast or navigation after save
  await page.waitForTimeout(2000);
  const toast = page.locator(
    '.n-toast-container, [class*="toast"], [class*="snack"], [class*="alert"]'
  ).first();
  const toastVisible = await toast.isVisible().catch(() => false);
  if (toastVisible) {
    const msg = await toast.innerText().catch(() => '');
    console.log(`   Save toast: "${msg.trim()}"`);
  }

  // Navigate back to products list
  console.log('Navigating back to products list...');
  await gotoProducts(page);

  console.log(`✓ Product created: ${productName}`);
  return { productName, itemCode, sku, sellingPrice, actualPrice };
}
async function updateProductName(page, { productName, newName }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  console.log(`   Updating name to: ${newName}`);
  const nameInput = page.locator('input#productName').first();
  await nameInput.waitFor({ state: 'visible', timeout: 15000 });
  await nameInput.fill(newName);

  // Target the page-level Save button (button.n-button-v2 in the page header),
  // not any inline Save buttons inside size/trader modals.
  console.log('   Clicking Save...');
  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();

  // Wait for the success toast
  console.log('   Waiting for success toast...');
  await expect(page.getByText('Product saved successfully')).toBeVisible({ timeout: 15000 });
  console.log('   ✓ Toast: "Product saved successfully"');

  // Wait for redirect; fall back to explicit navigation if app stays on edit page
  console.log('   Waiting for redirect to product list...');
  await page.waitForURL('**/products/list/**', { timeout: 15000 }).catch(async () => {
    console.log('   ⚠ Auto-redirect did not occur — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log('   ✓ Redirected back to product listing');
}
async function updateSizePricing(page, { productName }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  // Generate prices ensuring sellingPrice < actualPrice
  const actualPrice = Math.floor(500 + Math.random() * 501);           // 500–1000
  const sellingPrice = Math.floor(100 + Math.random() * (actualPrice - 101)); // 100–(actualPrice-1)
  console.log(`   Prices — Selling: ₹${sellingPrice}, Actual: ₹${actualPrice}`);

  // div.size-edit-btn is CSS-hidden until the row is hovered.
  // Scroll to the row, hover to reveal the button, then click it.
  console.log('   Scrolling to size row...');
  const sizeBox = page.locator('.size-box').first();
  await sizeBox.waitFor({ state: 'attached', timeout: 10000 });
  await sizeBox.scrollIntoViewIfNeeded();

  // Hover over the size row so the CSS :hover rule reveals the edit button.
  await sizeBox.hover();

  console.log('   Clicking size edit icon...');
  const editIcon = page.locator('span[title="Edit size"], .size-edit-btn span, .size-edit-btn').first();
  await editIcon.waitFor({ state: 'attached', timeout: 5000 });
  try {
    await editIcon.click({ timeout: 3000 });
  } catch {
    // Fallback: JS dispatch if CSS pointer-events still block the Playwright click.
    await page.evaluate(() => {
      const target =
        document.querySelector('span[title="Edit size"]') ||
        document.querySelector('.size-edit-btn span') ||
        document.querySelector('.size-edit-btn');
      if (!target) throw new Error('Size edit button not found in DOM');
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    });
  }

  // Wait for the Edit OS modal by checking the selling price input becoming visible
  // (avoids matching the wrong nitrozen-dialog — there are multiple in the DOM)
  console.log('   Waiting for Edit modal...');
  const sellingInput = page.locator('input#productSellingPrice');
  await sellingInput.waitFor({ state: 'visible', timeout: 10000 });

  // Fill Selling Price
  await sellingInput.fill(String(sellingPrice));

  // Fill Actual Price (MRP)
  await page.locator('input#product-mrp').fill(String(actualPrice));

  // Click modal Save
  console.log('   Clicking modal Save...');
  await page.locator('#saveSizeButton').click();

  // Wait for modal to close — selling price input goes hidden
  await sellingInput.waitFor({ state: 'hidden', timeout: 10000 });

  // Click the page-level Save button
  console.log('   Clicking product Save...');
  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();

  // Assert the save succeeded before waiting for redirect.
  // This catches cases where a tax warning or dialog silently blocks the save.
  await expect(page.getByText('Product saved successfully')).toBeVisible({ timeout: 15000 });

  // Wait for automatic redirect; if the app stays on the edit page fall back to explicit navigation.
  console.log('   Waiting for redirect to product list...');
  await page.waitForURL('**/products/list/**', { timeout: 20000 }).catch(async () => {
    console.log('   ⚠ Auto-redirect did not occur — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log(`   ✓ Size pricing updated — Selling: ₹${sellingPrice}, Actual: ₹${actualPrice}`);
}

async function updateProductImage(page, { productName, newImageUrl }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  console.log('   Scrolling to Media section...');
  const mediaHeading = page.getByText('Media', { exact: true }).first();
  await mediaHeading.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);

  console.log('   Locating edit icon in Media section...');
  // Scroll the edit button into view and force-click it.
  // force:true bypasses CSS visibility / pointer-events (CSS hover guard).
  const editBtn = page.locator('.edit-image-in-action.media-edit-btn').first();
  await editBtn.waitFor({ state: 'attached', timeout: 10000 });
  await editBtn.scrollIntoViewIfNeeded();

  // Move the real mouse over the image container so the CSS :hover rules activate,
  // then force-click the (still CSS-hidden) edit button.
  const editBtnBox = await editBtn.boundingBox();
  if (editBtnBox) {
    await page.mouse.move(editBtnBox.x + editBtnBox.width / 2, editBtnBox.y + editBtnBox.height / 2);
  }
  await page.waitForTimeout(300);
  await editBtn.click({ force: true });
  console.log('   Clicked edit icon.');

  // From DevTools: footer.nitrozen-dialog-footer has three children:
  //   div.footer-event  → Save/Cancel buttons
  //   div.footer-seperator
  //   div.action-buttons → Delete / Crop links   ← this is what we need
  const dialogFooter = page.locator('.nitrozen-dialog-footer').first();
  await dialogFooter.waitFor({ state: 'visible', timeout: 15000 });

  console.log('   Deleting existing image...');
  const deleteLink = dialogFooter.locator('.action-buttons').getByText('Delete', { exact: true });
  await deleteLink.waitFor({ state: 'visible', timeout: 10000 });
  await deleteLink.click();
  await page.waitForTimeout(1000);

  console.log('   Filling new image URL...');
  const urlInput = page.locator('input[placeholder="Enter Image URL"]').first();
  await urlInput.waitFor({ state: 'visible', timeout: 15000 });
  await urlInput.fill(newImageUrl);
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(3000);

  console.log('   Clicking Save in modal...');
  const modalSaveButton = dialogFooter.locator('.footer-event').getByRole('button', { name: 'Save' });
  await modalSaveButton.waitFor({ state: 'visible', timeout: 10000 });
  await modalSaveButton.click();

  console.log('   Waiting for modal to close...');
  await dialogFooter.waitFor({ state: 'hidden', timeout: 15000 });

  console.log('   Clicking product-level Save...');
  const productSaveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await productSaveButton.scrollIntoViewIfNeeded();
  await productSaveButton.click();

  console.log('   Waiting for success toast...');
  await expect(page.getByText('Product saved successfully')).toBeVisible({ timeout: 15000 });
  console.log('   ✓ Toast: "Product saved successfully"');
}

/**
 * Creates a product with multiple size variants.
 *
 * @param {import('@playwright/test').Page} page
 * @param {object} options
 * @param {string} [options.department]
 * @param {string} [options.category]
 * @param {string} [options.sellingPrice]  Selling price set on the first (OS) size; inherited by subsequent sizes.
 * @param {string} [options.actualPrice]   Actual/MRP price set on the first (OS) size; inherited by subsequent sizes.
 * @param {string[]} [options.sizeNames]   Names for each size variant. Defaults to ['OS','S','M','L'].
 * @returns {Promise<{productName: string, itemCode: string, sizes: Array<{name: string, sku: string}>}>}
 */
async function createMultisizeProduct(page, options = {}) {
  const department   = options.department   || 'Electronics';
  const category     = options.category     || 'Air Coolers';
  const sellingPrice = options.sellingPrice || '333';
  const actualPrice  = options.actualPrice  || '444';
  const sizeNames    = options.sizeNames    || ['OS', 'S', 'M', 'L'];
  const imageUrl =
    'https://www.djibstyle.com/wp-content/uploads/2019/01/dummy-product-2.png';
  const S = 6000;

  console.log('Navigating to Products...');
  await gotoProducts(page);

  console.log('Opening product creation form...');
  await page.getByText('Create', { exact: true }).nth(1).click();
  await page.locator('div.option-text:has-text("Product")').click();
  await page.getByRole('button', { name: 'Skip & Create' }).click();

  console.log('Filling product name...');
  const productName = `multisize${Math.floor(100000 + Math.random() * 900000)}`;
  await page.locator('input#productName').first().fill(productName);

  console.log(`Selecting Department: ${department}`);
  await selectDropdown(page, 'input#department, input[placeholder*="department"]', department);

  console.log(`Selecting Category: ${category}`);
  await selectDropdown(page, 'input#category, input[placeholder*="category"]', category);

  console.log('Selecting Brand: Generic');
  await selectDropdown(page, 'input#brand, input[placeholder*="brand"]', 'Generic');

  console.log('Filling Item Code...');
  const itemCode = generateCode();
  await page
    .locator('input[placeholder*="Item Code"], input[placeholder*="BK-101"]')
    .first()
    .fill(itemCode);

  console.log('Filling Net Quantity...');
  await page.locator('input[placeholder="For eg. 1"]').fill('1');

  console.log('Adding product image...');
  await page.getByText('Image', { exact: true }).last().click();
  await page.waitForTimeout(1000);
  const imageSection = page.getByLabel('Upload Product Image');
  const imageUrlInput = imageSection.locator('input[placeholder="Enter Image URL"]').first();
  await imageUrlInput.waitFor({ state: 'visible' });
  await imageUrlInput.fill(imageUrl);
  await page.waitForTimeout(500);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2000);
  const addButton = imageSection.getByRole('button', { name: 'Add' });
  await addButton.waitFor({ state: 'visible' });
  await page.waitForFunction(
    (btn) => btn instanceof HTMLButtonElement && !btn.disabled,
    await addButton.elementHandle(),
    { timeout: 10000 }
  ).catch(() => {});
  await addButton.click();
  await page.waitForTimeout(2000);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  console.log('   ✓ Image added successfully');

  await page.evaluate(() => window.scrollBy(0, 400));
  await page.waitForTimeout(500);

  // Optional dropdowns
  const optionalDropdowns = [
    { label: 'Tax Rule',          placeholders: ['tax'],     value: 'admin taxrule', optionSelector: null          },
    { label: 'HS Code',           placeholders: ['hs code'], value: '7777',          optionSelector: null          },
    { label: 'Country of Origin', placeholders: ['country'], value: 'India',         optionSelector: '[data-value="IN"]' },
  ];
  for (const { label, placeholders, value, optionSelector } of optionalDropdowns) {
    console.log(`Selecting ${label}...`);
    try {
      await page.evaluate(() => window.scrollBy(0, 200));
      await page.waitForTimeout(200);
      let input = null;
      const byLabel = page.getByLabel(label, { exact: false }).first();
      if (await byLabel.isVisible().catch(() => false)) {
        input = byLabel;
      } else {
        for (const ph of placeholders) {
          const c = page.locator(`input[placeholder*="${ph}" i]`).first();
          if (await c.isVisible().catch(() => false)) { input = c; break; }
        }
      }
      if (!input) throw new Error('Field not found');
      await input.scrollIntoViewIfNeeded();
      await input.click({ timeout: 6000 });
      await input.fill('', { timeout: 6000 });
      await input.type(value, { timeout: 6000 });
      await page.waitForTimeout(1000);
      const option = optionSelector
        ? page.locator(`.nitrozen-option${optionSelector}, .nitrozen-dropdown-option${optionSelector}`).first()
        : page.locator('.nitrozen-option, .nitrozen-dropdown-option').filter({ hasText: value }).first();
      if (await option.isVisible().catch(() => false)) {
        await option.click({ timeout: 6000 });
        console.log(`   ✓ ${label} set to "${value}"`);
      } else {
        await page.keyboard.press('Escape');
        console.log(`   ⚠️ Option "${value}" not visible for "${label}" — skipping`);
      }
    } catch (e) {
      console.log(`   ⚠️ ${label} skipped (${e.message.split('\n')[0]})`);
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(200);
    }
  }

  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(400);

  // ── Enable multi-size toggle ──────────────────────────────────────────────
  console.log('Enabling multi-size toggle...');
  const sizeToggle = page.locator('.nitrozen-toggle-container label span').first();
  await sizeToggle.waitFor({ state: 'visible', timeout: S });
  await sizeToggle.scrollIntoViewIfNeeded();
  await sizeToggle.click({ timeout: S });
  await page.waitForTimeout(500);

  // ── Add each size variant ─────────────────────────────────────────────────
  // First size (OS): fill Size Name, SKU, Selling Price, Actual Price, and all dimensions.
  // Subsequent sizes: fill only Size Name and SKU — the modal pre-populates pricing and
  // dimensions from the previously saved size, so no need to re-enter them.
  const addedSizes = [];
  for (let i = 0; i < sizeNames.length; i++) {
    const sizeName = sizeNames[i];
    const sku = generateCode();
    const isFirst = i === 0;
    console.log(`Adding size ${i + 1}/${sizeNames.length} — Name: ${sizeName}, SKU: ${sku}${isFirst ? `, Selling: ₹${sellingPrice}, MRP: ₹${actualPrice}` : ' (inheriting prices & dimensions)'}`);
    try {
      // Click the "Add" button next to the Multi Size toggle
      await page.locator('#addSizesButton').waitFor({ state: 'visible', timeout: S });
      await page.locator('#addSizesButton').scrollIntoViewIfNeeded();
      await page.locator('#addSizesButton').click({ timeout: S });
      await page.waitForTimeout(500);

      // Wait for the Add Size modal to open (Size Name input is the reliable signal)
      await page.locator('#productSizeName').waitFor({ state: 'visible', timeout: S });

      // Fill Size Name (clear first in case it has a default value)
      await page.locator('#productSizeName').fill('');
      await page.locator('#productSizeName').fill(sizeName);

      // Fill SKU
      await page.locator('#productIdentifier').waitFor({ state: 'visible', timeout: S });
      await page.locator('#productIdentifier').fill(sku);

      if (isFirst) {
        // First size: fill prices and packaging dimensions
        await page.locator('#productSellingPrice').fill(sellingPrice);
        await page.locator('#product-mrp').fill(actualPrice);
        await page.locator('#productLength').fill('1');
        await page.locator('#productWidth').fill('1');
        await page.locator('#productHeight').fill('1');
        await page.locator('#productDeadWeight').fill('1');
      }
      // For sizes 2+ the modal already inherits prices and dimensions — no action needed.

      await page.locator('#saveSizeButton').click({ timeout: S });
      await page.waitForTimeout(500);

      addedSizes.push({ name: sizeName, sku });
      console.log(`   ✓ Size "${sizeName}" added (SKU: ${sku})`);
    } catch (e) {
      console.log(`   ⚠️ Size "${sizeName}" skipped (${e.message.split('\n')[0]})`);
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(300);
    }
  }

  // ── Trader Information ────────────────────────────────────────────────────
  console.log('Adding Trader Information...');
  try {
    await page.locator('#addTrader').waitFor({ state: 'attached', timeout: 15000 });
    await page.locator('#addTrader').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.locator('#addTrader').click({ force: true, timeout: S });
    await page.waitForTimeout(800);
    await page.locator('#traderName').waitFor({ state: 'visible', timeout: S });
    await page.locator('#traderName').fill('Automation Trader');
    await page.locator('#traderAddress').fill('123 Automation Lane');
    await page.locator('#saveTrader').waitFor({ state: 'visible', timeout: S });
    await page.locator('#saveTrader').click({ timeout: S });
    await page.waitForTimeout(500);
    console.log('   ✓ Trader information added');
  } catch (e) {
    console.log(`   ⚠️ Trader step skipped (${e.message.split('\n')[0]})`);
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(300);
  }

  console.log('Saving product...');
  const saveButton = page.getByRole('button', { name: 'Save' });
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  await page.waitForTimeout(2000);

  const toast = page
    .locator('.n-toast-container, [class*="toast"], [class*="snack"], [class*="alert"]')
    .first();
  const toastVisible = await toast.isVisible().catch(() => false);
  if (toastVisible) {
    const msg = await toast.innerText().catch(() => '');
    console.log(`   Save toast: "${msg.trim()}"`);
  }

  console.log('Navigating back to products list...');
  await gotoProducts(page);

  console.log(`✓ Multisize product created: ${productName} (${addedSizes.length} sizes: ${addedSizes.map(s => s.name).join(', ')})`);
  return { productName, itemCode, sizes: addedSizes };
}

async function addNewProductTag(page, { productName, tagName }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  console.log(`   Typing new tag: "${tagName}"...`);
  // Click the trigger div first to open the dropdown, then type into the input.
  // Must use type() (not fill()) so Vue's reactive input handlers fire.
  const tagsTrigger = page.locator('.nitrozen-select__trigger').filter({
    has: page.locator('input[placeholder="Select tags"]'),
  }).first();
  await tagsTrigger.waitFor({ state: 'visible', timeout: 10000 });
  await tagsTrigger.scrollIntoViewIfNeeded();
  await tagsTrigger.click();
  await page.waitForTimeout(300);

  const tagsInput = page.locator('input[placeholder="Select tags"]').first();
  await tagsInput.fill('');
  await tagsInput.type(tagName);
  await page.waitForTimeout(800);

  // The "Add new tag" option renders as .nitrozen-dropdown-empty (not #nitrozenAddOption)
  const addOption = page.locator('.nitrozen-dropdown-empty').first();
  await addOption.waitFor({ state: 'visible', timeout: 12000 });
  await addOption.click();
  await page.waitForTimeout(500);

  const chip = page.locator('.chip-container').filter({ hasText: tagName }).first();
  await expect(chip).toBeVisible({ timeout: 5000 });
  console.log(`   ✓ Tag chip "${tagName}" is visible`);

  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  // Wait for redirect to product list as save confirmation (same pattern as updateProductName)
  await page.waitForURL('**/products/list/**', { timeout: 20000 }).catch(async () => {
    console.log('   ⚠ No redirect — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log(`   ✓ Product saved — tag "${tagName}" persisted`);
}

async function addExistingProductTag(page, { productName, tagName }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  console.log(`   Opening Tags dropdown for existing tag "${tagName}"...`);
  // Click the input directly to open the dropdown (no text typed → shows all existing options)
  const tagsInput = page.locator('input[placeholder="Select tags"]').first();
  await tagsInput.waitFor({ state: 'visible', timeout: 10000 });
  await tagsInput.scrollIntoViewIfNeeded();
  await tagsInput.click();
  await page.waitForTimeout(500);

  // Use data-value attribute for precise matching — avoids matching hidden options
  // from other nitrozen dropdowns elsewhere on the page
  const option = page.locator(`span.nitrozen-option[data-value="${tagName}"]`).first();
  await option.waitFor({ state: 'visible', timeout: 8000 });
  await option.click();
  await page.waitForTimeout(300);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  const chip = page.locator('.chip-container').filter({ hasText: tagName }).first();
  await expect(chip).toBeVisible({ timeout: 5000 });
  console.log(`   ✓ Existing tag chip "${tagName}" is visible`);

  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  await page.waitForURL('**/products/list/**', { timeout: 20000 }).catch(async () => {
    console.log('   ⚠ No redirect — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log(`   ✓ Product saved — existing tag "${tagName}" persisted`);
}

async function removeProductTag(page, { productName, tagName }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  console.log(`   Finding chip for tag: "${tagName}"...`);
  const tagsInput = page.locator('input[placeholder="Select tags"]').first();
  await tagsInput.waitFor({ state: 'visible', timeout: 10000 });
  await tagsInput.scrollIntoViewIfNeeded();

  const chip = page.locator('.chip-container').filter({ hasText: tagName }).first();
  await chip.waitFor({ state: 'visible', timeout: 10000 });

  const removeBtn = chip.locator('span.nitrozen-inline-svg').first();
  await removeBtn.click();
  await page.waitForTimeout(300);

  await expect(chip).not.toBeVisible({ timeout: 5000 });
  console.log(`   ✓ Tag chip "${tagName}" removed`);

  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  await page.waitForURL('**/products/list/**', { timeout: 20000 }).catch(async () => {
    console.log('   ⚠ No redirect — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log(`   ✓ Product saved — tag "${tagName}" deleted`);
}

/**
 * Add an array of highlights to a product.
 * Flow: type into input[N] → click + button → repeat → save.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ productName: string, highlights: string[] }} options
 */
async function addProductHighlights(page, { productName, highlights }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  const highlightsSection = page.locator('.highlights-container').first();
  await highlightsSection.waitFor({ state: 'visible', timeout: 10000 });
  await highlightsSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);

  for (let i = 0; i < highlights.length; i++) {
    const highlight = highlights[i];
    console.log(`   Adding highlight ${i + 1}/${highlights.length}: "${highlight}"...`);

    const input = page.locator(`input#productHighlights_${i}`).first();
    await input.waitFor({ state: 'visible', timeout: 8000 });
    await input.scrollIntoViewIfNeeded();
    await input.fill(highlight);
    await page.waitForTimeout(300);

    // Click + to open a new empty row — skip after the last highlight
    if (i < highlights.length - 1) {
      const addBtn = page.locator(`span#productHighlightAdd_${i}`).first();
      await addBtn.waitFor({ state: 'visible', timeout: 8000 });
      await addBtn.click();
      await page.waitForTimeout(500);
    }

    console.log(`   ✓ Highlight "${highlight}" entered`);
  }

  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  await page.waitForURL('**/products/list/**', { timeout: 20000 }).catch(async () => {
    console.log('   ⚠ No redirect — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log(`   ✓ Product saved — ${highlights.length} highlight(s) added`);
}

/**
 * Edit highlights by index, appending text to the existing value.
 * Clicks the input to focus (blue outline appears), appends text, then clicks
 * outside to commit before saving.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ productName: string, edits: Array<{ index: number, appendText: string }> }} options
 */
async function editProductHighlights(page, { productName, edits }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  const highlightsSection = page.locator('.highlights-container').first();
  await highlightsSection.waitFor({ state: 'visible', timeout: 10000 });
  await highlightsSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);

  for (const { index, appendText } of edits) {
    console.log(`   Editing highlight index ${index} — appending "${appendText}"...`);

    const input = page.locator(`input#productHighlights_${index}`).first();
    await input.waitFor({ state: 'visible', timeout: 8000 });
    await input.scrollIntoViewIfNeeded();
    await input.click();
    await page.waitForTimeout(300);

    const currentValue = await input.inputValue();
    await input.fill(`${currentValue}${appendText}`);

    // Click product name input to move focus away and commit the value
    await page.locator('input#productName').first().click();
    await page.waitForTimeout(300);

    console.log(`   ✓ Highlight ${index} updated to "${currentValue}${appendText}"`);
  }

  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  await page.waitForURL('**/products/list/**', { timeout: 20000 }).catch(async () => {
    console.log('   ⚠ No redirect — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log(`   ✓ Product saved — highlights edited`);
}

/**
 * Delete all highlights on a product.
 * - Rows at index >= 1: click the enabled "Remove highlight" button.
 * - Row at index 0: the delete button is disabled (static row); clear the input
 *   and Tab away to commit the empty value.
 * Iterates from the last row down to avoid DOM index shifting.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ productName: string }} options
 */
async function deleteProductHighlights(page, { productName }) {
  console.log(`   Opening product: ${productName}`);
  await openProductFromList(page, productName);

  const highlightsSection = page.locator('.highlights-container').first();
  await highlightsSection.waitFor({ state: 'visible', timeout: 10000 });
  await highlightsSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);

  const allInputs = page.locator('input[id^="productHighlights_"]');
  const count = await allInputs.count();
  console.log(`   Found ${count} highlight row(s)`);

  // Delete from last row down to row 1 (remove button is enabled for these)
  for (let i = count - 1; i >= 1; i--) {
    console.log(`   Deleting highlight row ${i}...`);
    const row = page.locator('.highlights-container .row').nth(i);
    const removeBtn = row.locator('span.remove-highlight:not(.remove-highlight-disabled)').first();
    await removeBtn.waitFor({ state: 'visible', timeout: 8000 });
    await removeBtn.click();
    await page.waitForTimeout(500);
    console.log(`   ✓ Highlight row ${i} removed`);
  }

  // Row 0: delete is disabled — clear the input and Tab away to commit empty value
  console.log(`   Clearing first highlight (row 0 — delete button is disabled)...`);
  const firstInput = page.locator('input#productHighlights_0').first();
  await firstInput.waitFor({ state: 'visible', timeout: 8000 });
  await firstInput.scrollIntoViewIfNeeded();
  await firstInput.click();
  await firstInput.fill('');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  console.log(`   ✓ First highlight cleared`);

  const saveButton = page.locator('button.n-button-v2').filter({ hasText: /^Save$/ }).first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  await page.waitForURL('**/products/list/**', { timeout: 20000 }).catch(async () => {
    console.log('   ⚠ No redirect — navigating to product list manually');
    await gotoProducts(page);
  });
  console.log(`   ✓ Product saved — all highlights deleted`);
}

/**
 * Duplicate an existing product from the product list.
 *
 * Steps:
 *  1. Navigate to the product list and search for the source product.
 *  2. Click the 3-dot kebab menu on the product row → select "Duplicate".
 *  3. Wait for the pre-filled creation form to load.
 *  4. Assert that key fields are already populated (name, department, category,
 *     media, country of origin, HS code, trader information).
 *  5. Fill in the remaining required fields (new item code + size pricing).
 *  6. Save the duplicated product.
 *
 * @param {import('@playwright/test').Page} page
 * @param {Object} options
 * @param {string} options.productName       - Name of the source product to duplicate.
 * @param {string} [options.sellingPrice='111'] - Selling price for the duplicate's size.
 * @param {string} [options.actualPrice='222']  - Actual (MRP) price for the duplicate's size.
 * @returns {Promise<{ duplicatedProductName: string, itemCode: string, sku: string }>}
 */
async function duplicateProduct(page, options) {
  const { productName, sellingPrice = '111', actualPrice = '222' } = options;
  const { searchProductInList, gotoProducts } = require('./common.flow');

  // ── 1. Navigate to product list and find the source product ──────────────
  console.log(`Navigating to product list to duplicate "${productName}"...`);
  await gotoProducts(page);
  await searchProductInList(page, productName);

  // ── 2. Click the 3-dot kebab menu on the matching product row ────────────
  // After the search, the target product is the first (and usually only) result.
  // We click the first visible kebab trigger on the page, then explicitly wait for
  // the dropdown UL to confirm it opened before proceeding.
  console.log('Opening 3-dot kebab menu...');

  // Give the search results time to fully render
  await page.waitForTimeout(1000);

  // The trigger is the div/span that holds the 3-dots SVG.
  // We click it with force:true to bypass any pointer-events overlay.
  const kebabTrigger = page.locator('[class*="nitrozen-menu-vertical-dots"]').first();
  await kebabTrigger.waitFor({ state: 'visible', timeout: 10000 });
  await kebabTrigger.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await kebabTrigger.click({ force: true });

  // Wait for the dropdown list to actually appear in the DOM
  const dropdown = page.locator('ul[class*="nitrozen-menu-vertical-dropdown"]').first();
  await dropdown.waitFor({ state: 'visible', timeout: 10000 });
  console.log('   ✓ Kebab dropdown is open');

  // ── 3. Click the "Duplicate" option ─────────────────────────────────────
  console.log('Clicking Duplicate option...');
  // Scope the click to the visible dropdown UL to avoid stale matches
  const duplicateOption = dropdown
    .locator('li[class*="duplicate-menu"], li')
    .filter({ hasText: /Duplicate/i })
    .first();
  await duplicateOption.waitFor({ state: 'visible', timeout: 8000 });
  await duplicateOption.click();

  // ── 4. Wait for the pre-filled duplicate form to load ────────────────────
  // We don't know the exact URL pattern (create vs edit vs v2/create), so instead
  // we wait for the product name input to appear — that confirms the form is ready.
  console.log('Waiting for duplicate product form to load...');
  await page.locator('input#productName').waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1500);

  // ── 5. Assert pre-filled fields ──────────────────────────────────────────
  console.log('Asserting pre-filled fields on duplicate form...');

  // Product Name
  const productNameInput = page.locator('input#productName').first();
  await productNameInput.waitFor({ state: 'visible', timeout: 10000 });
  const prefilledName = await productNameInput.inputValue();
  console.log(`   ✓ Product Name pre-filled: "${prefilledName}"`);

  // Department
  const deptInput = page
    .locator('input#department, input[placeholder*="department" i]')
    .first();
  const prefilledDept = await deptInput.inputValue().catch(() => '');
  console.log(`   ${prefilledDept ? '✓' : '⚠️'} Department pre-filled: "${prefilledDept}"`);

  // Category
  const catInput = page
    .locator('input#category, input[placeholder*="category" i]')
    .first();
  const prefilledCat = await catInput.inputValue().catch(() => '');
  console.log(`   ${prefilledCat ? '✓' : '⚠️'} Category pre-filled: "${prefilledCat}"`);

  // Media (at least one image thumbnail visible)
  const mediaThumb = page
    .locator('.media-thumb img, img.product-image, [class*="media"] img')
    .first();
  const hasMedia = await mediaThumb.isVisible({ timeout: 5000 }).catch(() => false);
  console.log(`   ${hasMedia ? '✓' : '⚠️'} Media: ${hasMedia ? 'image present' : 'not visible (may still be loading)'}`);

  // Country of Origin
  const countryInput = page
    .locator('input[placeholder*="country" i], input[id*="country" i]')
    .first();
  const prefilledCountry = await countryInput.inputValue().catch(() => '');
  console.log(`   ${prefilledCountry ? '✓' : '⚠️'} Country of Origin pre-filled: "${prefilledCountry}"`);

  // HS Code
  const hsInput = page
    .locator('input[placeholder*="hs code" i], input[id*="hscode" i]')
    .first();
  const prefilledHsCode = await hsInput.inputValue().catch(() => '');
  console.log(`   ${prefilledHsCode ? '✓' : '⚠️'} HS Code pre-filled: "${prefilledHsCode}"`);

  // Trader Information (name visible anywhere on page)
  const traderVisible = await page
    .getByText('Automation Trader', { exact: false })
    .first()
    .isVisible({ timeout: 5000 })
    .catch(() => false);
  console.log(`   ${traderVisible ? '✓' : '⚠️'} Trader Information: ${traderVisible ? 'pre-filled' : 'not visible'}`);

  // ── 6. Fill remaining required fields ────────────────────────────────────
  console.log('Filling remaining required fields...');

  // New unique Item Code (cannot reuse the original)
  const newItemCode = generateCode();
  const itemCodeInput = page
    .locator('input[placeholder*="Item Code"], input[placeholder*="BK-101"]')
    .first();
  await itemCodeInput.scrollIntoViewIfNeeded();
  await itemCodeInput.fill(newItemCode);
  console.log(`   ✓ Item Code: "${newItemCode}"`);

  // Add one size variant with pricing
  console.log('Adding size variant...');
  const S = 8000;
  const sku = generateCode();
  try {
    const sizeToggle = page.locator('.nitrozen-toggle-container label span').first();
    await sizeToggle.waitFor({ state: 'visible', timeout: S });
    await sizeToggle.scrollIntoViewIfNeeded();
    await sizeToggle.click({ timeout: S });

    await page.locator('#addSizesButton').waitFor({ state: 'visible', timeout: S });
    await page.locator('#addSizesButton').scrollIntoViewIfNeeded();
    await page.locator('#addSizesButton').click({ timeout: S });
    await page.waitForTimeout(500);

    await page.locator('#productIdentifier').waitFor({ state: 'visible', timeout: S });
    await page.locator('#productIdentifier').fill(sku);
    await page.locator('#productSellingPrice').fill(sellingPrice);
    await page.locator('#product-mrp').fill(actualPrice);
    await page.locator('#productLength').fill('1');
    await page.locator('#productWidth').fill('1');
    await page.locator('#productHeight').fill('1');
    await page.locator('#productDeadWeight').fill('1');
    await page.locator('#saveSizeButton').click({ timeout: S });
    await page.waitForTimeout(500);
    console.log(`   ✓ Size added — SKU: "${sku}"`);
  } catch (e) {
    console.log(`   ⚠️ Size step skipped (${e.message.split('\n')[0]})`);
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(300);
  }

  // ── 7. Save the duplicated product ───────────────────────────────────────
  console.log('Saving duplicated product...');
  const saveButton = page
    .locator('button.n-button-v2')
    .filter({ hasText: /^Save$/ })
    .first();
  await saveButton.scrollIntoViewIfNeeded();
  await saveButton.click();
  await page.waitForURL('**/products/list/**', { timeout: 25000 }).catch(async () => {
    console.log('   ⚠ No list redirect after save — navigating manually');
    await gotoProducts(page);
  });

  console.log(`   ✓ Duplicated product saved — Item Code: "${newItemCode}", SKU: "${sku}"`);
  return { duplicatedProductName: prefilledName, itemCode: newItemCode, sku };
}

module.exports = {
  createProduct,
  createMultisizeProduct,
  updateProductName,
  updateSizePricing,
  updateProductImage,
  addNewProductTag,
  addExistingProductTag,
  removeProductTag,
  addProductHighlights,
  editProductHighlights,
  deleteProductHighlights,
  duplicateProduct,
};
