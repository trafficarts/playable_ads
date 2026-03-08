import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const htmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(htmlPath)) {
  throw new Error(`Missing ${htmlPath}. Did vite build run?`);
}

let html = fs.readFileSync(htmlPath, 'utf8');
const readableDataPath = path.join(distDir, 'readable-data.js');

if (!fs.existsSync(readableDataPath)) {
  throw new Error(`Missing ${readableDataPath}. Did the readable data build run?`);
}

// Inline the single entry script.
const scriptSrcMatch = html.match(/<script[^>]*type=\"module\"[^>]*src=\"([^\"]+)\"[^>]*><\/script>/);
if (!scriptSrcMatch) {
  throw new Error('Could not find module script tag to inline.');
}

const src = scriptSrcMatch[1];
const jsPath = path.join(distDir, src.replace(/^\//, ''));
if (!fs.existsSync(jsPath)) {
  // Vite sometimes writes relative paths.
  const alt = path.join(distDir, src);
  if (!fs.existsSync(alt)) throw new Error(`Bundle not found for ${src}`);
}
const resolvedJsPath = fs.existsSync(jsPath) ? jsPath : path.join(distDir, src);
const js = fs.readFileSync(resolvedJsPath, 'utf8');
const readableData = fs.readFileSync(readableDataPath, 'utf8');

function escapeInlineScriptBody(content) {
  return content.replace(/<\/script>/gi, '<\\/script>');
}

html = html.replace(
  scriptSrcMatch[0],
  () =>
    `<script>${escapeInlineScriptBody(readableData)}</script>\n    <script type="module">${escapeInlineScriptBody(js)}</script>`
);

// Remove modulepreload links if any.
html = html.replace(/<link rel=\"modulepreload\"[^>]*>/g, '');

const playablePath = path.join(distDir, 'playable.html');
fs.writeFileSync(playablePath, html, 'utf8');

// Clean dist: keep only playable.html
for (const entry of fs.readdirSync(distDir)) {
  if (entry !== 'playable.html') {
    fs.rmSync(path.join(distDir, entry), { recursive: true, force: true });
  }
}

console.log(`Created ${playablePath}`);
