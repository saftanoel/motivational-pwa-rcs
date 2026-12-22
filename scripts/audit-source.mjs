#!/usr/bin/env node
// Source audit (plan §A8.3). Plain Node, no dependencies, no network.
//
//   node scripts/audit-source.mjs            all checks, including the asset check
//   node scripts/audit-source.mjs --assets   only the public-asset check (plan §A6)
//
// Exits 1 on any finding. This directory (scripts/) is deliberately excluded from
// the suppression-comment check, because this file has to spell those patterns out.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const assetsOnly = process.argv.includes('--assets');

const failures = [];
const fail = (check, detail) => failures.push(`[${check}] ${detail}`);

// ---------- file helpers ----------
const toPosix = (p) => p.split(sep).join('/');
const rel = (abs) => toPosix(relative(ROOT, abs));
const read = (relPath) => readFileSync(join(ROOT, relPath), 'utf8');

function walk(relDir) {
  const abs = join(ROOT, relDir);
  if (!existsSync(abs)) return [];
  const out = [];
  for (const name of readdirSync(abs)) {
    const child = join(abs, name);
    if (statSync(child).isDirectory()) out.push(...walk(rel(child)));
    else out.push(rel(child));
  }
  return out.sort();
}

const isTestFile = (p) => /\.test\.tsx?$/.test(p) || p.startsWith('src/test/');
const srcFiles = walk('src').filter((p) => /\.(ts|tsx|css)$/.test(p));
const shippedSrc = srcFiles.filter((p) => !isTestFile(p));
const e2eFiles = walk('e2e').filter((p) => /\.(ts|tsx)$/.test(p));
const ROOT_CONFIGS = [
  'eslint.config.js',
  'vite.config.ts',
  'vitest.config.ts',
  'playwright.config.ts',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'tsconfig.test.json',
].filter((p) => existsSync(join(ROOT, p)));
const TEXT_EXT = /\.(html?|json|webmanifest|txt|css|js|mjs|svg|xml|md)$/i;
const publicFiles = walk('public');

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

function scan(check, files, regex) {
  for (const file of files) {
    const text = read(file);
    regex.lastIndex = 0;
    let m;
    while ((m = regex.exec(text)) !== null) {
      fail(check, `${file}:${lineOf(text, m.index)}: ${JSON.stringify(m[0])}`);
    }
  }
}

// ---------- asset check (plan §A6) ----------
function auditAssets() {
  // Files whose text counts as a reference: shipped sources only, so a test
  // can never keep a deleted asset alive.
  const referencing = [...shippedSrc, 'index.html', 'vite.config.ts'].filter((p) => existsSync(join(ROOT, p)));
  const corpus = referencing.map((p) => ({ file: p, text: read(p) }));
  const joined = corpus.map((c) => c.text).join('\n');

  // 1. Every public file must be referenced literally (with or without a leading /).
  const unreferenced = [];
  for (const file of publicFiles) {
    const publicPath = file.slice('public/'.length);
    if (!joined.includes(publicPath)) unreferenced.push(file);
  }
  for (const file of unreferenced) fail('assets:unreferenced', file);

  // 2. Every literal public path in the sources (tests included) must exist.
  const ASSET_REF = /\/?(assets\/[^'"`()\s?#]+)/g;
  const ROOT_REF = /['"(]\/?([\w.-]+\.(?:png|jpe?g|svg|ico|webp|gif|woff2?))['")]/g;
  const missingFrom = [...corpus, ...[...srcFiles.filter(isTestFile), ...e2eFiles].map((p) => ({ file: p, text: read(p) }))];
  const seen = new Set();
  for (const { file, text } of missingFrom) {
    for (const re of [ASSET_REF, ROOT_REF]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text)) !== null) {
        const target = m[1];
        const key = `${file}|${target}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (!existsSync(join(ROOT, 'public', target))) {
          fail('assets:missing', `${file}:${lineOf(text, m.index)}: /${target}`);
        }
      }
    }
  }

  // 3. No asset path may be assembled at runtime from a template literal.
  for (const { file, text } of corpus) {
    const TEMPLATE = /`(?:\\[\s\S]|[^`\\])*`/g;
    let m;
    while ((m = TEMPLATE.exec(text)) !== null) {
      if (m[0].includes('/assets/') && m[0].includes('${')) {
        fail('assets:template', `${file}:${lineOf(text, m.index)}: dynamic /assets/ path`);
      }
    }
  }

  console.log(`assets: ${publicFiles.length} public files, ${unreferenced.length} unreferenced, ` +
    `${failures.filter((f) => f.startsWith('[assets:missing]')).length} missing references`);
}

// ---------- the other source checks ----------
function auditSource() {
  // Suppression comments (scripts/ excluded, see the header).
  const SUPPRESS = new RegExp(['eslint' + '-disable', '@ts' + '-ignore', '@ts' + '-expect-error', '@ts' + '-nocheck'].join('|'), 'g');
  scan('suppression', [...walk('src'), ...walk('e2e'), ...ROOT_CONFIGS], SUPPRESS);

  // No IndexedDB and no network APIs in the app.
  scan('network', walk('src').filter((p) => /\.(ts|tsx)$/.test(p)),
    /\bindexedDB\b|\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\b/g);

  // Integration terms in shipped sources only.
  const shippedText = [
    ...shippedSrc,
    'index.html',
    'vite.config.ts',
    ...publicFiles.filter((p) => TEXT_EXT.test(p)),
  ].filter((p) => existsSync(join(ROOT, p)));
  scan('integration', shippedText, /firebase|firestore|spotify|vercel|web-?push|vapid|googleapis|gstatic/gi);

  // Account-identity remnants.
  scan('identity', walk('src').filter((p) => /\.(ts|tsx)$/.test(p)), /\buid\b|\bcreatedBy\b|\bUserProfile\b/g);
  if (existsSync(join(ROOT, 'src/data/types.ts'))) {
    scan('identity', ['src/data/types.ts'], /^\s*(?:readonly\s+)?target\??\s*:/gm);
  }

  // Removed packages (plan §A2).
  const REMOVED = /^(?:firebase|firebase-admin|jimp|pnpm|sharp|web-push|@types\/web-push|@vercel\/node|@firebase\/.+|@img\/sharp-.+|@jimp\/.+)$/;
  const pkg = JSON.parse(read('package.json'));
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies', 'overrides']) {
    for (const name of Object.keys(pkg[field] ?? {})) {
      if (REMOVED.test(name)) fail('packages', `package.json ${field}: ${name}`);
    }
  }
  const lock = JSON.parse(read('package-lock.json'));
  for (const [key, entry] of Object.entries(lock.packages ?? {})) {
    const name = key.split('node_modules/').pop();
    if (key !== '' && REMOVED.test(name)) fail('packages', `package-lock.json entry: ${key}`);
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const dep of Object.keys(entry[field] ?? {})) {
        if (REMOVED.test(dep)) fail('packages', `package-lock.json ${key || '(root)'} ${field}: ${dep}`);
      }
    }
  }
}

if (!assetsOnly) auditSource();
auditAssets();

if (failures.length > 0) {
  console.error(`\naudit-source: FAILED (${failures.length} finding${failures.length === 1 ? '' : 's'})`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`audit-source${assetsOnly ? ' --assets' : ''}: PASSED`);
