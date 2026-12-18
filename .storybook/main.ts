import { defineMain } from '@storybook/angular-vite/node';

export default defineMain({
    stories: ['../src/**/*.mdx', '../src/**/*.stories.ts'],
    storySorts: [
        {
            includeNames: true,
            order: [
                'Guides',
                [
                    'Get started',
                    ['Docs', 'Install', 'Composition'],
                    'Foundations',
                    ['Color and type', 'Choosing controls', 'Accessible interaction', 'Words and translation', '*'],
                    'Find an exercise',
                ],
                'Actions',
                ['Button', ['Docs', 'Usage', '*'], '*'],
                'Forms',
                'Data Display',
                'Charts',
                'Feedback',
                'Navigation',
                'Overlays',
                'Layout',
                '*',
            ],
        },
        { method: 'alphabetical' },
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
