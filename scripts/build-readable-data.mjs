import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const distDir = path.resolve(process.cwd(), 'dist');
const inputPathCandidates = [
  path.join(distDir, 'playable-data.js'),
  path.join(distDir, 'playable-data')
];
const inputPath = inputPathCandidates.find((candidate) => fs.existsSync(candidate));

if (!inputPath) {
  throw new Error(`Missing playable-data output in ${distDir}. Did the playable data build run?`);
}

const moduleUrl = `${pathToFileURL(inputPath).href}?t=${Date.now()}`;
const {
  PLAYABLE_CONFIG_BASE,
  PLAYABLE_EMBEDDED_ASSETS,
  PLAYABLE_SPRITE_ASSET_KEYS
} = await import(moduleUrl);

// `raw()` marks expressions that should stay as JS references in the readable
// output instead of becoming quoted strings during serialization.
function raw(value) {
  return { __raw: value };
}

function isRaw(value) {
  return typeof value === 'object' && value !== null && '__raw' in value;
}

function formatKey(key) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}

function serialize(value, depth = 0) {
  const indent = '  '.repeat(depth);
  const nextIndent = '  '.repeat(depth + 1);

  if (isRaw(value)) {
    return value.__raw;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '[]';
    }

    return `[\n${value.map((item) => `${nextIndent}${serialize(item, depth + 1)}`).join(',\n')}\n${indent}]`;
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value);

    if (entries.length === 0) {
      return '{}';
    }

    return `{\n${entries
      .map(([key, item]) => `${nextIndent}${formatKey(key)}: ${serialize(item, depth + 1)}`)
      .join(',\n')}\n${indent}}`;
  }

  return JSON.stringify(value);
}

const readableConfig = {
  ...PLAYABLE_CONFIG_BASE,
  sprites: Object.fromEntries(
    Object.entries(PLAYABLE_SPRITE_ASSET_KEYS).map(([key, assetKey]) => [
      key,
      // Keep asset references readable and avoid duplicating large data URIs
      // inside both config and embedded-assets globals.
      raw(`window.__PLAYABLE_EMBEDDED_ASSETS__.${assetKey}`)
    ])
  )
};

const content = [
  'window.__PLAYABLE_EMBEDDED_ASSETS__ = ' + serialize(PLAYABLE_EMBEDDED_ASSETS) + ';',
  '',
  'window.__PLAYABLE_CONFIG__ = ' + serialize(readableConfig) + ';',
  ''
].join('\n');

const outputPath = path.join(distDir, 'readable-data.js');
fs.writeFileSync(outputPath, content, 'utf8');
console.log(`Created ${outputPath}`);
