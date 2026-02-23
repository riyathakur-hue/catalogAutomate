// @ts-check
const { chromium } = require('@playwright/test');

/**
 * Authentication Setup Script
 *
 * Purpose: Run this script ONCE to manually log in and save your session to auth.json
 *
 * Usage:
 *   npm run auth-setup
 *
 * Instructions:
 * 1. This script will open a browser window
 * 2. Navigate to your login page
 * 3. Log in manually with your credentials
 * 4. Once logged in, close the browser window
 * 5. Your session will be saved to auth.json
 * 6. All subsequent tests will use this saved session
 */

async function globalSetup() {
    console.log('🔐 Starting authentication setup...\n');

    // Launch browser in headed mode so you can see what you're doing
    const browser = await chromium.launch({
        headless: false,
        slowMo: 500  // Slow down for easier interaction
    });

    const context = await browser.newContext({
        viewport: { width: 1280, height: 720 }
    });

    const page = await context.newPage();

    // Navigate to the Products page directly for authentication
    const loginUrl = 'https://console.uat.fyndx1.de/commerce/asia-south1/accounts/619736/products/list/?utm_params=%7B%7D\u0026product_org_id=619736\u0026state=';

    console.log(`📍 Navigating to: ${loginUrl}`);
    await page.goto(loginUrl);

    console.log('\n⏳ Please log in manually in the browser window...');
    console.log('💡 After logging in successfully, close the browser window.\n');

    // Wait for manual login
    // The script will pause here until you close the browser
    await page.waitForEvent('close', { timeout: 0 });

    // Save the authentication state to auth.json
    await context.storageState({ path: 'auth.json' });

    await browser.close();

    console.log('\n✅ Authentication state saved to auth.json');
    console.log('🎉 You can now run your tests with: npm test\n');
}

// If running this file directly
if (require.main === module) {
    globalSetup().catch((error) => {
        console.error('❌ Authentication setup failed:', error);
        process.exit(1);
    });
}

module.exports = globalSetup;
