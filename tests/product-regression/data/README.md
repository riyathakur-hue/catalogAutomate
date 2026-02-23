# Data Folder - Static Assets & Templates

This folder contains static files used by regression tests. **NEVER edit files in-place.**

## 📁 Contents

### Images
- `dummy.png` - Small test image for upload tests

### Bulk Templates
- `bulk_product_base.csv` - Base valid product import template
- `bulk_inventory_base.csv` - Base valid inventory import template

### Bulk Assets
- `bulk_assets/` - Sample media files for bulk upload tests
  - Images: png, jpeg, gif, webp, bmp
  - Videos: mp4
  - 3D models: glb, gltf, etc.

---

## 🔒 Usage Rules

### ❌ DO NOT Edit In-Place
Files in this folder are **read-only templates**. Never modify them directly during tests.

### ✅ Create Runtime Copies
For tests that need "new records":

1. **Copy** the base template to a temp file
2. **Modify** only the fields that must be unique:
   - Product Name
   - Item Code
   - SKU
   - Barcode (if applicable)
3. **Upload** the temp file
4. **Clean up** (optional, or let CI clean `/tmp`)

### Example: Modifying CSV at Runtime
```javascript
const fs = require('fs');
const path = require('path');

// Copy base template
const baseTemplate = path.join(__dirname, 'bulk_product_base.csv');
const tempTemplate = path.join(__dirname, `bulk_product_temp_${Date.now()}.csv`);
fs.copyFileSync(baseTemplate, tempTemplate);

// Read and modify (use csv-parser or manual string replacement)
let csvContent = fs.readFileSync(tempTemplate, 'utf-8');
csvContent = csvContent.replace('PLACEHOLDER_PRODUCT_NAME', `test-product-${Date.now()}`);
csvContent = csvContent.replace('PLACEHOLDER_SKU', `sku-${Date.now()}`);
fs.writeFileSync(tempTemplate, csvContent);

// Upload temp file
await bulkImportProducts(page, { filePath: tempTemplate, ... });

// Optional: Clean up
fs.unlinkSync(tempTemplate);
```

---

## 📝 Adding New Files

When adding new test assets:
1. Place them in this folder
2. Use descriptive names (e.g., `valid_product_with_variants.csv`)
3. Document in this README if the file has special requirements
