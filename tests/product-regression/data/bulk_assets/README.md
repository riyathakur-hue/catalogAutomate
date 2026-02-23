# Bulk Assets Folder

Place sample media files here for bulk upload tests:

## Supported Formats

### Images
- PNG (`.png`)
- JPEG (`.jpg`, `.jpeg`)
- GIF (`.gif`)
- WebP (`.webp`)
- BMP (`.bmp`)

### Videos
- MP4 (`.mp4`)

### 3D Models
- GLB (`.glb`)
- GLTF (`.gltf`)

## Usage

These files are used by `bulk/bulk_assets.spec.js` tests to verify bulk asset upload functionality.

**Example test usage:**
```javascript
const path = require('path');

const imagePaths = [
  path.join(__dirname, '../../data/bulk_assets/sample1.png'),
  path.join(__dirname, '../../data/bulk_assets/sample2.jpeg'),
  path.join(__dirname, '../../data/bulk_assets/sample3.gif')
];

await bulkAssetsUpload(page, { filePaths: imagePaths });
```
