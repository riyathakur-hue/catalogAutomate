// @ts-check

/**
 * Common Navigation & Utility Flows
 * 
 * Reusable functions for:
 * - Navigation (home, products, profile)
 * - Search and filtering
 * - Unique ID generation
 * - Authentication status verification
 */

const QUERY_PARAMS = 'utm_params=%7B%7D&product_org_id=619736&state=';

/**
 * Append mandatory query parameters to console.uat.fyndx1.de URLs
 * @param {string} url - Base URL
 * @returns {string} - URL with query parameters
 */
function wrapUrl(url) {
    if (url.includes('console.uat.fyndx1.de')) {
        const separator = url.includes('?') ? '&' : '?';
        return `${url}${separator}${QUERY_PARAMS}`;
    }
    return url;
}

/**
 * Navigate to home page
 * @param {import('@playwright/test').Page} page
 */
async function gotoHome(page) {
    const homeUrl = wrapUrl('https://console.uat.fyndx1.de/commerce/asia-south1/accounts/619736/home');
    console.log(`📍 Navigating to home page: ${homeUrl}`);
    await page.goto(homeUrl);
    await page.waitForLoadState('domcontentloaded');

    const currentUrl = page.url();
    if (currentUrl.includes('login') || currentUrl.includes('accounts.google.com') || currentUrl.includes('auth/sign-in')) {
        console.error('\n❌ SESSION EXPIRED: Redirected to login page.');
        console.error(`📍 Current URL: ${currentUrl}`);
        console.error('💡 Action Required: Please run "node auth-setup.js" to refresh your auth.json file.\n');
        throw new Error('Authentication session expired. Please refresh auth.json.');
    }

    if (currentUrl.includes('ssid=')) {
        console.log('   🔄 Processing session token (ssid detected), waiting for dashboard UI...');
        await page.waitForSelector('.sidenav-main, .main-container', { state: 'visible', timeout: 30000 }).catch(() => {
            console.log('   ⚠️ Dashboard UI not fully detected within 30s, proceeding anyway...');
        });
    }

    await page.waitForTimeout(3000);
}

/**
 * Navigate to Products page from sidebar
 * @param {import('@playwright/test').Page} page
 */
async function gotoProducts(page) {
    const productsUrl = wrapUrl('https://console.uat.fyndx1.de/commerce/asia-south1/accounts/619736/products/list/');
    console.log(`   Navigating to Products section (Direct URL): ${productsUrl}`);

    await page.goto(productsUrl, { waitUntil: 'load' });

    await page.waitForTimeout(2000);
    if (page.url().includes('/products/list/')) {
        console.log('   ✓ Landed on Products list page via direct navigation');
    } else {
        console.log('   ⚠️ Direct navigation failed or redirected, attempting sidebar click fallback...');

        await page.waitForSelector('.sidenav-main, .main-container', { state: 'visible', timeout: 30000 }).catch(() => {
            console.log('   ⚠️ Sidebar container not found, proceeding with link search...');
        });

        const sidebarLink = page.locator('#menu-item-id-company_products, .sidenav-menu-item-t1.active').first();
        if (await sidebarLink.isVisible()) {
            console.log('   Clicking sidebar element by ID...');
            await sidebarLink.click({ force: true });
        } else {
            console.log('   Clicking sidebar element by text...');
            const productsLink = page.locator('a, div, span').filter({ hasText: /^Products$/ }).first();
            await productsLink.waitFor({ state: 'visible', timeout: 15000 });
            await productsLink.click({ force: true });
        }
    }

    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
}

/**
 * Navigate to Profile page from sidebar
 * @param {import('@playwright/test').Page} page
 */
async function gotoProfile(page) {
    await page.getByText('Profile', { exact: true }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);
}

/**
 * Search for a product in the product list
 * @param {import('@playwright/test').Page} page
 * @param {string} query - Product name or SKU to search
 */
async function searchProductInList(page, query) {
    // Targets the product list search: <input placeholder="Search by product name">
    // This IS the nitrozen-search-input-padding element — targeted intentionally.
    const searchInput = page.locator('input[placeholder*="product name" i]').first();

    await searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await searchInput.scrollIntoViewIfNeeded();
    await searchInput.fill('');
    await searchInput.type(query);
    await page.waitForTimeout(1000); // debounce
    await page.getByText(query, { exact: false }).first().waitFor({ state: 'visible', timeout: 10000 });
}

/**
 * Open a product from the product list for editing
 * @param {import('@playwright/test').Page} page
 * @param {string} productName - Product name to open
 */
async function openProductFromList(page, productName) {
    await gotoProducts(page);
    await searchProductInList(page, productName);

    const productCell = page.getByText(productName, { exact: true }).first();
    await productCell.waitFor({ state: 'visible', timeout: 15000 });
    await productCell.scrollIntoViewIfNeeded();
    await productCell.click({ force: true });

    await page.getByText('Edit Product', { exact: false }).first().waitFor({
        state: 'visible',
        timeout: 15000,
    });

    console.log(`   Opened product "${productName}" for editing`);
}

/**
 * Generate unique identifier with prefix
 * @param {string} prefix - Prefix for the ID (e.g., 'test', 'auto-brand')
 * @returns {string} - Unique ID like 'test123456' or 'auto-brand-789012'
 */
function makeUniqueId(prefix) {
    const randomNumber = Math.floor(100000 + Math.random() * 900000).toString();
    return `${prefix}${randomNumber}`;
}

/**
 * Generate alphanumeric code (abc123 format)
 * @returns {string} - Random code like 'abc123'
 */
function generateAlphanumericCode() {
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    const randomLetters = Array.from({ length: 3 }, () =>
        letters.charAt(Math.floor(Math.random() * letters.length))
    ).join('');
    const randomNumbers = Math.floor(100 + Math.random() * 900).toString();
    return randomLetters + randomNumbers;
}

module.exports = {
    gotoHome,
    gotoProducts,
    gotoProfile,
    searchProductInList,
    openProductFromList,
    makeUniqueId,
    generateAlphanumericCode,
    wrapUrl,
    QUERY_PARAMS
};
