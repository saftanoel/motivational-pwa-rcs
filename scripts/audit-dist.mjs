#!/usr/bin/env node
// Build-output audit (plan §A8.3). Run after `vite build`. Plain Node, no network.
// Exits 1 on any finding.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const MAX_BYTES = 3 * 1024 * 1024; // must match injectManifest.maximumFileSizeToCacheInBytes
const ELIGIBLE = /\.(js|css|html|png|jpg|svg|webmanifest|woff2)$/; // must match injectManifest.globPatterns
const TEXT = /\.(js|css|html|webmanifest|svg|json)$/;
// Every absolute URL in the shipped text must start with one of these. Widening
// this list needs a comment here explaining why the new prefix is not a request.
const URL_ALLOWLIST = [
  'http://www.w3.org/', // XML/SVG namespace identifiers, never fetched
  'https://react.dev/errors/', // React's production error-decoder links, only printed in messages
];
// Exact strings (not prefixes) found in third-party code during A8, each checked in
// context in the built bundle. None is ever requested; any other URL still fails.
const URL_EXACT_ALLOWLIST = new Map([
  // react-router: fallback base for `new URL(path, base)` parsing when window.location
  // has no origin. Used only to parse strings, never fetched.
  ['http://localhost', 'react-router URL-parsing base'],
  // react-router: text inside the "must be used within a data router" error message.
  ['https://reactrouter.com/en/main/routers/picking-a-router', 'react-router error-message text'],
  // react-router: text inside the warning for browsers without URLSearchParams.
  ['https://github.com/ungap/url-search-params', 'react-router warning-message text'],
  // workbox-precaching (sw.js): text inside a console.warn about precache entries.
  ['https://bit.ly/wb-precache', 'Workbox warning-message text'],
]);

const failures = [];
const fail = (check, detail) => failures.push(`[${check}] ${detail}`);
const toPosix = (p) => p.split(sep).join('/');

function walk(absDir) {
  const out = [];
  for (const name of readdirSync(absDir)) {
    const child = join(absDir, name);
    if (statSync(child).isDirectory()) out.push(...walk(child));
    else out.push(toPosix(relative(DIST, child)));
  }
  return out.sort();
}

if (!existsSync(join(DIST, 'sw.js'))) {
  console.error('audit-dist: FAILED: dist/sw.js not found (run `npm run build` first)');
  process.exit(1);
}
const distFiles = walk(DIST);

// 1. Precache manifest entries injected into sw.js.
const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
const precache = new Set();
const revisions = new Map();
let rawEntries = 0;
for (const re of [/\{"revision":(null|"[^"]*"),"url":"([^"]+)"\}/g, /\{revision:(null|"[^"]*"),url:"([^"]+)"\}/g,
  /\{"url":"([^"]+)","revision":(null|"[^"]*")\}/g, /\{url:"([^"]+)",revision:(null|"[^"]*")\}/g]) {
  let m;
  while ((m = re.exec(sw)) !== null) {
    const urlFirst = !m[1].startsWith('"') && m[1] !== 'null';
    const url = (urlFirst ? m[1] : m[2]).replace(/^\//, '');
    const revision = urlFirst ? m[2] : m[1];
    rawEntries++;
    precache.add(url);
    // The plugin adds the web manifest and its icons on top of the glob, so a URL may
    // appear twice. That is harmless only if both entries carry the same revision.
    if (revisions.has(url) && revisions.get(url) !== revision) {
      fail('precache', `${url} appears with different revisions (${revisions.get(url)} vs ${revision})`);
    }
    revisions.set(url, revision);
  }
}
const urlCount = (sw.match(/"url":"[^"]+"|\burl:"[^"]+"/g) ?? []).length;
if (urlCount !== rawEntries) fail('precache', `parsed ${rawEntries} entries but sw.js has ${urlCount} url fields`);
if (precache.size === 0) fail('precache', 'no precache entries found in dist/sw.js');

// 2. Eligible files ↔ manifest, and the size limit.
for (const file of distFiles) {
  if (file === 'sw.js' || !ELIGIBLE.test(file)) continue;
  const size = statSync(join(DIST, file)).size;
  if (size > MAX_BYTES) fail('size', `${file} is ${size} bytes (> ${MAX_BYTES})`);
  if (!precache.has(file)) fail('precache', `${file} is not precached`);
}
for (const entry of precache) {
  if (!existsSync(join(DIST, entry))) fail('precache', `manifest entry ${entry} does not exist in dist/`);
}

// 3. Required entries.
const required = [
  ['index.html', (e) => e === 'index.html'],
  ['manifest.webmanifest', (e) => e === 'manifest.webmanifest'],
  ['Outfit latin woff2', (e) => /(^|\/)outfit-latin-wght-normal[^/]*\.woff2$/.test(e)],
  ['Outfit latin-ext woff2', (e) => /(^|\/)outfit-latin-ext-wght-normal[^/]*\.woff2$/.test(e)],
  ['Pixelify Sans latin woff2', (e) => /(^|\/)pixelify-sans-latin-wght-normal[^/]*\.woff2$/.test(e)],
  ['Pixelify Sans latin-ext woff2', (e) => /(^|\/)pixelify-sans-latin-ext-wght-normal[^/]*\.woff2$/.test(e)],
];
// Every image under public/ (the source audit proves each one is referenced).
function walkPublic(absDir) {
  const out = [];
  for (const name of readdirSync(absDir)) {
    const child = join(absDir, name);
    if (statSync(child).isDirectory()) out.push(...walkPublic(child));
    else out.push(toPosix(relative(join(ROOT, 'public'), child)));
  }
  return out;
}
for (const img of walkPublic(join(ROOT, 'public')).filter((p) => /\.(png|jpg|svg)$/.test(p))) {
  required.push([img, (e) => e === img]);
}
for (const [label, test] of required) {
  if (![...precache].some(test)) fail('required', `${label} is missing from the precache`);
}

// 4. Absolute URLs in shipped text files.
const exactHits = new Set();
for (const file of distFiles.filter((f) => TEXT.test(f))) {
  const text = readFileSync(join(DIST, file), 'utf8');
  const re = /https?:\/\/[^\s"'`<>)\\]*/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const url = m[0].replace(/[.,;:]+$/, ''); // sentence punctuation after a URL in a message
    if (URL_ALLOWLIST.some((prefix) => url.startsWith(prefix))) continue;
    if (URL_EXACT_ALLOWLIST.has(url)) {
      exactHits.add(url);
      continue;
    }
    fail('url', `${file}: ${url}`);
  }
}

// 5. index.html: one manifest link; every href/src resolves inside dist/.
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const manifestLinks = html.match(/<link\b[^>]*\brel=["']manifest["'][^>]*>/g) ?? [];
if (manifestLinks.length !== 1) fail('html', `expected exactly 1 manifest link, found ${manifestLinks.length}`);
for (const m of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)) {
  const ref = m[1];
  if (/^[a-z]+:/i.test(ref) || ref.startsWith('//')) {
    fail('html', `external reference ${ref}`);
    continue;
  }
  const path = ref.replace(/^\//, '').split(/[?#]/)[0];
  if (!existsSync(join(DIST, path))) fail('html', `${ref} does not resolve inside dist/`);
}

// 6. Icon headers and manifest icon declarations.
function pngHeader(file) {
  const b = readFileSync(join(DIST, file));
  const sig = '89504e470d0a1a0a';
  if (b.subarray(0, 8).toString('hex') !== sig || b.subarray(12, 16).toString('latin1') !== 'IHDR') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25] };
}
for (const [file, size] of [['pwa-192.png', 192], ['pwa-512.png', 512], ['apple-touch-icon.png', 180]]) {
  if (!existsSync(join(DIST, file))) {
    fail('icons', `${file} is missing`);
    continue;
  }
  const h = pngHeader(file);
  if (!h) fail('icons', `${file} is not a PNG`);
  else {
    if (h.width !== size || h.height !== size) fail('icons', `${file} is ${h.width}x${h.height}, expected ${size}x${size}`);
    if (h.colorType !== 2) fail('icons', `${file} has PNG colour type ${h.colorType}, expected 2 (RGB, no alpha)`);
  }
}
const manifest = JSON.parse(readFileSync(join(DIST, 'manifest.webmanifest'), 'utf8'));
const icons = (manifest.icons ?? []).map((i) => `${i.src}|${i.sizes}|${i.type}|${i.purpose}`).sort();
const expectedIcons = ['pwa-192.png|192x192|image/png|any', 'pwa-512.png|512x512|image/png|any'];
if (JSON.stringify(icons) !== JSON.stringify(expectedIcons)) {
  fail('icons', `manifest icons ${JSON.stringify(icons)}, expected ${JSON.stringify(expectedIcons)}`);
}

console.log(`audit-dist: ${rawEntries} precache entries (${precache.size} unique URLs), ${distFiles.length} files in dist/`);
if (exactHits.size > 0) {
  console.log(`audit-dist: exact-allowlisted third-party URL strings present: ${[...exactHits].sort().join(', ')}`);
}
if (failures.length > 0) {
  console.error(`\naudit-dist: FAILED (${failures.length} finding${failures.length === 1 ? '' : 's'})`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('audit-dist: PASSED');
