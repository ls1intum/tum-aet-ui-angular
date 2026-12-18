import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// publint and AreTheTypesWrong are not dependencies of the project: they are fetched on demand with `pnpm dlx` at exactly these
// versions, so that they stay out of every install (about 46 packages). Bump a version here by hand when a newer tool is wanted.
// renovate: datasource=npm depName=publint
const PUBLINT_VERSION = '0.3.25';
// renovate: datasource=npm depName=@arethetypeswrong/cli
const ATTW_VERSION = '0.18.5';

const root = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(await readFile(resolve(root, 'dist-pack/package.json'), 'utf8'));
assert.equal(manifest.name, '@tumaet/ui-angular');
assert.notEqual(manifest.private, true);
assert.equal(manifest.type, 'module');
assert.equal(manifest.scripts, undefined, 'The published artifact must not contain lifecycle scripts');
assert.equal(manifest.devDependencies, undefined);
assert.equal(manifest.publishConfig.access, 'public');
// The published exports are the root, the stylesheet, `package.json` and the entry points that the source manifest declares, one per component directory.
const sourceManifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const entryPoints = Object.keys(sourceManifest.exports).filter((subpath) => subpath !== '.' && subpath !== './styles.css');
assert.ok(entryPoints.length > 0, 'The package declares no entry point of a component');
assert.deepEqual(Object.keys(manifest.exports).sort(), ['.', './package.json', './styles.css', ...entryPoints].sort());
for (const version of Object.values({ ...manifest.dependencies, ...manifest.peerDependencies })) {
    assert.doesNotMatch(version, /^(?:workspace|catalog|file|link):/);
}
const destination = resolve(root, 'build/package');
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
const [packed] = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', destination], { cwd: resolve(root, 'dist-pack'), encoding: 'utf8' }));
const files = packed.files.map(({ path }) => path);
const entries = ['.', ...entryPoints].map((subpath) => ({
    subpath,
    source: sourceManifest.exports[subpath],
    types: manifest.exports[subpath].types.slice(2),
    runtime: manifest.exports[subpath].default.slice(2),
}));
const entryFiles = entries.flatMap(({ types, runtime }) => [types, runtime]);
for (const required of ['package.json', 'README.md', 'LICENSE', 'styles.css', ...entryFiles]) {
    assert.ok(files.includes(required), `Missing published file: ${required}`);
}
for (const path of files) {
    assert.match(path, /^(?:package\.json|README\.md|LICENSE|styles\.css|fesm2022\/[^/]+\.mjs(?:\.map)?|types\/[^/]+\.d\.ts)$/u, `Unexpected published file: ${path}`);
}

// A workspace dependency can hide a missing peer. Conversely, an unused peer
// makes every application install a package no entry point needs.
const importedPackages = new Set();
for (const path of files.filter((file) => file.endsWith('.mjs') || file.endsWith('.d.ts'))) {
    const source = await readFile(resolve(root, 'dist-pack', path), 'utf8');
    for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
        if (fileName.startsWith('.')) continue;
        const parts = fileName.split('/');
        importedPackages.add(parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0]);
    }
}
const declaredPackages = new Set(Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies }));
assert.deepEqual(importedPackages, declaredPackages, 'The package must declare exactly the dependencies its JavaScript and declarations import');

// A subpath can resolve to valid files for the wrong component. Check each published entry against
// its source barrel, including type-only exports in declarations but excluding them from JavaScript.
const sources = entries.map(({ source }) => resolve(root, source));
const program = ts.createProgram([...sources, ...entryFiles.map((file) => resolve(root, 'dist-pack', file))], {
    allowJs: true,
    noResolve: true,
    noLib: true,
    types: [],
});
const checker = program.getTypeChecker();
function exportNames(file, runtimeOnly = false) {
    const module = program.getSourceFile(resolve(root, file));
    assert.ok(module, `Missing entry point: ${file}`);
    const symbol = checker.getSymbolAtLocation(module);
    assert.ok(symbol, `Expected an ES module: ${file}`);
    return checker
        .getExportsOfModule(symbol)
        .filter((member) => !runtimeOnly || !member.declarations?.some(ts.isTypeOnlyExportDeclaration))
        .map((member) => member.name)
        .sort();
}
for (const { subpath, source, types, runtime } of entries) {
    assert.deepEqual(exportNames('dist-pack/' + types), exportNames(source), `${subpath}: declaration exports differ from ${source}`);
    assert.deepEqual(exportNames('dist-pack/' + runtime), exportNames(source, true), `${subpath}: JavaScript exports differ from ${source}`);
}

const tarball = resolve(destination, packed.filename);
const options = { cwd: root, stdio: 'inherit' };
execFileSync('pnpm', ['dlx', `publint@${PUBLINT_VERSION}`, '--strict', tarball], options);
execFileSync('pnpm', ['dlx', `@arethetypeswrong/cli@${ATTW_VERSION}`, tarball, '--entrypoints', '.', ...entryPoints, '--profile', 'esm-only'], options);
const { integrity } = packed;
await writeFile(resolve(destination, 'package.json'), JSON.stringify({ filename: packed.filename, name: manifest.name, version: manifest.version, integrity }, null, 2) + '\n');
console.log(`Validated ${packed.filename} (${packed.size} bytes, ${files.length} files, ${integrity})`);
