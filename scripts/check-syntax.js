const { readdirSync, statSync } = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const ignoredDirs = new Set(['node_modules', '.git', 'sessions', 'logs']);

const collectJsFiles = (dir) => {
  const entries = readdirSync(dir);
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      if (!ignoredDirs.has(entry)) {
        files.push(...collectJsFiles(fullPath));
      }
      continue;
    }

    if (stats.isFile() && entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }

  return files;
};

const files = collectJsFiles(rootDir);
let failed = false;

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], {
    stdio: 'inherit'
  });

  if (result.status !== 0) {
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}

console.log(`Checked ${files.length} JavaScript files.`);
