import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import addonThemes, { withThemeByDataAttribute } from '@storybook/addon-themes';
import addonVitest from '@storybook/addon-vitest';
import { definePreview } from '@storybook/angular-vite';

import '../styles.css';
import { ComponentDocs } from './component-docs';
import { ThemedDocsContainer } from './docs-container';
import { preferredTheme } from './theme';
import './theme.css';

// Match the opt-in theme scope used by applications, including inline Docs.
document.documentElement.setAttribute('data-tumaet', '');

export default definePreview({
    addons: [addonA11y(), addonDocs(), addonThemes(), addonVitest()],
    decorators: [
        withThemeByDataAttribute({
            themes: {
                light: 'light',
                dark: 'dark',
            },
            defaultTheme: preferredTheme(),
            attributeName: 'data-theme',
            parentSelector: 'html',
        }),
    ],
    parameters: {
        a11y: {
            options: {
                runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
            },
            test: 'error',
        },
        docs: {
            container: ThemedDocsContainer,
            page: ComponentDocs,
            // Only stories with a standalone Angular recipe offer Show code.
            canvas: { sourceState: 'none' },
            source: { type: 'code', language: 'typescript' },
            controls: {
                sort: 'requiredFirst',
            },
            toc: { headingSelector: 'h2:not(.sbdocs-subtitle)' },
        },
        controls: {
            expanded: true,
            sort: 'requiredFirst',
        },
        layout: 'centered',
    },
    tags: ['autodocs'],
});
