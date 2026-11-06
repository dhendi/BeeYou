import fs from 'fs';
import path from 'path';

const targets = [
  'dist',
  'dev-dist',
  path.join('android', 'app', 'build'),
  path.join('android', 'build'),
  path.join('android', '.gradle'),
  path.join('ios', 'App', 'App', 'public', 'client'),
  'cloudflared.exe',
  '.wrangler',
  'scratch',
  '.data',
];

console.log('--- Cleaning build artifacts and temporary caches ---');
let freed = 0;

function getDirSize(dir) {
  let total = 0;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      try {
        if (entry.isDirectory()) total += getDirSize(fullPath);
        else if (entry.isFile()) total += fs.statSync(fullPath).size;
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  return total;
}

for (const target of targets) {
  const fullPath = path.join(process.cwd(), target);
  if (fs.existsSync(fullPath)) {
    try {
      const sz = fs.statSync(fullPath).isDirectory() ? getDirSize(fullPath) : fs.statSync(fullPath).size;
      fs.rmSync(fullPath, { recursive: true, force: true });
      freed += sz;
      console.log(`✓ Removed ${target} (${(sz / (1024 * 1024)).toFixed(1)} MB)`);
    } catch (e) {
      console.warn(`! Could not remove ${target}:`, e.message);
    }
  }
}

console.log(`Total space freed: ${(freed / (1024 * 1024)).toFixed(1)} MB`);
