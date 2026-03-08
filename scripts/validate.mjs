import fs from 'node:fs';
import path from 'node:path';

const playable = path.resolve(process.cwd(), 'dist', 'playable.html');
if (!fs.existsSync(playable)) throw new Error('dist/playable.html not found. Run npm run build.');

const html = fs.readFileSync(playable, 'utf8');
const size = fs.statSync(playable).size;
const maxBytes = 5 * 1024 * 1024;
const htmlWithoutInlineScriptBodies = html.replace(
  /<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi,
  '<script></script>'
);
const scriptTags = htmlWithoutInlineScriptBodies.match(/<script\b[^>]*>/gi) ?? [];
const linkTags = htmlWithoutInlineScriptBodies.match(/<link\b[^>]*>/gi) ?? [];
const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map(([, attrs, body]) => ({
  attrs,
  body
}));

const failures = [];

if (size > maxBytes) failures.push(`File size ${size} bytes exceeds 5MB limit (${maxBytes}).`);

const forbidden = [
  { re: /XMLHttpRequest/, msg: 'Found XMLHttpRequest (Moloco forbids XHR usage).' },
  { re: /mraid\.js/i, msg: 'Found mraid.js reference (Moloco forbids it).' },
  // External references (in tags / CSS URL)
  { re: /url\(\s*['\"]?https?:\/\//i, msg: 'Found external CSS url() reference.' }
];
for (const f of forbidden) {
  if (f.re.test(html)) failures.push(f.msg);
}

if (scriptTags.some((tag) => /\bsrc\s*=\s*['"]https?:\/\//i.test(tag))) {
  failures.push('Found external script src (must be inlined).');
}

if (linkTags.some((tag) => /\bhref\s*=\s*['"]https?:\/\//i.test(tag))) {
  failures.push('Found external link href (must be inlined or removed).');
}

if (inlineScripts.length < 2) {
  failures.push('Expected readable data script and minified app bundle.');
}

const readableDataScript = inlineScripts.find((script) => !/\btype\s*=\s*['"]module['"]/i.test(script.attrs));
const appBundleScript = inlineScripts.find((script) => /\btype\s*=\s*['"]module['"]/i.test(script.attrs));

if (!readableDataScript?.body.includes('window.__PLAYABLE_CONFIG__ = {')) {
  failures.push('Readable config block not found in output.');
}

if (!readableDataScript?.body.includes('window.__PLAYABLE_EMBEDDED_ASSETS__ = {')) {
  failures.push('Readable embedded assets block not found in output.');
}

if (!appBundleScript) {
  failures.push('Minified app bundle script not found in output.');
}

if (appBundleScript?.body.includes('data:image/webp;base64,')) {
  failures.push('App bundle still embeds asset data URIs.');
}

if (appBundleScript?.body.includes('INSTALL NOW')) {
  failures.push('App bundle still embeds config text instead of reading the global config.');
}

// Ensure no remaining relative asset files
if (scriptTags.some((tag) => /\bsrc\s*=/i.test(tag))) {
  failures.push('Found script src attribute (must be fully inlined).');
}

if (linkTags.some((tag) => /\bhref\s*=/i.test(tag))) {
  failures.push('Found link href attribute (must be fully inlined/removed).');
}

// Ensure CTA call exists.
if (!/FbPlayableAd\.onCTAClick\(\)/.test(html)) {
  failures.push('FbPlayableAd.onCTAClick() not found in output.');
}

if (failures.length) {
  console.error('Validation failed:');
  for (const m of failures) console.error(`- ${m}`);
  process.exit(1);
}

console.log(`Validation OK. Size=${size} bytes`);
