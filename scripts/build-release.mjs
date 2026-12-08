import {
  copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync,
  rmSync, statSync, writeFileSync
} from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export const mountPath = '/cognivision/';
const origin = 'https://release.invalid';
const runtimeDirectories = ['mazevision', 'numbervision', 'sentience-n-back'];
const runtimeExtensions = new Set([
  '.html', '.css', '.js', '.mjs', '.svg', '.png', '.jpg', '.jpeg', '.webp',
  '.gif', '.ico', '.avif', '.mp3', '.ogg', '.opus', '.wav', '.mp4', '.webm',
  '.woff', '.woff2', '.ttf', '.otf', '.json'
]);
const metadataFiles = new Set(['package.json', 'package-lock.json', 'release.json']);
const requiredRoutes = ['index.html', 'mazevision/index.html', 'numbervision/index.html', 'sentience-n-back/index.html'];
const portablePath = filename => filename.split(sep).join('/');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const assert = (condition, message) => { if (!condition) throw new Error(message); };

function walk(directory, prefix = '') {
  return readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
    const filename = join(directory, entry.name);
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    assert(!entry.isSymbolicLink(), `Release paths must not be symbolic links: ${path}`);
    if (entry.isDirectory()) return walk(filename, path);
    assert(entry.isFile(), `Unsupported release entry: ${path}`);
    return [path];
  });
}

function sourceFiles(sourceDirectory) {
  const files = readdirSync(sourceDirectory, { withFileTypes: true })
    .filter(entry => !entry.isDirectory() && runtimeExtensions.has(extname(entry.name).toLowerCase()) && !metadataFiles.has(entry.name))
    .map(entry => entry.name);
  for (const directory of runtimeDirectories) {
    const source = join(sourceDirectory, directory);
    assert(existsSync(source) && lstatSync(source).isDirectory(), `Missing runtime directory: ${directory}`);
    files.push(...walk(source, directory).filter(path => runtimeExtensions.has(extname(path).toLowerCase())));
  }
  for (const file of files) assert(lstatSync(join(sourceDirectory, file)).isFile(), `Runtime file must be a regular file: ${file}`);
  return files.sort();
}

function attributes(source) {
  const result = {};
  for (const match of source.matchAll(/([^\s=/'"<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    result[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return result;
}

function localReference(reference, owner, directory, { navigation = false, module = false } = {}) {
  const value = reference.trim().replace(/&amp;/g, '&');
  assert(value.length > 0, `Empty resource reference in ${owner}`);
  if (value.startsWith('#')) return;
  if (/^data:/i.test(value)) {
    assert(!module, `Module must be a local file in ${owner}: ${reference}`);
    return;
  }
  if (navigation && /^(?:https?:|mailto:|tel:)/i.test(value)) return;
  if (module) assert(/^(?:\.{1,2}\/|\/)/.test(value), `Bare or remote module import in ${owner}: ${reference}`);
  const url = new URL(value, `${origin}${mountPath}${owner}`);
  assert(url.origin === origin, `Resource leaves the standalone release in ${owner}: ${reference}`);
  if (navigation && url.pathname === '/') return; // Main website link, intentionally outside the suite.
  const pathname = decodeURIComponent(url.pathname);
  assert(pathname === mountPath.slice(0, -1) || pathname.startsWith(mountPath), `Resource leaves the standalone release in ${owner}: ${reference}`);
  const withinRelease = pathname === mountPath.slice(0, -1) ? '' : pathname.slice(mountPath.length);
  let destination = resolve(directory, withinRelease);
  const relativeDestination = relative(directory, destination);
  assert(relativeDestination !== '..' && !relativeDestination.startsWith(`..${sep}`), `Resource escapes the release in ${owner}: ${reference}`);
  if (existsSync(destination) && statSync(destination).isDirectory()) destination = join(destination, 'index.html');
  assert(existsSync(destination) && lstatSync(destination).isFile(), `Missing local resource in ${owner}: ${reference}`);
  return portablePath(relative(directory, destination));
}

function validateCss(source, owner, directory) {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi)) {
    localReference(match[1] ?? match[2] ?? match[3], owner, directory);
  }
  for (const match of css.matchAll(/@import\s+(?:"([^"]+)"|'([^']+)')/gi)) {
    localReference(match[1] ?? match[2], owner, directory);
  }
}

function validateModule(source, owner, directory) {
  assert(typeof vm.SourceTextModule === 'function', 'Run this check with node --experimental-vm-modules.');
  const parsed = new vm.SourceTextModule(source, { identifier: owner });
  for (const specifier of parsed.dependencySpecifiers) localReference(specifier, owner, directory, { module: true });
  // Static imports are parsed by Node. Dynamic imports must also be literal local
  // paths so an unexecuted build can establish the complete dependency graph.
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const match of withoutComments.matchAll(/\bimport\s*\(\s*([^)]*)\)/g)) {
    const literal = match[1].match(/^(['"])([^'"\r\n]+)\1\s*$/);
    assert(literal, `Dynamic import must use a literal local path in ${owner}`);
    localReference(literal[2], owner, directory, { module: true });
  }
}

function validateHtml(source, owner, directory) {
  let html = source.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<script\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/script\s*>/gi, (_, raw, body) => {
    const attrs = attributes(raw);
    if (attrs.src) localReference(attrs.src, owner, directory);
    else if (body.trim()) {
      if (attrs.type === 'module') validateModule(body, owner, directory);
      else if (!attrs.type || /^(?:text|application)\/javascript$/i.test(attrs.type)) new vm.Script(body, { filename: owner });
    }
    return '';
  });
  html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (_, css) => {
    validateCss(css, owner, directory);
    return '';
  });
  for (const match of html.matchAll(/<([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const tag = match[1].toLowerCase();
    const attrs = attributes(match[2]);
    if (attrs.style) validateCss(attrs.style, owner, directory);
    if (attrs.src) localReference(attrs.src, owner, directory);
    if (attrs.poster) localReference(attrs.poster, owner, directory);
    if (tag === 'object' && attrs.data) localReference(attrs.data, owner, directory);
    if (tag === 'base') throw new Error(`A base URL could escape the standalone release: ${owner}`);
    if (tag === 'a' && attrs.href) localReference(attrs.href, owner, directory, { navigation: true });
    if (tag === 'link' && attrs.href && /(?:^|\s)(?:stylesheet|icon|preload|modulepreload|prefetch)(?:\s|$)/i.test(attrs.rel ?? '')) {
      localReference(attrs.href, owner, directory);
    }
    if (attrs.srcset) {
      for (const candidate of attrs.srcset.split(',')) {
        localReference(candidate.trim().split(/\s+/)[0], owner, directory);
      }
    }
  }
}

export function validateRelease(directory, { expectedSourceCommit } = {}) {
  directory = resolve(directory);
  const files = walk(directory);
  for (const route of requiredRoutes) assert(files.includes(route), `Missing public route: ${route}`);
  assert(files.includes('.nojekyll'), 'The release must include .nojekyll.');
  for (const filename of files) {
    const extension = extname(filename).toLowerCase();
    if (!['.html', '.css', '.js', '.mjs'].includes(extension)) continue;
    const source = readFileSync(join(directory, filename), 'utf8');
    if (extension === '.html') validateHtml(source, filename, directory);
    else if (extension === '.css') validateCss(source, filename, directory);
    else if (extension === '.mjs') validateModule(source, filename, directory);
    else new vm.Script(source, { filename });
  }
  if (files.includes('release.json')) {
    const manifest = JSON.parse(readFileSync(join(directory, 'release.json'), 'utf8'));
    assert(manifest.schemaVersion === 1 && manifest.mountPath === mountPath, 'Unexpected release manifest format.');
    assert(manifest.sourceCommit === null || /^[a-f0-9]{40}$/.test(manifest.sourceCommit), 'Release source commit must be a complete Git SHA or null for an uncommitted local build.');
    if (expectedSourceCommit !== undefined) assert(manifest.sourceCommit === expectedSourceCommit, 'Release manifest does not match the expected source commit.');
    const actual = files.filter(filename => filename !== 'release.json').sort();
    assert(JSON.stringify(Object.keys(manifest.files).sort()) === JSON.stringify(actual), 'Release manifest file list differs from the published files.');
    for (const filename of actual) {
      const bytes = readFileSync(join(directory, filename));
      const recorded = manifest.files[filename];
      assert(recorded.sha256 === digest(bytes) && recorded.bytes === bytes.length, `Release digest mismatch: ${filename}`);
    }
  } else if (expectedSourceCommit !== undefined) {
    throw new Error('Missing release.json provenance manifest.');
  }
  return { files: files.length, routes: requiredRoutes.length };
}

function commitFor(sourceDirectory) {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: sourceDirectory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}

export function buildRelease({ sourceDirectory = projectRoot, outputDirectory = join(projectRoot, 'dist/web-release'), sourceCommit = commitFor(sourceDirectory) } = {}) {
  sourceDirectory = resolve(sourceDirectory);
  outputDirectory = resolve(outputDirectory);
  assert(outputDirectory !== sourceDirectory && !sourceDirectory.startsWith(`${outputDirectory}${sep}`), 'Release output must not contain the source checkout.');
  assert(sourceCommit === null || /^[a-f0-9]{40}$/.test(sourceCommit), 'Source commit must be a complete Git SHA.');
  const files = sourceFiles(sourceDirectory);
  rmSync(outputDirectory, { recursive: true, force: true });
  mkdirSync(outputDirectory, { recursive: true });
  for (const filename of files) {
    const destination = join(outputDirectory, filename);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(sourceDirectory, filename), destination);
  }
  writeFileSync(join(outputDirectory, '.nojekyll'), '');
  validateRelease(outputDirectory);
  const manifest = {
    schemaVersion: 1,
    sourceRepository: 'https://github.com/dream-unity/cogni-vision',
    sourceCommit,
    mountPath,
    routes: ['/', '/mazevision/', '/numbervision/', '/sentience-n-back/'].map(route => `${mountPath.slice(0, -1)}${route}`),
    files: Object.fromEntries(walk(outputDirectory).map(filename => {
      const bytes = readFileSync(join(outputDirectory, filename));
      return [filename, { sha256: digest(bytes), bytes: bytes.length }];
    }))
  };
  writeFileSync(join(outputDirectory, 'release.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const stats = validateRelease(outputDirectory, { expectedSourceCommit: sourceCommit });
  return { outputDirectory, manifest, ...stats };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === '--verify') {
      const directory = resolve(process.argv[3] ?? join(projectRoot, 'dist/web-release'));
      const stats = validateRelease(directory, { expectedSourceCommit: process.env.GITHUB_SHA });
      assert(existsSync(join(directory, 'release.json')), 'Missing release.json provenance manifest.');
      console.log(`Verified ${stats.files} release files and ${stats.routes} public routes in ${directory}.`);
    } else {
      const result = buildRelease();
      console.log(`Built ${result.files} files and ${result.routes} public routes in dist/web-release. Source commit: ${result.manifest.sourceCommit ?? 'uncommitted local checkout'}.`);
    }
  } catch (error) {
    console.error(`Release check failed: ${error.message}`);
    process.exitCode = 1;
  }
}
