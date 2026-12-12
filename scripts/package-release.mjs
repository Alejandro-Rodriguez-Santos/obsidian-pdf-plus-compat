import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, mkdir, copyFile, writeFile } from 'node:fs/promises';

const json = async path => JSON.parse(await readFile(path, 'utf8'));
const manifest = await json('manifest.json');
const pkg = await json('package.json');
const beta = await json('manifest-beta.json');
const versions = await json('versions.json');
assert.match(manifest.version, /^\d+\.\d+\.\d+-compat\.\d+$/);
assert.equal(manifest.id, 'pdf-plus', 'The fork replaces upstream; do not install both');
assert.equal(pkg.version, manifest.version);
assert.deepEqual(beta, manifest);
assert.equal(versions[manifest.version], manifest.minAppVersion);
if (process.env.EXPECTED_TAG) assert.equal(process.env.EXPECTED_TAG, manifest.version);
execFileSync(process.execPath, ['--check', 'main.js']);
const license = await readFile('LICENSE', 'utf8');
assert.ok((await readFile('main.js', 'utf8')).includes(license.trim()), 'MIT license must travel inside the BRAT bundle');

const dir = `.release/${manifest.version}`;
await mkdir(dir, { recursive: true });
// Explicit allowlist: never package vaults, settings, backups or node_modules.
const files = ['main.js', 'manifest.json', 'styles.css', 'LICENSE', 'THIRD_PARTY_LICENSES', 'FORK-NOTICE.md'];
const sums = [];
for (const name of files) {
    const data = await readFile(name);
    assert.ok(data.length, `${name} is empty`);
    await copyFile(name, `${dir}/${name}`);
    sums.push(`${createHash('sha256').update(data).digest('hex')}  ${name}`);
}
await writeFile(`${dir}/SHA256SUMS`, `${sums.join('\n')}\n`);
console.log(`BRAT assets prepared locally in ${dir}; nothing uploaded.`);
