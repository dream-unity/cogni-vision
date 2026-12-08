const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const builders = import('../scripts/build-release.mjs');
const sourceCommit = '1234567890abcdef1234567890abcdef12345678';

async function release(t) {
  const { buildRelease, validateRelease } = await builders;
  const temporary = mkdtempSync(join(tmpdir(), 'cognivision-release-'));
  t.after(() => rmSync(temporary, { recursive: true, force: true }));
  const outputDirectory = join(temporary, 'web-release');
  const result = buildRelease({ outputDirectory, sourceCommit });
  return { ...result, validateRelease, file: name => join(outputDirectory, name) };
}

test('standalone release preserves both games, relational engines and exact source bytes', async t => {
  const built = await release(t);
  for (const filename of [
    'index.html', 'mazevision/index.html', 'numbervision/index.html', 'sentience-n-back/index.html',
    'game.mjs', 'numbervision/game.mjs', 'progression.mjs',
    'mazevision/learn-level-1.png', 'relational.mjs', 'relational-high.mjs',
    'numbervision/relational.mjs', 'numbervision/relational-apex.mjs',
    'numbervision/legacy-engine-v1.mjs', '.nojekyll'
  ]) assert(existsSync(built.file(filename)), filename);
  const { projectRoot } = await builders;
  for (const filename of Object.keys(built.manifest.files).filter(filename => filename !== '.nojekyll')) {
    assert.deepEqual(readFileSync(built.file(filename)), readFileSync(join(projectRoot, filename)), filename);
  }
  for (const excluded of ['tests', 'scripts', 'docs', '.github', 'package.json', 'README.md']) {
    assert.equal(existsSync(built.file(excluded)), false, excluded);
  }
  assert.deepEqual(built.manifest.routes, ['/cognivision/', '/cognivision/mazevision/', '/cognivision/numbervision/', '/cognivision/sentience-n-back/']);
  assert.equal(built.manifest.sourceCommit, sourceCommit);
  assert.equal(built.validateRelease(built.outputDirectory, { expectedSourceCommit: sourceCommit }).routes, 4);
});

test('release manifest accounts for every asset and detects altered bytes', async t => {
  const built = await release(t);
  for (const [filename, entry] of Object.entries(built.manifest.files)) {
    const bytes = readFileSync(built.file(filename));
    assert.equal(entry.bytes, bytes.length, filename);
    assert.equal(entry.sha256, createHash('sha256').update(bytes).digest('hex'), filename);
  }
  writeFileSync(built.file('suite-icon.svg'), `${readFileSync(built.file('suite-icon.svg'), 'utf8')}\n`);
  assert.throws(() => built.validateRelease(built.outputDirectory), /Release digest mismatch: suite-icon\.svg/);
});

test('NumberVision cannot regress to a resource outside the suite', async t => {
  const built = await release(t);
  const html = readFileSync(built.file('numbervision/index.html'), 'utf8');
  writeFileSync(built.file('numbervision/index.html'), html.replace('src="./game.mjs', 'src="../../numbervision/game.mjs'));
  assert.throws(() => built.validateRelease(built.outputDirectory), /Resource leaves the standalone release/);
});

test('a missing module dependency blocks publication', async t => {
  const built = await release(t);
  rmSync(built.file('numbervision/legacy-engine-v1.mjs'));
  assert.throws(() => built.validateRelease(built.outputDirectory), /Missing local resource.*legacy-engine-v1/);
});

test('a missing stylesheet asset blocks publication', async t => {
  const built = await release(t);
  writeFileSync(built.file('suite.css'), `${readFileSync(built.file('suite.css'), 'utf8')}\n.test { background: url(missing-texture.png); }\n`);
  assert.throws(() => built.validateRelease(built.outputDirectory), /Missing local resource.*missing-texture\.png/);
});

test('invalid JavaScript or mismatched source provenance blocks publication', async t => {
  const built = await release(t);
  assert.throws(() => built.validateRelease(built.outputDirectory, { expectedSourceCommit: 'f'.repeat(40) }), /expected source commit/);
  writeFileSync(built.file('game.mjs'), 'export const broken = ;');
  assert.throws(() => built.validateRelease(built.outputDirectory), SyntaxError);
});
