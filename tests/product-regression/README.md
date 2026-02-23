# Product Regression Test Suite

## 📁 Folder Structure

```
tests/product-regression/
├── specs/           # Test specifications (intent + assertions only)
│   ├── ui/          # UI-based product/inventory tests
│   ├── bulk/        # Bulk import/export/assets tests
│   └── auth/        # Cross-company permission tests
├── flows/           # Reusable UI navigation and interaction logic
├── data/            # Static assets and base templates
└── README.md        # This file
```

---

## 🎯 What Goes Where

### `specs/` - Test Intent & Assertions
- **Purpose**: Define WHAT to test, not HOW
- **Contains**: Test cases with minimal logic, just imports from flows/ and assertions
- **Rules**:
  - Each spec is **independent** (no execution order dependency)
  - Import flow functions to perform actions
  - Focus on test intent and expected outcomes
  - Keep selectors OUT of specs (they belong in flows/)

### `flows/` - Reusable UI Steps
- **Purpose**: Define HOW to interact with the UI
- **Contains**: Exported functions that encapsulate navigation, form filling, clicks
- **Rules**:
  - All selectors live here (preserve existing patterns from working spec)
  - Functions return identifiers (productName, sku, itemCode, productId) for dependencies
  - Use CommonJS: `module.exports = { functionName }`
  - No test assertions in flows (just actions)

### `data/` - Static Assets & Templates
- **Purpose**: Store upload files and base templates
- **Contains**: Images, videos, CSV/XLSX templates, bulk asset files
- **Rules**:
  - **NEVER edit files in-place**
  - For "new record" tests: copy template at runtime, modify only key fields (Product Name, SKU, Item Code, Barcode)
  - Use unique identifiers (timestamps, random strings) to avoid conflicts

---

## 🔗 Handling Dependencies Between Steps

Specs must be independent, but steps within a spec can depend on each other via **return values**:

### ✅ Correct Pattern
```javascript
const { createProduct } = require('../../flows/product.flow');
const { openInventoryFromList, addInventorySingleLocation } = require('../../flows/inventory.flow');

test('add inventory to new product', async ({ page }) => {
  // Step 1: Create product (returns identifiers)
  const product = await createProduct(page, {
    brandName: 'auto-brand-123',
    department: 'Electronics',
    category: 'Air Coolers'
  });
  // product = { productName: 'test123456', sku: 'abc123', itemCode: 'xyz789' }

  // Step 2: Use returned identifier to open inventory
  await openInventoryFromList(page, product.productName);

  // Step 3: Add inventory
  await addInventorySingleLocation(page, {
    locationCodeOrName: 'Test temporal (HS-48813)',
    qty: 100
  });
});
```

### ❌ Incorrect Pattern (Globals)
```javascript
// ❌ DON'T DO THIS - no globals between specs
let globalProductName;

test('create product', async ({ page }) => {
  globalProductName = await createProduct(page, { ... });
});

test('add inventory', async ({ page }) => {
  // ❌ This breaks independence - relies on previous test execution order
  await openInventoryFromList(page, globalProductName);
});
```

---

## 🔐 Cross-Company Authentication Tests

For tests requiring different credentials (e.g., "cannot delete bulk upload with other company credentials"):

### Approach 1: Multiple Projects (playwright.config.js)
```javascript
projects: [
  {
    name: 'companyA',
    use: { storageState: 'auth_companyA.json' }
  },
  {
    name: 'companyB',
    use: { storageState: 'auth_companyB.json' }
  }
]
```

### Approach 2: Per-Test Override
```javascript
test.use({ storageState: 'auth_companyB.json' });

test('cannot delete with other company creds', async ({ page }) => {
  // This test runs with companyB credentials
});
```

**Storage location**: Store `auth_companyA.json`, `auth_companyB.json` in project root or `tests/` folder.

---

## 📦 Data Folder Guidelines

### Static Files (Never Edit In-Place)
- `dummy.png` - Single small image for upload tests
- `bulk_product_base.csv` - Valid base product import template
- `bulk_inventory_base.csv` - Valid base inventory import template
- `bulk_assets/` - Sample media files (png, jpeg, gif, webp, bmp, mp4, 3d models)

### Runtime Copies for "New Record" Tests
When testing bulk imports with new data:
1. **Copy** the base template to a temp file (e.g., `bulk_product_temp_${timestamp}.csv`)
2. **Modify** only the fields that must be unique (Product Name, Item Code, SKU, Barcode)
3. **Upload** the temp file
4. **Clean up** temp file after test (optional, or let CI clean `/tmp`)

**Example**:
```javascript
const fs = require('fs');
const path = require('path');

// Copy base template
const baseTemplate = path.join(__dirname, '../data/bulk_product_base.csv');
const tempTemplate = path.join(__dirname, `../data/bulk_product_temp_${Date.now()}.csv`);
fs.copyFileSync(baseTemplate, tempTemplate);

// Modify only Product Name and SKU columns (use CSV parser)
// ... modify logic here ...

// Upload temp file
await bulkImportProducts(page, { filePath: tempTemplate, ... });
```

---

## 🚀 Scaling to ~30 Tests

As you add more tests:
1. **Keep specs thin** - delegate all UI logic to flows/
2. **Reuse flows** - multiple specs can call the same flow functions
3. **Add new flows** - if a new UI pattern emerges, create a new flow module
4. **Organize data** - group bulk templates by type (products/, inventory/, assets/)

---

## 📝 Next Steps

1. Review this structure and folder layout
2. Implement flow functions one-by-one (copy selectors from existing spec)
3. Migrate existing test into new structure as a reference
4. Add new regression tests using the same patterns
