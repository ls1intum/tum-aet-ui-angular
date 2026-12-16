import { defineMain } from '@storybook/angular-vite/node';

export default defineMain({
    stories: ['../src/**/*.mdx', '../src/**/*.stories.ts'],
    storySorts: [
        {
            includeNames: true,
            order: [
                'Introduction',
                ['Docs', 'Install'],
                'Foundations',
                ['Color and type', 'Choosing controls', 'Accessible interaction', 'Words and translation', '*'],
                'Patterns',
                'Actions',
                'Forms',
                'Data Display',
                'Data',
                'Feedback',
                'Navigation',
                'Overlays',
                '*',
            ],
        },
    ],
    addons: ['@storybook/addon-a11y', '@storybook/addon-docs', '@storybook/addon-themes', '@storybook/addon-vitest'],
    framework: '@storybook/angular-vite',
    core: {
        disableTelemetry: true,
    },
    features: {
        backgrounds: false,
    },
});
