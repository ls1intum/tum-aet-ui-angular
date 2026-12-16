// ESLint lints the Angular templates of TUM AET UI. Oxlint lints the TypeScript and JavaScript (oxlint.config.mts), because it cannot
// parse Angular templates.
import { defineConfig } from 'eslint/config';
import angularPlugin from '@angular-eslint/eslint-plugin';
import angularTemplateParser from '@angular-eslint/template-parser';
import angular from 'angular-eslint';
import tsParser from '@typescript-eslint/parser';
import localRulesPlugin from './config/lint/rules/index.mjs';

export default defineConfig(
    {
        ignores: ['build/', 'coverage/', 'dist/', 'dist-pack/'],
    },
    {
        // Extract runtime component templates as virtual HTML. Oxlint owns TypeScript diagnostics and unused suppressions.
        files: ['src/lib/**/*.ts'],
        ignores: ['**/*.spec.ts', '**/*.stories.ts'],
        languageOptions: { parser: tsParser },
        processor: angular.createProcessor(),
        plugins: { '@angular-eslint': angularPlugin, localRules: localRulesPlugin },
        linterOptions: { reportUnusedDisableDirectives: 'off' },
    },
    {
        files: ['**/*.html'],
        languageOptions: {
            parser: angularTemplateParser,
        },
        extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
        plugins: {
            '@angular-eslint': angularPlugin,
            localRules: localRulesPlugin,
        },
        rules: {
            '@angular-eslint/template/click-events-have-key-events': 'error',
            '@angular-eslint/template/interactive-supports-focus': 'error',
            '@angular-eslint/template/button-has-type': 'error',
            '@angular-eslint/template/label-has-associated-control': 'off',
            '@angular-eslint/template/alt-text': 'error',
            '@angular-eslint/template/no-positive-tabindex': 'error',
            '@angular-eslint/template/elements-content': 'off',
            '@angular-eslint/template/prefer-control-flow': 'error',
            '@angular-eslint/template/prefer-self-closing-tags': 'error',
            // A @switch without @default silently renders nothing for an unmatched value. Write `@default never;` when the cases cover
            // the whole union, otherwise `@default {}` to state that nothing is rendered on purpose.
            '@angular-eslint/template/require-switch-default': 'error',
            // Setting outerHTML replaces the node Angular is bound to, so the next update fails. Use [innerHTML].
            '@angular-eslint/template/no-outerhtml': 'error',
            // Prefer [style], [style.prop] and [style.prop.unit] bindings over NgStyle.
            '@angular-eslint/template/prefer-style-binding': 'error',
            '@angular-eslint/template/no-any': 'error',
        },
    },
    {
        files: ['src/lib/**/*.html'],
        rules: {
            '@angular-eslint/template/label-has-associated-control': 'error',
            '@angular-eslint/template/elements-content': 'error',
            // Semantic tokens only, no raw Tailwind palette colours.
            'localRules/no-raw-tailwind-color-palette': 'error',
            // The kit must not fall back to the classes of other UI frameworks.
            'localRules/no-primeng-component-classes': 'error',
            'localRules/no-bootstrap-classes': 'error',
            'localRules/require-chart-accessible-name': 'error',
            // A property binding is re-evaluated on every change detection pass, so `.bind()` there creates a new function every pass.
            'localRules/no-bind-in-template-binding': 'error',
        },
    },
    {
        // These composite widgets manage option focus through aria-activedescendant.
        files: ['src/lib/autocomplete/tumaet-ui-autocomplete.component.html', 'src/lib/select/tumaet-ui-select.component.html'],
        rules: {
            '@angular-eslint/template/click-events-have-key-events': 'off',
            '@angular-eslint/template/interactive-supports-focus': 'off',
        },
    },
);
