// Lint configuration for the TypeScript and JavaScript of TUM AET UI. Angular templates are linted by ESLint (eslint.config.mjs), because
// Oxlint cannot parse them. Overrides apply in order and a later one wins, as the blocks of an ESLint flat config do. Rules with an
// `@angular-eslint`, `storybook` or `localRules` prefix run as JavaScript plugins in Oxlint's ESLint-compatible plugin API.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'oxlint';

// Every block of `no-restricted-imports` overrides the rule rather than extending it, so it repeats these paths.
const baseRestrictedImportPaths = [
    {
        name: '@storybook/angular-vite',
        importNames: ['Meta', 'StoryObj', 'StoryFn'],
        message: 'Define CSF 4 stories with the shared preview.meta() and meta.story().',
    },
    { name: 'dayjs', message: "Import from 'dayjs/esm' instead." },
    { name: 'lodash', message: "Import from 'lodash-es' instead." },
    {
        name: '@angular/core',
        importNames: ['NgZone'],
        message: 'NgZone is forbidden: consumers run zoneless, where NgZone.run and runOutsideAngular schedule no change detection. Drive change detection with signals.',
    },
];

// Code outside the components (specs, Storybook, the consumer app) imports the package as a consumer does: from the entry point of a component.
const entryPoints = Object.keys(JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8')).exports)
    .filter((subpath) => subpath !== '.' && subpath !== './styles.css')
    .map((subpath) => `@tumaet/ui-angular/${subpath.slice(2)}`);
const consumerImportPatterns = [
    { regex: '^@tumaet/ui-angular$', message: 'Import from the entry point of the component, for example @tumaet/ui-angular/button, not from the package root.' },
    {
        group: ['@tumaet/ui-angular/**', ...entryPoints.map((entryPoint) => `!${entryPoint}`)],
        message: 'Import from an entry point (@tumaet/ui-angular/<component>), not from a package-internal path.',
    },
];

const unusedVariables = { vars: 'all', varsIgnorePattern: '^_', args: 'none', ignoreRestSiblings: true, caughtErrors: 'none' };

const productionTypeScript = {
    files: ['src/**/*.ts'],
    excludeFiles: ['**/*.spec.ts'],
};

export default defineConfig({
    plugins: ['eslint', 'typescript', 'vitest'],
    jsPlugins: ['@angular-eslint/eslint-plugin', 'eslint-plugin-storybook', { name: 'localRules', specifier: './config/lint/rules/index.mjs' }],
    // Only the rules listed here run: Oxlint would otherwise enable its whole `correctness` category.
    categories: { correctness: 'off' },
    options: { typeAware: true, reportUnusedDisableDirectives: 'error' },
    env: { builtin: true, es2026: true },
    ignorePatterns: ['build/**', 'coverage/**', 'dist/**', 'dist-pack/**'],
    // ESLint's recommended rules that Oxlint implements, with the defaults of ESLint 10 where Oxlint's differ.
    rules: {
        'constructor-super': 'error',
        'for-direction': 'error',
        'getter-return': 'error',
        'no-async-promise-executor': 'error',
        'no-case-declarations': 'error',
        'no-class-assign': 'error',
        'no-compare-neg-zero': 'error',
        'no-cond-assign': 'error',
        'no-const-assign': 'error',
        'no-constant-binary-expression': 'error',
        'no-constant-condition': ['error', { checkLoops: 'allExceptWhileTrue' }],
        'no-control-regex': 'error',
        'no-debugger': 'error',
        'no-delete-var': 'error',
        'no-dupe-class-members': 'error',
        'no-dupe-else-if': 'error',
        'no-dupe-keys': 'error',
        'no-duplicate-case': 'error',
        'no-empty': 'error',
        'no-empty-character-class': 'error',
        'no-empty-pattern': 'error',
        'no-empty-static-block': 'error',
        'no-ex-assign': 'error',
        'no-extra-boolean-cast': 'error',
        'no-fallthrough': 'error',
        'no-func-assign': 'error',
        'no-global-assign': 'error',
        'no-import-assign': 'error',
        'no-invalid-regexp': 'error',
        'no-irregular-whitespace': 'error',
        'no-loss-of-precision': 'error',
        'no-misleading-character-class': 'error',
        'no-new-native-nonconstructor': 'error',
        'no-nonoctal-decimal-escape': 'error',
        'no-obj-calls': 'error',
        'no-prototype-builtins': 'error',
        'no-redeclare': ['error', { builtinGlobals: true }],
        'no-regex-spaces': 'error',
        'no-self-assign': 'error',
        'no-setter-return': 'error',
        'no-shadow-restricted-names': ['error', { reportGlobalThis: true }],
        'no-sparse-arrays': 'error',
        'no-this-before-super': 'error',
        'no-unassigned-vars': 'error',
        'no-undef': 'error',
        'no-unexpected-multiline': 'error',
        'no-unreachable': 'error',
        'no-unsafe-finally': 'error',
        'no-unsafe-negation': 'error',
        'no-unsafe-optional-chaining': 'error',
        'no-unused-labels': 'error',
        'no-unused-private-class-members': 'error',
        'no-unused-vars': 'error',
        'no-useless-assignment': 'error',
        'no-useless-backreference': 'error',
        'no-useless-catch': 'error',
        'no-useless-escape': 'error',
        'no-with': 'error',
        'preserve-caught-error': 'error',
        'require-yield': 'error',
        'use-isnan': 'error',
        'valid-typeof': 'error',
    },
    overrides: [
        {
            // Keep Playwright and Storybook play functions on their own assertion APIs.
            files: ['src/**/*.spec.ts', 'config/**/*.spec.mjs', 'scripts/**/*.spec.mjs'],
            rules: {
                'vitest/require-awaited-expect-poll': 'error',
                'vitest/valid-expect-in-promise': 'error',
                'vitest/no-focused-tests': 'error',
                'vitest/no-disabled-tests': 'error',
                'vitest/no-identical-title': 'error',
                'vitest/no-standalone-expect': 'error',
                'vitest/valid-describe-callback': 'error',
                'vitest/valid-title': 'error',
                'vitest/valid-expect': ['error', { maxArgs: 2 }],
            },
        },
        {
            files: ['src/**/*.spec.ts'],
            rules: { 'vitest/no-conditional-expect': 'error' },
        },
        {
            files: ['**/*.mjs'],
            globals: { clearTimeout: 'readonly', console: 'readonly', process: 'readonly', setTimeout: 'readonly' },
        },
        // The rules of eslint-plugin-storybook's recommended configuration.
        {
            files: ['**/*.stories.ts', '**/*.story.ts'],
            rules: {
                'storybook/await-interactions': 'error',
                'storybook/context-in-play-function': 'error',
                'storybook/default-exports': 'error',
                'storybook/hierarchy-separator': 'warn',
                'storybook/no-redundant-story-name': 'warn',
                'storybook/no-renderer-packages': 'error',
                'storybook/prefer-pascal-case': 'warn',
                'storybook/static-csf-properties': 'error',
                'storybook/story-exports': 'error',
                'storybook/use-storybook-expect': 'error',
                'storybook/use-storybook-testing-library': 'error',
            },
        },
        {
            files: ['**/*.ts'],
            rules: {
                // TypeScript reports undefined names itself (TS2304), with the DOM and library types that `no-undef` does not know.
                'no-undef': 'off',
                // typescript-eslint's recommended rules.
                'no-array-constructor': 'error',
                'no-unused-expressions': 'error',
                'no-unused-vars': ['error', unusedVariables],
                'no-var': 'error',
                'prefer-const': 'warn',
                'prefer-spread': 'warn',
                'typescript/ban-ts-comment': 'error',
                'typescript/no-duplicate-enum-values': 'error',
                'typescript/no-empty-object-type': 'error',
                'typescript/no-extra-non-null-assertion': 'error',
                'typescript/no-misused-new': 'error',
                'typescript/no-namespace': 'error',
                'typescript/no-require-imports': 'error',
                'typescript/no-this-alias': 'error',
                'typescript/no-unnecessary-type-constraint': 'error',
                'typescript/no-unsafe-declaration-merging': 'error',
                'typescript/no-unsafe-function-type': 'error',
                'typescript/no-wrapper-object-types': 'error',
                'typescript/prefer-as-const': 'error',
                'typescript/prefer-namespace-keyword': 'error',
                'typescript/triple-slash-reference': 'error',
                'typescript/no-deprecated': 'warn',
                'typescript/no-non-null-asserted-optional-chain': 'warn',
                // angular-eslint's recommended rules for TypeScript.
                '@angular-eslint/contextual-lifecycle': 'error',
                '@angular-eslint/no-empty-lifecycle-method': 'error',
                '@angular-eslint/no-input-rename': 'error',
                '@angular-eslint/no-inputs-metadata-property': 'error',
                '@angular-eslint/no-output-native': 'error',
                '@angular-eslint/no-output-rename': 'error',
                '@angular-eslint/no-outputs-metadata-property': 'error',
                '@angular-eslint/prefer-inject': 'error',
                '@angular-eslint/prefer-on-push-component-change-detection': 'error',
                '@angular-eslint/prefer-standalone': 'error',
                '@angular-eslint/use-lifecycle-interface': 'warn',
                '@angular-eslint/use-pipe-transform-interface': 'error',
                // Class fields initialize in declaration order, so a getter or method that reads an injected service from
                // an earlier field initializer sees `undefined` if the inject() field comes later. TypeScript only catches
                // the direct reference, not the one behind a getter or method, so keep every inject() field first.
                '@angular-eslint/inject-at-top': 'error',
                // Angular 22's @Service() is the shorthand for @Injectable({ providedIn: 'root' }) and what `ng generate
                // service` emits. It also rejects constructor injection at compile time, which matches prefer-inject.
                // Services with any other provider metadata keep @Injectable. Autofixable, with one trap: a @Pipe that is
                // also injected as a service is still reported, but @Service() cannot share a class with another Angular
                // decorator, so the autofix breaks the build with NG1006. Only the AOT compiler (`ng build`) catches that;
                // Vitest compiles JIT and tsc ignores decorators. Keep @Injectable there with a line-level disable and do
                // not run the autofix on it.
                '@angular-eslint/prefer-service-decorator': 'error',
                // A computed() whose function returns nothing is always undefined.
                '@angular-eslint/computed-must-return': 'error',
                // takeUntilDestroyed() without a DestroyRef throws NG0203 outside an injection context (ngOnInit, methods).
                '@angular-eslint/no-implicit-take-until-destroyed': 'error',
                '@angular-eslint/no-async-lifecycle-method': 'error',
                '@angular-eslint/no-duplicates-in-metadata-arrays': 'error',
                'no-case-declarations': 'off',
                'no-prototype-builtins': 'off',
                'sort-imports': ['error', { ignoreDeclarationSort: true }],
                'no-restricted-imports': ['error', { paths: baseRestrictedImportPaths, patterns: consumerImportPatterns }],
                'localRules/enforce-signal-apis': 'error',
                'localRules/enforce-cleanup-on-destroy': 'warn',
                'localRules/no-navigation-in-effect': 'error',
                'localRules/no-as-unknown-cast': 'error',
                'localRules/no-as-any-cast': 'error',
                'localRules/require-chart-accessible-name': 'error',
            },
        },
        // Specs import the package as a consumer does.
        {
            files: ['**/*.spec.ts'],
            rules: {
                'no-restricted-imports': ['error', { paths: baseRestrictedImportPaths, patterns: consumerImportPatterns }],
            },
        },
        {
            ...productionTypeScript,
            rules: {
                // JSON.parse returns `any`, which turns off type checking for everything derived from it. Give the result a type.
                'no-restricted-properties': [
                    'error',
                    { object: 'JSON', property: 'parse', message: 'Avoid untyped JSON.parse(): its result is `any`. Assign it to a typed variable through a validating function.' },
                ],
                // Template literals must not stringify `any`, objects, nullish, etc. (which produce "[object Object]" /
                // "undefined"). Numbers are allowed (allowNumber default); everything else must be converted explicitly.
                'typescript/restrict-template-expressions': 'error',
                // `any` opts a value out of type checking entirely, so it is banned in production code. Specs may use it for mocks and fixtures.
                'typescript/no-explicit-any': 'error',
                // Curb unsafe `as` casts without banning `as` outright (downcasts the type system cannot infer, such as
                // `event.target as HTMLInputElement`, stay allowed):
                //   - `no-unnecessary-type-assertion` removes casts that do not change the type. Auto-fixable.
                //   - `consistent-type-assertions` with `objectLiteralTypeAssertions: 'never'` forbids `{ … } as T` on object
                //     literals, which bypasses excess-property checking. Use `satisfies T` or a type annotation instead.
                // The stronger `as any` / `as unknown` bans are the localRules above.
                'typescript/no-unnecessary-type-assertion': 'error',
                'typescript/consistent-type-assertions': ['error', { assertionStyle: 'as', objectLiteralTypeAssertions: 'never' }],
                // A component library reports through its API, not the console; and `window` is the browser global it may use.
                'no-console': 'error',
                'no-restricted-globals': ['error', { name: 'globalThis', message: 'Use `window` for browser globals.' }],
                // A floating Promise silently swallows rejections. `await` it, attach `.then(...)/.catch(...)`, or mark it
                // deliberately fire-and-forget with `void`. `ignoreIIFE` allows `(async () => { … })()`.
                'typescript/no-floating-promises': ['error', { ignoreVoid: true, ignoreIIFE: true }],
                // `restrict-plus-operands` rejects `+` on mismatched operand types (silent string/number coercion);
                // `no-base-to-string` rejects stringifying a value whose `toString()` yields `"[object Object]"`.
                'typescript/restrict-plus-operands': 'error',
                'typescript/no-base-to-string': 'error',
            },
        },
        // Ban `ngOnChanges`: signal inputs and computed() cover what it did.
        {
            files: ['src/**/*.ts'],
            rules: { 'localRules/prefer-signal-reactivity-over-ngonchanges': 'error' },
        },
        // Consumers run zoneless: a mutable field that a template reads must be a signal, or the view goes stale.
        {
            files: ['src/**/*.ts'],
            excludeFiles: ['**/*.spec.ts'],
            rules: { 'localRules/prefer-signal-template-state': 'error' },
        },
        // `ComponentRef.setInput(name: string, value: unknown)` is not type checked.
        {
            ...productionTypeScript,
            rules: { 'localRules/no-component-ref-set-input': 'error' },
        },
        {
            files: ['**/*.spec.ts'],
            rules: {
                'localRules/enforce-signal-apis': 'error',
                'typescript/no-deprecated': 'warn',
                'typescript/ban-ts-comment': 'off',
                'typescript/no-require-imports': 'off',
                'no-unused-vars': ['warn', unusedVariables],
                'no-unused-private-class-members': 'error',
                'no-undef': 'off',
            },
        },
        {
            files: ['src/lib/**/*.ts'],
            excludeFiles: ['**/*.spec.ts'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        paths: [
                            ...baseRestrictedImportPaths,
                            { name: '@tumaet/ui-angular', message: 'Inside the package, import from a relative path, not the package entry point.' },
                        ],
                        patterns: [
                            {
                                group: ['app', 'app/**', 'test', 'test/**', '!storybook/test', 'primeng', 'primeng/**', '@ng-bootstrap/**', 'bootstrap', 'bootstrap/**'],
                                message: 'TUM AET UI must not depend on an application or on other UI frameworks. Keep host-specific code in the host application.',
                            },
                            { group: ['@tumaet/ui-angular/**'], message: 'Inside the package, import from a relative path, not the entry point of a component.' },
                        ],
                    },
                ],
                '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'tumAetUi', style: 'camelCase' }],
                '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'tumaet-ui', style: 'kebab-case' }],
            },
        },
        {
            // Attribute-selector components keep the semantics of the native element while owning a template or component styles.
            files: [
                'src/lib/button/tumaet-ui-button.directive.ts',
                'src/lib/chart/tumaet-ui-chart-axes.component.ts',
                'src/lib/table-directive/tumaet-ui-table-sortable-column.component.ts',
            ],
            rules: { '@angular-eslint/component-selector': 'off' },
        },
    ],
});
