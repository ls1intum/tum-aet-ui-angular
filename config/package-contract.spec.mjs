import { globSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';
import semver from 'semver';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

// The contract of the published package that its sources must keep: versions, artifacts, entry points, styles and themes.
const repoRoot = resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(resolve(repoRoot, file), 'utf8');
const packageJson = JSON.parse(read('package.json'));
const workspace = parse(read('pnpm-workspace.yaml'));
const libraryBuild = JSON.parse(read('angular.json')).projects['tum-aet-ui'].architect.build;
const publicApi = read('src/public-api.ts');
const packageTailwind = read('tailwind.css');
const packageTailwindTheme = read('tailwind-theme.css');
const packageStyleBuilder = read('build-styles.mjs');
const packageRuntimeFiles = globSync(['src/**/*.{html,css,ts}'], { cwd: repoRoot })
    .filter((file) => !file.endsWith('.spec.ts') && !file.endsWith('.stories.ts'))
    .map((file) => ({ file, source: read(file) }));
const packageRuntimeSources = packageRuntimeFiles.map(({ source }) => source).join('\n');
const packageTemplates = globSync('src/**/*.html', { cwd: repoRoot }).map((file) => ({ file, source: read(file) }));
const packageStyles = globSync(['src/**/*.css', 'tailwind.css', 'tailwind-theme.css', 'themes.css'], { cwd: repoRoot })
    .map((file) => read(file))
    .join('\n');
const referenceTheme = postcss.parse(read('themes.css'));

function themeProperties(selector) {
    const properties = {};
    referenceTheme.walkRules((rule) => {
        if (rule.selectors.includes(selector)) {
            rule.walkDecls(/^--tumaet-ui-/, ({ prop, value }) => {
                properties[prop] = value;
            });
        }
    });
    return properties;
}

function uniqueSorted(values) {
    return [...new Set(values)].sort();
}

function componentElementSelectors(source) {
    return [...source.matchAll(/selector:\s*['`](tumaet-ui-[\w-]+)['`]/g)].map((match) => match[1]);
}

function ruleElementSelectors(rule) {
    return uniqueSorted([...(rule?.selector ?? '').matchAll(/(?<![.\w-])(tumaet-ui-[\w-]+)/g)].map((match) => match[1]));
}

function physicalTailwindUtilities(files) {
    return files.flatMap(({ file, source }) =>
        [...source.matchAll(/\btumaet:[^\s"'`]+/g)]
            .map((match) => match[0])
            .filter((className) => {
                const utility = className.split(':').at(-1);
                return /^(?:!?-?(?:left|right|ml|mr|pl|pr)(?:-|$)|text-(?:left|right)$)/.test(utility);
            })
            .map((className) => `${file}: ${className}`),
    );
}

function relativeLuminance(color) {
    const channels = cssColorChannels(color).map((value) => {
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function cssColorChannels(color) {
    if (color.startsWith('#')) {
        const normalized = color.length === 4 ? `#${[...color.slice(1)].map((channel) => channel.repeat(2)).join('')}` : color;
        return normalized
            .slice(1)
            .match(/.{2}/g)
            .map((channel) => Number.parseInt(channel, 16) / 255);
    }
    const match = /^rgb\(([\d.]+)%?,\s*([\d.]+)%?,\s*([\d.]+)%?\)$/.exec(color);
    if (!match) {
        throw new Error(`Unsupported CSS color: ${color}`);
    }
    const percentage = color.includes('%');
    return match.slice(1).map((channel) => Number.parseFloat(channel) / (percentage ? 100 : 255));
}

function mixColors(first, second, firstWeight) {
    return cssColorChannels(first).map((channel, index) => channel * firstWeight + cssColorChannels(second)[index] * (1 - firstWeight));
}

function relativeLuminanceChannels(channels) {
    const linear = channels.map((value) => {
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(first, second) {
    const firstLuminance = Array.isArray(first) ? relativeLuminanceChannels(first) : relativeLuminance(first);
    const secondLuminance = Array.isArray(second) ? relativeLuminanceChannels(second) : relativeLuminance(second);
    const lighter = Math.max(firstLuminance, secondLuminance);
    const darker = Math.min(firstLuminance, secondLuminance);
    return (lighter + 0.05) / (darker + 0.05);
}

describe('@tumaet/ui-angular package contract', () => {
    it('pins development versions and keeps peer ranges at the versions it is built and tested with', () => {
        for (const [name, version] of Object.entries({ ...packageJson.dependencies, ...packageJson.devDependencies })) {
            expect(semver.valid(version), `${name} must be pinned to an exact version`).toBe(version);
        }
        for (const [name, range] of Object.entries(packageJson.peerDependencies)) {
            const developmentVersion = packageJson.devDependencies[name];
            expect(semver.validRange(range), `${name} must declare a consumer compatibility range`).not.toBeNull();
            expect(developmentVersion, `${name} must be installed for development`).toBeDefined();
            expect(semver.satisfies(developmentVersion, range), `${name} must support the version it is tested with`).toBe(true);
            if (name.startsWith('@angular/')) {
                expect(semver.minVersion(range)?.version, `${name} consumers must support the Angular version that builds the library`).toBe(developmentVersion);
            }
        }
        for (const [name, version] of Object.entries(packageJson.devDependencies)) {
            if (workspace.overrides?.[name]) {
                expect(version, `${name}: the development version and the override must describe the same installed version`).toBe(workspace.overrides[name]);
            }
        }
    });

    it('keeps development and production artifacts identical except for preserving watch output', () => {
        const { production, development, pack } = libraryBuild.configurations;

        expect(libraryBuild.builder).toBe('@angular/build:library');
        expect(libraryBuild.defaultConfiguration).toBe('production');
        expect(libraryBuild.options.tsConfig).toBe('tsconfig.lib.prod.json');
        // The style check reads the package from this directory.
        expect(libraryBuild.options.outputPath).toBe('dist');
        expect(packageJson.scripts['pack:check']).toContain('--configuration pack');
        expect(production).toEqual({});
        // The development build only differs in what a watching consumer needs: full compilation and an output
        // directory that is not wiped between rebuilds.
        expect(development).toEqual({ tsConfig: 'tsconfig.lib.json', deleteOutputPath: false });
        expect(pack).toEqual({ outputPath: 'dist-pack' });
        expect(pack.outputPath).not.toBe(libraryBuild.options.outputPath);
        expect(packageJson.exports['.']).toBe('./src/public-api.ts');
    });

    it('declares a public package and one complete stylesheet subpath', () => {
        expect(packageJson.private).not.toBe(true);
        expect(packageJson.publishConfig).toEqual({ access: 'public', registry: 'https://registry.npmjs.org/' });
        expect(packageJson.files).toEqual(expect.arrayContaining(['fesm2022', 'types', 'styles.css', 'README.md', 'LICENSE']));
        expect(packageJson.files).not.toContain('themes.css');
        expect(packageJson.files).not.toContain('tailwind-theme.css');
        expect(packageJson.sideEffects).toEqual(['./styles.css']);
        expect(packageJson.exports).toMatchObject({
            './styles.css': './styles.css',
        });
        expect(packageJson.exports).not.toHaveProperty('./themes.css');
        expect(packageJson.exports).not.toHaveProperty('./tailwind-theme.css');
        expect(libraryBuild.options.assets).toContain('styles.css');
        expect(libraryBuild.options.assets).not.toContain('themes.css');
        expect(libraryBuild.options.assets).not.toContain('tailwind-theme.css');
    });

    describe('entry points', () => {
        const libraryRoot = resolve(repoRoot, 'src/lib');
        const componentDirectories = readdirSync(libraryRoot, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name);
        const subpathEntries = Object.entries(packageJson.exports).filter(([subpath]) => subpath !== '.' && subpath !== './styles.css');

        /** The names that an `export { ... } from '<specifier>'` statement list exports, with `type ` where the name is exported as a type. */
        function exportedNames(source, fileName, moduleSpecifier) {
            const names = [];
            for (const statement of ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true).statements) {
                expect(ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause), `${fileName}: ${statement.getText()}`).toBe(true);
                if (moduleSpecifier(statement.moduleSpecifier.text)) {
                    names.push(...statement.exportClause.elements.map((element) => `${statement.isTypeOnly || element.isTypeOnly ? 'type ' : ''}${element.name.text}`));
                }
            }
            return names.sort();
        }

        it('offers one entry point per component directory and no other', () => {
            // A bundler that splits code per file (esbuild) loads everything that a lazy route takes from the package root, so a component that
            // has no entry point of its own cannot stay out of the routes that do not use it.
            expect(subpathEntries.map(([, target]) => target).sort()).toEqual(componentDirectories.map((directory) => `./src/lib/${directory}/index.ts`).sort());
            expect(new Set(subpathEntries.map(([subpath]) => subpath)).size).toBe(subpathEntries.length);
        });

        it('names public UI exports consistently and identifies SDK parts by family', () => {
            const names = exportedNames(publicApi, 'public-api.ts', () => true);
            // These type aliases keep 0.4.1 table imports working. setInputs works with any Angular component.
            const exceptions = new Set(['type ColumnDef', 'type CellRendererParams', 'type CellTemplateRef', 'setInputs']);
            for (const name of names) {
                if (!exceptions.has(name)) expect(name).toMatch(/^(?:type TumAetUi[A-Z]|TumAetUi[A-Z]|tumAetUi[A-Z]|provideTumAetUi[A-Z]|TUM_AET_UI_)/);
            }
            for (const directory of componentDirectories) {
                const file = `src/lib/${directory}/index.ts`;
                const parts = exportedNames(read(file), file, (specifier) => specifier.endsWith('.parts'));
                if (parts.length === 0) continue;
                const family = directory.replace(/(^|-)([a-z])/g, (_, separator, letter) => letter.toUpperCase());
                expect(parts, file).toEqual([`TumAetUi${family}Parts`]);
            }
        });

        it.each(componentDirectories)('lists the exports of %s explicitly, with paths inside the directory', (directory) => {
            const source = readFileSync(resolve(libraryRoot, directory, 'index.ts'), 'utf8');

            expect(exportedNames(source, `${directory}/index.ts`, (specifier) => /^\.\/[^/]+$/.test(specifier))).not.toEqual([]);
            expect(source).not.toMatch(/export\s+\*/);
        });

        it('exports from the package root exactly what the entry points export', () => {
            for (const directory of componentDirectories) {
                const entrySource = readFileSync(resolve(libraryRoot, directory, 'index.ts'), 'utf8');

                expect(
                    exportedNames(publicApi, 'public-api.ts', (specifier) => specifier === `./lib/${directory}`),
                    directory,
                ).toEqual(exportedNames(entrySource, `${directory}/index.ts`, () => true));
            }
            // nothing else: every statement of the public API belongs to the entry point of a directory
            expect(exportedNames(publicApi, 'public-api.ts', (specifier) => !componentDirectories.some((directory) => specifier === `./lib/${directory}`))).toEqual([]);
        });
    });

    it('keeps Tailwind generation scoped to package runtime sources', () => {
        expect(packageTailwind).toContain('prefix(tumaet)');
        expect(packageTailwind).toContain('source(none)');
        expect(packageTailwind).toContain("@import './themes.css' layer(tumaet-ui-theme)");
        expect(packageTailwind).toContain("@import '@ui-sdk/core/layer.css'");
        expect(packageTailwind).not.toContain('@ui-sdk/core/web.css');
        expect(packageTailwind).toContain("@import './src/sdk.css' layer(tumaet-ui)");
        const sdk = read('src/sdk.css');
        for (const { file } of packageRuntimeFiles.filter(({ file }) => file.startsWith('src/lib/') && file.endsWith('/sdk.css'))) {
            expect(sdk).toContain(`@import '.${file.slice(3)}'`);
        }
        expect(packageTailwind).toContain("@source './src'");
        expect(packageTailwind).toContain("@source not './src/**/*.mdx'");
        expect(packageTailwind).toContain("@source not './src/**/*.spec.ts'");
        expect(packageTailwind).toContain("@source not './src/**/*.stories.ts'");
        expect(packageTailwindTheme).toMatch(/--breakpoint-sm:\s*40rem/);
        expect(packageTailwindTheme).toMatch(/--breakpoint-md:\s*48rem/);
        expect(packageTailwindTheme).toMatch(/--breakpoint-lg:\s*64rem/);
        expect(packageTailwindTheme).toMatch(/--breakpoint-xl:\s*80rem/);
        expect(packageTailwindTheme).toMatch(/--breakpoint-2xl:\s*96rem/);
        expect(packageStyleBuilder).toContain("const referenceThemePath = resolve(packageRoot, 'themes.css')");
        expect(packageStyleBuilder).toContain('.watch([componentSourcePath, sourcePath, themePath, referenceThemePath]');
    });

    it('keeps package typography coverage in sync with component selectors', () => {
        const packageElementSelectors = uniqueSorted(packageRuntimeFiles.flatMap(({ source }) => componentElementSelectors(source)));
        const templatesWithNativeControls = new Set(
            packageRuntimeFiles
                .filter(({ file, source }) => file.endsWith('.component.html') && /<(?:button|input|select|textarea)\b/.test(source))
                .map(({ file }) => file.replace(/\.html$/, '.ts')),
        );
        const packageElementsWithNativeControls = uniqueSorted(
            packageRuntimeFiles.filter(({ file }) => templatesWithNativeControls.has(file)).flatMap(({ source }) => componentElementSelectors(source)),
        );
        // The rules of the package are in the cascade layer `tumaet-ui`.
        const stylesheet = postcss.parse(packageTailwind).nodes.find((node) => node.type === 'atrule' && node.name === 'layer' && node.params === 'tumaet-ui' && node.nodes);
        const typographyRule = stylesheet.nodes.find(
            (node) => node.type === 'rule' && node.nodes.some((child) => child.type === 'decl' && child.prop === 'font-family' && child.value === 'var(--tumaet-ui-font-family)'),
        );
        const nativeControlRule = stylesheet.nodes.find(
            (node) => node.type === 'rule' && node.nodes.some((child) => child.type === 'decl' && child.prop === 'font' && child.value === 'inherit'),
        );

        // The decorative SVG uses em units and must inherit the size of its enclosing control.
        expect(ruleElementSelectors(typographyRule)).toEqual(packageElementSelectors.filter((selector) => selector !== 'tumaet-ui-icon'));
        expect(ruleElementSelectors(nativeControlRule)).toEqual(expect.arrayContaining(packageElementsWithNativeControls));
    });

    it('prefixes every static template class', () => {
        const invalidClasses = packageTemplates.flatMap(({ file, source }) =>
            [...source.matchAll(/\bclass="([^"]*)"/g)]
                .flatMap((match) => match[1].split(/\s+/))
                .filter((className) => className && !className.startsWith('tumaet:') && !className.startsWith('tumaet-ui-'))
                .map((className) => `${file}: ${className}`),
        );

        expect(invalidClasses).toEqual([]);
    });

    it('uses logical Tailwind utilities for direction-sensitive package layout', () => {
        const fixture = [{ file: 'fixture.html', source: 'class="tumaet:md:ml-2 tumaet:ms-2 tumaet:text-right tumaet:text-start"' }];
        const physicalUtilities = physicalTailwindUtilities(packageRuntimeFiles.filter(({ file }) => !file.includes('/tooltip/')));

        expect(physicalTailwindUtilities(fixture)).toEqual(['fixture.html: tumaet:md:ml-2', 'fixture.html: tumaet:text-right']);
        expect(physicalUtilities).toEqual([]);
    });

    it('keeps the package theme namespaced', () => {
        const consumedProperties = [
            ...new Set([...`${packageRuntimeSources}\n${packageTailwind}\n${packageTailwindTheme}`.matchAll(/var\((--tumaet-ui-[\w-]+)/g)].map((match) => match[1])),
        ].sort();
        const packageProperties = [...new Set([...packageStyles.matchAll(/--tumaet-ui-[\w-]+/g)].map((match) => match[0]))].sort();
        // A reference or a dark override cannot supply the default value of a token.
        const defaults = Object.keys(themeProperties(':root')).sort();

        expect(packageStyles).not.toContain('--artemis-');
        expect(packageRuntimeSources).not.toContain('--artemis-');
        expect(packageRuntimeSources).not.toContain('tumaet:dark:');
        expect(packageRuntimeSources).not.toContain(':host-context(');
        expect(consumedProperties).toEqual(packageProperties);
        expect(defaults).toEqual(packageProperties);
    });

    it('keeps the reference themes readable', () => {
        const themes = {
            light: themeProperties("[data-theme='light']"),
            dark: themeProperties("[data-theme='dark']"),
        };
        const pairs = [
            ['--tumaet-ui-primary-contrast-color', '--tumaet-ui-primary-color', 4.5],
            ['--tumaet-ui-accent-color', '--tumaet-ui-content-background', 4.5],
            ['--tumaet-ui-text-color', '--tumaet-ui-content-background', 4.5],
            ['--tumaet-ui-muted-color', '--tumaet-ui-content-background', 4.5],
            ['--tumaet-ui-muted-color', '--tumaet-ui-control-background', 4.5],
            ['--tumaet-ui-highlight-color', '--tumaet-ui-highlight-background', 4.5],
            ['--tumaet-ui-contrast-color', '--tumaet-ui-contrast-background', 4.5],
            ['--tumaet-ui-tooltip-color', '--tumaet-ui-tooltip-background', 4.5],
            ['--tumaet-ui-focus-color', '--tumaet-ui-content-background', 3],
            ['--tumaet-ui-focus-color', '--tumaet-ui-control-background', 3],
            ['--tumaet-ui-focus-color', '--tumaet-ui-overlay-background', 3],
            ...['danger', 'success', 'warning', 'info'].map((state) => [`--tumaet-ui-state-${state}-contrast`, `--tumaet-ui-state-${state}`, 4.5]),
        ];

        for (const [theme, properties] of Object.entries(themes)) {
            for (const [foreground, background, minimum] of pairs) {
                const actual = contrastRatio(properties[foreground], properties[background]);
                expect(actual, `${theme}: ${foreground} on ${background}`).toBeGreaterThanOrEqual(minimum);
            }
            for (const state of ['danger', 'success', 'warning', 'info']) {
                const foreground = properties[`--tumaet-ui-state-${state}-foreground`];
                const content = properties['--tumaet-ui-content-background'];
                const tint = mixColors(properties[`--tumaet-ui-state-${state}`], content, 0.2);
                expect(contrastRatio(foreground, content), `${theme}: ${state} foreground on content`).toBeGreaterThanOrEqual(4.5);
                expect(contrastRatio(foreground, tint), `${theme}: ${state} foreground on tint`).toBeGreaterThanOrEqual(4.5);
            }
        }
    });
});
