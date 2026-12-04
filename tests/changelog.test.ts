import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { releases } from '../src/changelog.ts';
import { VERSION } from '../src/model.ts';

test('release history is newest-first and matches the app and package versions', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  const markdown = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  assert.equal(releases[0]?.version, VERSION);
  assert.equal(pkg.version, VERSION);
  assert.equal(lock.version, VERSION);
  assert.equal(lock.packages[''].version, VERSION);
  const versions = releases.map(release => release.version);
  assert.equal(new Set(versions).size, versions.length);
  const compare = (a: string, b: string) => {
    const av = a.split('.').map(Number), bv = b.split('.').map(Number);
    return (bv[0]! - av[0]!) || (bv[1]! - av[1]!) || (bv[2]! - av[2]!);
  };
  assert.deepEqual([...versions].sort(compare), versions);
  for (const release of releases) {
    assert.ok(markdown.includes('## ' + release.version + ' — ' + release.title));
    for (const change of release.changes) assert.ok(markdown.includes('- ' + change));
  }
});
