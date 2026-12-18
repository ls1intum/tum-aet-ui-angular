import { spawnSync } from 'node:child_process';
import { globSync } from 'node:fs';
import { posix } from 'node:path';
import manifest from '../package.json' with { type: 'json' };

// Use the public name. In particular, "set-inputs" lives under src/lib/internal.
const [name, ...extra] = process.argv.slice(2);
const target = manifest.exports[`./${name}`];
if (!name || extra.length || !target?.startsWith('./src/lib/') || !target.endsWith('/index.ts')) {
    console.error('Pass one public component name, for example pnpm validate:component button.');
    process.exit(1);
}

const directory = posix.dirname(target).slice(2);
const specs = globSync(`${directory}/**/*.spec.ts`);
const stories = globSync(`${directory}/**/*.stories.ts`);
if (!specs.length && !stories.length) {
    console.error(`No unit tests or stories found in ${directory}.`);
    process.exit(1);
}

function run(script, ...args) {
    const result = spawnSync('pnpm', ['run', script, ...args], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`Checking ${directory} (${specs.length} unit files, ${stories.length} story files per theme)`);
if (!specs.length) console.log('Stories only. This entry has no unit tests.');
if (!stories.length) console.log('Unit tests only. This entry has no stories.');

if (specs.length) run('test', `--include=${directory}`);
if (stories.length) {
    run('storybook:prepare');
    // Run each theme separately so an empty project cannot hide behind a passing one.
    for (const theme of ['light', 'dark']) {
        run('storybook:test:prepared', `--project=storybook-${theme}`, '--passWithNoTests=false', ...stories);
    }
}
