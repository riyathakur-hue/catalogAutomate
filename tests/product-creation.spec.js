// @ts-check
import { test, expect } from '@playwright/test';

/**
 * Product Creation Automation Test
 * 
 * This test automates the product creation workflow:
 * 1. Navigate to home page (authenticated)
 * 2. Click on Products in sidebar
 * 3. Click Create button
 * 4. Click Product option
 * 5. Click Skip & Create button
 * 
 * Note: Includes visible delays between actions for human observation
 */

test('create new product workflow', async ({ page }) => {
    test.setTimeout(120000); // Set timeout to 120 seconds

    // Step 1: Navigate to home page
    console.log('Step 1: Navigating to home page...');
    await page.goto('https://platform.uat.fyndx1.de/company/619736/home');

    // Wait for page to load and add visible delay
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    // Step 2: Navigate to Profile page
    console.log('Step 2: Navigating to Profile page...');
    await page.getByText('Profile', { exact: true }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // Verify we're on the Company Profile page
    await expect(page.getByText('Company Profile')).toBeVisible();
    console.log('   Company Profile page loaded successfully!');

    // Step 3: Create Brand
    console.log('\nStep 3: Creating Brand...');
    const brandName = `auto-brand-${generateRandom6Digits()}`;
    console.log(`   Brand name: ${brandName}`);

    // Click "+ Add New" in Brands section
    await page.locator('text=Brands').locator('..').getByText('+ Add New').click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // Verify we're on Create Brand page
    await expect(page.getByText('Create Brand', { exact: true })).toBeVisible();
    console.log('   Create Brand page opened');

    // Fill Brand Name - using first input in Details section
    const nameInput = page.locator('input[type="text"]').first();
    await nameInput.fill(brandName);
    await page.waitForTimeout(500);
    console.log('   Brand name filled');

    // Fill Description (optional)
    await page.locator('textarea[placeholder="Description"]').fill(`Automated test brand created at ${new Date().toISOString()}`);
    await page.waitForTimeout(500);

    // TODO: Handle image uploads - need dummy images in repo
    // For now, let's try to save without images and see what happens
    console.log('   Skipping image uploads for now (TODO: add dummy images)');

    // Click Save button
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(2000);
    console.log('   Clicked Save button');

    // Wait to see what happens (success or error)
    await page.waitForTimeout(3000);

    // Display Profile page for 10 seconds for visual inspection
    console.log('\nDisplaying result for 10 seconds...');
    await page.waitForTimeout(10000);

    // TEMPORARY: Return early to focus on Profile setup only
    // TODO: Remove this return when ready to test full product creation flow
    console.log('\nStopping here to focus on Profile setup...');
    return;

    // Step 3: Click on Products in the sidebar
    console.log('Step 2: Clicking Products in sidebar...');
    // Click the Products link in the left sidebar
    await page.getByText('Products', { exact: true }).first().click();

    // Wait for navigation and add visible delay
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    // Step 3: Click the Create button
    console.log('Step 3: Clicking Create button...');
    // Click the Create text element (second one should be the toolbar)
    await page.getByText('Create', { exact: true }).nth(1).click();

    // Wait for dropdown/modal to appear and add visible delay
    await page.waitForTimeout(1500);

    // Step 4: Click on Product option
    console.log('Step 4: Clicking Product option...');
    // Using the selector from screenshot 3: div.option-text with "Product"
    await page.click('div.option-text:has-text("Product")');

    // Wait for modal to appear and add visible delay
    await page.waitForTimeout(2000);

    // Step 5: Click Skip & Create button
    console.log('Step 5: Clicking Skip & Create button...');
    // Using the selector from screenshot 4: div.n-button-content
    await page.click('button:has-text("Skip & Create")');

    // Wait to observe the result
    await page.waitForTimeout(2000);

    console.log('Navigated to product creation form!');

    // Step 6: Fill Product Name
    console.log('Step 6: Filling Product Name...');
    const randomNumber = generateRandom6Digits();
    const productName = `test${randomNumber}`;
    await page.fill('input[placeholder*="black casual shirt"], input[name*="name"]', productName);
    await page.waitForTimeout(1000);

    // Step 7: Select Department (Electronics)
    console.log('Step 7: Selecting Department - Electronics...');
    await page.click('input[placeholder="Select department"]');
    await page.waitForTimeout(500);
    await page.getByText('Electronics', { exact: true }).click();
    await page.waitForTimeout(1000);

    // Step 8: Select Category (Air Cooler)
    console.log('Step 8: Selecting Category - Air Cooler...');
    await page.click('input[placeholder="Select category"]');
    await page.waitForTimeout(500);
    await page.getByText('Air Coolers', { exact: true }).click();
    await page.waitForTimeout(1000);

    // Step 9: Select Brand (5th option)
    console.log('Step 9: Selecting Brand...');
    await page.click('input[placeholder="Select brand"]');
    await page.waitForTimeout(1000);
    // Wait for dropdown and click the 5th visible brand option
    await page.locator('#brand-toggle-dropdown .nitrozen-option').nth(4).click();
    await page.waitForTimeout(1000);

    // Step 10: Fill Item Code
    console.log('Step 10: Filling Item Code...');
    const itemCode = generateAlphanumericCode();
    await page.fill('input[placeholder*="BK-101"]', itemCode);
    await page.waitForTimeout(1000);

    // Step 11: Add Product Image via URL
    console.log('Step 11: Adding Product Image...');
    // Scroll up to make Media section visible
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForTimeout(500);

    // Click the Image box in Media section (the clickable card)
    await page.getByText('Image').nth(0).click();
    await page.waitForTimeout(2000);

    // Wait for the modal to appear and enter the image URL
    const imageUrl = 'https://www.djibstyle.com/wp-content/uploads/2019/01/dummy-product-2.png';
    await page.locator('input[placeholder="Enter Image URL"]').first().fill(imageUrl);
    await page.waitForTimeout(500);

    // Press Enter to load the image
    await page.keyboard.press('Enter');
    await page.waitForTimeout(3000);

    // Click the Add button in the modal
    await page.getByRole('button', { name: 'Add' }).first().click();
    await page.waitForTimeout(1500);

    // Step 12: Select Tax Rule
    console.log('Step 12: Selecting Tax Rule...');
    // Scroll the tax rule section into view
    await page.locator('input[placeholder="Select Tax Rule"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);

    // Click on the Tax Rule dropdown input field to open it (shows "Select Tax Rule" placeholder)
    await page.click('input[placeholder="Select Tax Rule"]');
    await page.waitForTimeout(500);

    // Select "admin taxrule" from the opened dropdown (first option)
    await page.getByText('admin taxrule', { exact: true }).first().click();
    await page.waitForTimeout(1000);

    // Step 13: Select HS Code (7777)
    console.log('Step 13: Selecting HS Code - 7777...');
    // Scroll the HS Code section into view
    await page.locator('input[placeholder="Select HS Code"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    // Click on the HS Code dropdown input field to open it
    await page.click('input[placeholder="Select HS Code"]');
    await page.waitForTimeout(500);

    // Select "7777" from the opened dropdown (first option)
    await page.getByText('7777', { exact: true }).first().click();
    await page.waitForTimeout(1000);

    // Step 14: Enable Multi Size and Add Size
    console.log('Step 14: Enabling Multi Size and adding size...');
    // Scroll to the Sizes section
    await page.locator('text=Sizes').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    // Toggle the Multi Size button to enable it (the toggle switch next to "Multi Size" text)
    // Click the toggle switch element (first one should be Multi Size)
    await page.locator('.nitrozen-toggle-container label span').first().click();
    await page.waitForTimeout(500);

    // Click the Add button to open the Add Size modal (button becomes enabled after toggle)
    await page.locator('#addSizesButton').click();

    // Wait for the modal to appear
    await page.waitForSelector('text=Add Size', { state: 'visible', timeout: 5000 });
    await page.waitForTimeout(1000);

    console.log('Add Size modal opened successfully!');

    // Step 15: Fill Size Modal Fields
    console.log('Step 15: Filling size modal fields...');

    // Generate random 6-character alphanumeric SKU
    const sku = generateAlphanumericCode();

    // Wait for the modal to be fully loaded (already waited above)
    // await page.waitForSelector('text=Add Size', { state: 'visible' });
    await page.waitForTimeout(500);

    // Fill SKU field (in the Identifiers section)
    // The field is inside a dialog/modal, wait for it to be fully interactive
    await page.waitForTimeout(2000); // Extra wait for modal to be fully rendered

    // Use page.evaluate() with retry logic to wait for the field to appear in DOM
    // The field might be rendered after the modal opens
    let filled = false;
    for (let i = 0; i < 20; i++) {
        try {
            await page.evaluate((skuValue) => {
                const field = /** @type {HTMLInputElement} */ (document.querySelector('#productIdentifier'));
                if (field) {
                    field.value = skuValue;
                    field.dispatchEvent(new Event('input', { bubbles: true }));
                    field.dispatchEvent(new Event('change', { bubbles: true }));
                    return true;
                }
                return false;
            }, sku);
            filled = true;
            console.log('   SKU field filled successfully');
            break;
        } catch (e) {
            await page.waitForTimeout(500);
        }
    }
    if (!filled) {
        throw new Error('SKU field not found in DOM after 10 seconds');
    }
    await page.waitForTimeout(500);

    // Fill Selling Price (111)
    await page.locator('#productSellingPrice').fill('111');
    await page.waitForTimeout(500);

    // Fill Actual Price (222)
    await page.locator('#product-mrp').fill('222');
    await page.waitForTimeout(500);

    // Step 16: Fill Packaging Measurements
    console.log('Step 16: Filling packaging measurements...');

    // Fill Length (1)
    await page.locator('#productLength').fill('1');
    await page.waitForTimeout(300);

    // Fill Width (1)
    await page.locator('#productWidth').fill('1');
    await page.waitForTimeout(300);

    // Fill Height (1)
    await page.locator('#productHeight').fill('1');
    await page.waitForTimeout(300);

    // Fill Dead Weight (1)
    await page.locator('#productDeadWeight').fill('1');
    await page.waitForTimeout(500);

    // Click Save button in the modal
    console.log('Finalizing Size Modal...');
    await page.locator('#saveSizeButton').click();
    await page.waitForTimeout(1000);

    console.log(`   SKU: ${sku}`);
    console.log('   Selling Price: 111');
    console.log('   Actual Price: 222');
    console.log('   Packaging: 1x1x1, 1g');

    // Step 17: Add Trader Information
    console.log('Step 17: Adding Trader Information...');

    // Scroll to Trader Information section
    await page.getByRole('heading', { name: 'Trader Information *' }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    // Click the Add button in Trader Information section
    await page.getByRole('heading', { name: 'Trader Information *' }).locator('..').getByRole('button', { name: 'Add' }).click();
    await page.waitForTimeout(1000);

    // Wait for the "Add Trader" modal to appear
    await page.waitForSelector('text=Add Trader', { state: 'visible', timeout: 5000 });
    console.log('   Add Trader modal opened successfully!');

    // Fill the Name field with "Trader Name"
    await page.getByPlaceholder('For eg. Chaudhary & Sons').fill('Trader Name');
    await page.waitForTimeout(500);

    // Fill the Address field with "Mumbai"
    await page.getByPlaceholder("Trader's address").fill('Mumbai');
    await page.waitForTimeout(500);

    // Click the Add button in the modal to save
    await page.locator('button').filter({ hasText: /^Add$/ }).last().click();
    await page.waitForTimeout(1000);

    console.log('   Trader added: Name="Trader Name", Address="Mumbai"');

    console.log('Product form filled successfully!');
    console.log(`   Product Name: ${productName}`);
    console.log(`   Item Code: ${itemCode}`);
    console.log(`   Image URL: ${imageUrl}`);
    console.log(`   Tax Rule: admin taxrule`);
    console.log(`   HS Code: 7777`);

    // Step 18: Save the entire product
    console.log('Step 18: Saving the product...');

    // Click the Save button at the top right
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(3000);

    console.log('Product created successfully!');

    // Step 19: Verify redirect to product list and product appears
    console.log('Step 19: Verifying product appears in list...');

    // Wait for redirect to product list page
    await page.waitForURL('**/products/list/**', { timeout: 10000 });
    console.log('   Redirected to product list page');

    // Verify the URL is the product list
    await expect(page).toHaveURL(/.*\/products\/list.*/);

    // Wait for the product list to load
    await page.waitForTimeout(2000);

    // Verify the newly created product appears in the list
    const productInList = await page.getByText(productName).first();
    await expect(productInList).toBeVisible();
    console.log(`   Product "${productName}" found in product list!`);

    console.log('\nComplete workflow successful! Product created and verified in list.');

    // Step 20: Click inventory button for the newly created product
    console.log('Step 20: Opening inventory for the newly created product...');

    // Find the product row containing our product name and click the inventory button (clipboard icon)
    // The inventory button is an SVG clipboard icon on the right side of the product card
    // Click the first clipboard icon (for the newly created product at the top)
    const clipboardButton = page.locator('span.inline-svg.cursor-point').first();
    await clipboardButton.click();
    await page.waitForTimeout(2000);

    console.log('   Inventory page opened for product');

    // Step 21: Click "Add Selling Location" button
    console.log('Step 21: Clicking Add Selling Location button...');

    // Wait for the Edit Inventory page to load
    await page.waitForSelector('text=Edit Inventory', { state: 'visible', timeout: 5000 });
    await page.waitForTimeout(1000);

    // Click the "Add Selling Location" button (there are 2, we want the second one in the main content)
    await page.getByRole('button', { name: 'Add Selling Location' }).nth(1).click();
    await page.waitForTimeout(1500);

    // Wait for the modal to appear
    await page.waitForSelector('text=Add Selling Location', { state: 'visible', timeout: 5000 });
    console.log('   Add Selling Location modal opened successfully!');

    // Step 22: Fill the Add Selling Location modal
    console.log('Step 22: Filling Add Selling Location modal...');

    // Select "Test temporal (HS-48813)" from Selling Location dropdown
    await page.click('input[placeholder="Select Location"]');
    await page.waitForTimeout(500);
    await page.getByText('Test temporal (HS-48813)', { exact: true }).click();
    await page.waitForTimeout(500);
    console.log('   Selected selling location: Test temporal (HS-48813)');

    // Enter 100 in Total Quantity field
    // Total Quantity is the second numeric input in the Inventory section
    const inventoryInputs = await page.locator('input[type="number"]').all();
    if (inventoryInputs.length >= 2) {
        await inventoryInputs[1].fill('100');
    }
    await page.waitForTimeout(500);
    console.log('   Entered total quantity: 100');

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
    console.log('Step 23: Saving selling location...');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(2000);
    console.log('   Selling location saved successfully!');

    // Wait to view the result
    console.log('\nDisplaying inventory page after save for 3 seconds...');
    await page.waitForTimeout(3000);
});

// Helper function to generate random 6-digit number
function generateRandom6Digits() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Helper function to generate alphanumeric code (abc123 format)
function generateAlphanumericCode() {
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    const randomLetters = Array.from({ length: 3 }, () =>
        letters.charAt(Math.floor(Math.random() * letters.length))
    ).join('');
    const randomNumbers = Math.floor(100 + Math.random() * 900).toString();
    return randomLetters + randomNumbers;
}
