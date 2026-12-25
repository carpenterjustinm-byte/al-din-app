/**
 * Bundles the modular al_din_app source into a single self-contained HTML file
 * at dist/al_din_offline.html for zero-dependency offline mobile & desktop play.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outPath = path.join(distDir, 'al_din_offline.html');

const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8');
const scripts = [
  'canon-data.js',
  'engine.js',
  'render.js',
  'app.js'
].map(function (file) {
  return `/* === ${file} === */\n` + fs.readFileSync(path.join(rootDir, 'js', file), 'utf8');
}).join('\n\n');

let bundled = html
  .replace(
    '<link rel="stylesheet" href="css/styles.css">',
    '<style>\n' + css + '\n  </style>'
  )
  .replace(
    /<script src="js\/canon-data\.js"><\/script>\s*<script src="js\/engine\.js"><\/script>\s*<script src="js\/render\.js"><\/script>\s*<script src="js\/app\.js"><\/script>/,
    '<script>\n' + scripts.replace(/<\/script>/gi, '<\\/script>') + '\n  </script>'
  );

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outPath, bundled, 'utf8');
console.log('Built self-contained offline file:', outPath, '(' + Math.round(Buffer.byteLength(bundled, 'utf8') / 1024) + ' KB)');
