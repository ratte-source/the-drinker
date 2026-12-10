// Syntax-checks every app script: the page scripts listed in src/index.html, and electron/*.cjs.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
const pageScripts = [...html.matchAll(/<script[^>]*src="([^"]+\.js)"/g)].map((m) => 'src/' + m[1]);
const electron = fs
  .readdirSync(path.join(root, 'electron'))
  .filter((f) => f.endsWith('.cjs'))
  .map((f) => 'electron/' + f);
for (const file of [...pageScripts, ...electron])
  execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'inherit' });
console.log(`Syntax OK: ${pageScripts.length + electron.length} files.`);
