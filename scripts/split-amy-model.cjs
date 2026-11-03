const fs = require('fs');
const path = require('path');

const dir = 'public/models/en_US-amy-medium';
const srcFile = path.join(dir, 'en_US-amy-medium.onnx');

if (!fs.existsSync(srcFile)) {
  console.log('Source file not found:', srcFile);
  process.exit(1);
}

const buf = fs.readFileSync(srcFile);
const total = buf.length;
console.log('Total bytes:', total);

const chunkSize = Math.ceil(total / 3);
console.log('Chunk size:', chunkSize);

for (let i = 0; i < 3; i++) {
  const start = i * chunkSize;
  const end = Math.min(start + chunkSize, total);
  const part = buf.subarray(start, end);
  const partPath = path.join(dir, `en_US-amy-medium.onnx.part${i + 1}`);
  fs.writeFileSync(partPath, part);
  console.log(`Wrote part ${i + 1}: ${part.length} bytes -> ${partPath}`);
}

// Remove original file so Cloudflare deploy has only files under 25MB
fs.unlinkSync(srcFile);
console.log('Original 63MB file removed. Parts ready for Cloudflare deployment!');
