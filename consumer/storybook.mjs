import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Compile exactly the snippets served by Storybook, with no path aliases or imports from this checkout.
export async function checkExamples(storybook, consumer) {
    const read = async (path) => JSON.parse(await readFile(resolve(storybook, path), 'utf8'));
    const { entries } = await read('index.json');
    const { components } = await read('manifests/components.json');
    const files = [];
    const covered = new Set();

    for (const [id, component] of Object.entries(components)) {
        assert.match(id, /^[a-z0-9-]+$/);
        const path = `services/core/story-docs/${id}.json`;
        assert.equal(component.stories.$ref, `../${path}#/components/${id}`);
        const { stories } = (await read(path)).components[id];
        const examples = Object.values(stories).filter((story) => story.snippet);
        assert.ok(examples.length, `Missing standalone Angular example for ${id}`);
        for (const { id: storyId, snippet } of examples) {
            assert.match(storyId, /^[a-z0-9-]+$/);
            assert.match(snippet, /from ['"]@tumaet\/ui-angular\//, `Use a public component import in ${storyId}`);
            covered.add(entries[storyId].importPath);
            const file = `${storyId}.ts`;
            await writeFile(resolve(consumer, file), snippet);
            files.push(file);
        }
    }

    assert.ok(files.length, 'Storybook produced no Angular examples');
    const docs = new Set(
        Object.values(entries)
            .filter((entry) => entry.type === 'docs' && entry.tags.includes('autodocs'))
            .map((entry) => entry.importPath),
    );
    for (const entry of Object.values(entries)) {
        if (entry.type === 'story' && entry.importPath.startsWith('./src/lib/')) {
            assert.ok(docs.has(entry.importPath), `Missing AutoDocs for ${entry.importPath}`);
            assert.ok(covered.has(entry.importPath), `Missing public example in ${entry.importPath}`);
        }
    }
    await writeFile(resolve(consumer, 'tsconfig.examples.json'), JSON.stringify({ extends: './tsconfig.json', files, compilerOptions: { noEmit: true } }));
    execFileSync('npm', ['exec', '--offline', '--', 'ngc', '-p', 'tsconfig.examples.json'], { cwd: consumer, stdio: 'inherit' });
    console.log(`Compiled ${files.length} Storybook examples against the packed library.`);
}
